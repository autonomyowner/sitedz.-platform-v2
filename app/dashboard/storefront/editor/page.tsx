'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation } from 'convex/react';
import { ConvexError } from 'convex/values';
import { api } from '@/convex/_generated/api';
import { useLanguage } from '@/lib/LanguageContext';
import { localText, type Language } from '@/lib/translations';
import { useCurrentSeller } from '@/hooks/useCurrentSeller';
import { templates, sectionTypeLabels, availableSectionTypes, getTemplate } from '@/lib/templates';
import { StorefrontSection } from '@/components/storefront/sections';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import Button from '@/components/ui/Button';
import { useToast, ToastViewport } from '@/components/ui/Toast';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import SectionEditor from '@/components/storefront-builder/SectionEditor';
import EditorPreview from '@/components/storefront-builder/EditorPreview';
import PreviewFrame from '@/components/storefront-builder/PreviewFrame';
import { sellerHasAccess } from '@/lib/sellerAccess';
import FounderOfferGate from '@/components/dashboard/FounderOfferGate';

// Generate unique ID for new sections
const generateId = () => `section-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

// French labels for section types (supplements sectionTypeLabels which only has en/ar)
const sectionTypeLabelsFr: Record<string, string> = {
  hero: 'Banniere principale',
  announcement: "Barre d'annonces",
  featured: 'Produits en vedette',
  categories: 'Categories',
  categoryShowcase: 'Vitrine de catégories (avec images)',
  grid: 'Grille de produits',
  features: 'Caracteristiques',
  collection: 'Collection en vedette',
  newsletter: 'Newsletter',
  about: 'A propos',
};

// Helper to get a section type label in the current language
const getSectionLabel = (type: string, lang: Language): string => {
  const labels = sectionTypeLabels[type];
  if (!labels) return type;
  return localText(lang, { ar: labels.ar, en: labels.en, fr: sectionTypeLabelsFr[type] || labels.en });
};

// Helper to get a template name in the current language
// Templates have name (en) and nameAr but no French, so we fall back to English for French
const getTemplateName = (template: { name: string; nameAr: string }, lang: Language): string => {
  return localText(lang, { ar: template.nameAr, en: template.name, fr: template.name });
};

// Relative brightness of a hex color (0 = black, 1 = white). Used to pick a
// sensible default text color when none is explicitly set.
const colorLuminance = (hex: string): number => {
  const h = (hex || '').replace('#', '');
  if (h.length !== 6) return 1;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

interface EditorColors {
  primary: string;
  accent: string;
  background: string;
  text: string;
  headerBg: string;
  footerBg: string;
  footerText?: string;
}

export default function StorefrontEditorPage() {
  const router = useRouter();
  const { language, t } = useLanguage();
  const isRTL = language === 'ar';
  const { seller, isLoading, isAuthenticated } = useCurrentSeller();
  const storefront = useQuery(api.storefronts.getMyStorefront);

  const applyTemplate = useMutation(api.storefronts.applyTemplate);
  const updateFonts = useMutation(api.storefronts.updateFonts);

  // Preview data — seller-authed queries (the public slug query returns null
  // for unpublished stores, so it can't be used here)
  const rawProducts = useQuery(api.products.getProducts);
  const rawCategories = useQuery(
    api.categories.getCategoriesBySeller,
    storefront ? { sellerId: storefront.sellerId } : 'skip',
  );

  // Local state
  const [sections, setSections] = useState<StorefrontSection[]>([]);
  const [colors, setColors] = useState<EditorColors>({
    primary: '#0054A6',
    accent: '#F7941D',
    background: '#f8fafc',
    text: '#1e293b',
    headerBg: '#ffffff',
    footerBg: '#ffffff',
  });
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('shopify');
  const [pendingFonts, setPendingFonts] = useState<{ display: string; body: string; arabic: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [showAddSection, setShowAddSection] = useState(false);
  const [activeTab, setActiveTab] = useState<'sections' | 'edit' | 'colors'>('sections');
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [pendingTemplateId, setPendingTemplateId] = useState<string | null>(null);
  const [pendingNavHref, setPendingNavHref] = useState<string | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  const { toasts, showToast } = useToast();

  // Dirty tracking — compare against the last-saved snapshot
  const savedSnapshotRef = useRef<string | null>(null);
  const initializedForRef = useRef<string | null>(null);
  const serializedState = JSON.stringify({ sections, colors, templateId: selectedTemplateId, fonts: pendingFonts });
  const isDirty = savedSnapshotRef.current !== null && serializedState !== savedSnapshotRef.current;

  // Track viewport so the heavy preview tree only mounts where it's visible
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Auth protection
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      window.location.href = '/login';
    }
  }, [isLoading, isAuthenticated]);

  // Initialize state from storefront data — once per storefront, so the
  // refetch triggered by saving doesn't clobber in-progress edits
  useEffect(() => {
    if (!storefront) return;
    if (initializedForRef.current === storefront._id) return;
    initializedForRef.current = storefront._id;

    const initSections: StorefrontSection[] =
      storefront.sections && storefront.sections.length > 0
        ? (storefront.sections as StorefrontSection[])
        : getTemplate('shopify').sections;

    const initColors: EditorColors = storefront.colors
      ? storefront.colors
      : {
          primary: storefront.theme.primaryColor,
          accent: storefront.theme.accentColor,
          background: '#f8fafc',
          text: '#1e293b',
          headerBg: '#ffffff',
          footerBg: '#ffffff',
        };

    const initTemplateId = storefront.templateId || 'shopify';

    setSections(initSections);
    setColors(initColors);
    setSelectedTemplateId(initTemplateId);
    savedSnapshotRef.current = JSON.stringify({
      sections: initSections,
      colors: initColors,
      templateId: initTemplateId,
      fonts: null,
    });
  }, [storefront]);

  // Warn before reload / tab close with unsaved changes
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  // Intercept internal link clicks (sidebar, header) while dirty.
  // Browser back/forward can't be reliably intercepted in the App Router —
  // beforeunload + this listener cover the common cases.
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-editor-preview]')) return; // preview links are already neutralized
      const anchor = target.closest('a');
      if (!anchor) return;
      if (anchor.target === '_blank') return;
      const href = anchor.getAttribute('href');
      if (!href || !href.startsWith('/')) return;
      e.preventDefault();
      e.stopPropagation();
      setPendingNavHref(href);
    };
    document.addEventListener('click', handler, true);
    return () => document.removeEventListener('click', handler, true);
  }, [isDirty]);

  // Lock body scroll while the mobile full-screen preview is open
  useEffect(() => {
    if (!showMobilePreview) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [showMobilePreview]);

  // Products/categories for the live preview — mirror the public query's
  // filtering (showOnStorefront, out-of-stock, sortOrder)
  const previewProducts = useMemo(() => {
    const list = (rawProducts ?? []).filter((p) => p.showOnStorefront === true);
    const visible = storefront?.settings.showOutOfStock
      ? list
      : list.filter((p) => p.status !== 'out_of_stock');
    return [...visible].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  }, [rawProducts, storefront?.settings.showOutOfStock]);

  const previewCategories = useMemo(
    () => [...(rawCategories ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
    [rawCategories],
  );

  const sortedSections = useMemo(
    () => [...sections].sort((a, b) => a.order - b.order),
    [sections],
  );

  const selectedSection = sections.find(s => s.id === selectedSectionId);

  const selectSectionMobile = (id: string) => {
    setSelectedSectionId(id);
    setActiveTab('edit');
  };

  // Handle section reordering (immutable — preview memoization depends on it)
  const moveSection = (index: number, direction: 'up' | 'down') => {
    const ordered = [...sortedSections];
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= ordered.length) return;

    [ordered[index], ordered[newIndex]] = [ordered[newIndex], ordered[index]];

    setSections(ordered.map((s, i) => ({ ...s, order: i })));
  };

  // Toggle section enabled state
  const toggleSection = (sectionId: string) => {
    setSections(sections.map(s =>
      s.id === sectionId ? { ...s, enabled: !s.enabled } : s
    ));
  };

  // Update section content
  const updateSectionContent = (sectionId: string, field: string, value: unknown) => {
    setSections(sections.map(s =>
      s.id === sectionId
        ? { ...s, content: { ...s.content, [field]: value } }
        : s
    ));
  };

  // Add new section
  const addSection = (type: string) => {
    const newSection: StorefrontSection = {
      id: generateId(),
      type,
      order: sections.length,
      enabled: true,
      content: {
        title: sectionTypeLabels[type]?.en || type,
        titleAr: sectionTypeLabels[type]?.ar || type,
      },
    };
    setSections([...sections, newSection]);
    setSelectedSectionId(newSection.id);
    setShowAddSection(false);
  };

  // Delete section
  const deleteSection = (sectionId: string) => {
    setSections(sections.filter(s => s.id !== sectionId));
    if (selectedSectionId === sectionId) {
      setSelectedSectionId(null);
    }
  };

  // Apply a template (after confirmation). Clone sections so edits never
  // mutate the shared template registry objects.
  const applyTemplateNow = (templateId: string) => {
    const template = getTemplate(templateId);
    setSections(template.sections.map((s) => ({ ...s, content: { ...s.content } })));
    setColors({ ...template.colors });
    setSelectedTemplateId(templateId);
    setSelectedSectionId(null);
    // Some templates ship a font set (e.g. Eyewear). Stage it locally and persist on
    // Save — persisting here would refetch the storefront mid-selection and reset the UI.
    setPendingFonts(template.fonts ?? null);
  };

  // Save changes
  const handleSave = async () => {
    if (!storefront) return;
    setSaving(true);
    try {
      await applyTemplate({ templateId: selectedTemplateId, sections, colors });
      // Persist staged template fonts (if the selected template ships a font set)
      if (pendingFonts) {
        await updateFonts({ fonts: pendingFonts });
      }
      savedSnapshotRef.current = JSON.stringify({
        sections,
        colors,
        templateId: selectedTemplateId,
        fonts: null,
      });
      setPendingFonts(null);
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2000);
      showToast('success', localText(language, { ar: 'تم الحفظ بنجاح', en: 'Saved successfully', fr: 'Enregistré avec succès' }));
    } catch (error) {
      console.error('Save error:', error);
      if (error instanceof ConvexError && error.data === 'TEMPLATE_REQUIRES_ACTIVATION') {
        showToast(
          'error',
          localText(language, {
            ar: 'هاد القالب حصري للحسابات المفعّلة — فعّل حسابك باش تستعملو',
            en: 'This template is exclusive to activated accounts — activate to use it',
            fr: 'Modèle réservé aux comptes activés — activez votre compte pour l’utiliser',
          }),
        );
      } else {
        showToast('error', localText(language, { ar: 'فشل الحفظ', en: 'Failed to save', fr: 'Echec de la sauvegarde' }));
      }
    } finally {
      setSaving(false);
    }
  };

  // Handle image upload for sections
  const handleImageUpload = async (sectionId: string, file: File) => {
    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          contentType: file.type,
          folder: 'storefront-sections',
        }),
      });

      if (!response.ok) throw new Error('Failed to get upload URL');
      const { uploadUrl, key } = await response.json();

      const uploadResponse = await fetch(uploadUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type },
      });

      if (!uploadResponse.ok) throw new Error('Upload failed');

      updateSectionContent(sectionId, 'imageKey', key);
    } catch (error) {
      console.error('Upload error:', error);
      showToast('error', localText(language, { ar: 'فشل رفع الصورة', en: 'Failed to upload image', fr: "Echec du telechargement de l'image" }));
    }
  };

  if (isLoading || seller === undefined || storefront === undefined) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">{t.dashboard.loading}</div>
      </div>
    );
  }

  if (seller === null && isAuthenticated) {
    router.push('/onboarding');
    return null;
  }

  if (seller && !sellerHasAccess(seller)) {
    return (
      <DashboardLayout seller={seller} title={localText(language, { ar: 'محرر القالب', en: 'Template Editor', fr: 'Editeur de boutique' })}>
        <FounderOfferGate />
      </DashboardLayout>
    );
  }

  if (!storefront) {
    router.push('/dashboard/storefront');
    return null;
  }

  const editorPreview = (
    <EditorPreview
      storefront={storefront}
      sections={sections}
      colors={colors}
      pendingFonts={pendingFonts}
      templateId={selectedTemplateId}
      products={previewProducts}
      categories={previewCategories}
    />
  );

  const unsavedIndicator = isDirty ? (
    <span className="flex items-center gap-1.5 text-xs text-amber-600">
      <span className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0" />
      <span className="hidden sm:inline">
        {localText(language, { ar: 'تغييرات غير محفوظة', en: 'Unsaved changes', fr: 'Modifications non enregistrées' })}
      </span>
    </span>
  ) : justSaved ? (
    <span className="flex items-center gap-1.5 text-xs text-[#22B14C]">
      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
      </svg>
      <span className="hidden sm:inline">
        {localText(language, { ar: 'تم الحفظ', en: 'Saved', fr: 'Enregistré' })}
      </span>
    </span>
  ) : null;

  // Shared colors panel (mobile tab + desktop left panel)
  const colorsPanel = (
    <div>
      <div className="grid grid-cols-2 gap-3">
        {[
          { key: 'primary', label: localText(language, { ar: 'رئيسي', en: 'Primary', fr: 'Principale' }) },
          { key: 'accent', label: localText(language, { ar: 'ثانوي', en: 'Accent', fr: 'Accent' }) },
          { key: 'background', label: localText(language, { ar: 'خلفية', en: 'Background', fr: 'Arriere-plan' }) },
          { key: 'text', label: localText(language, { ar: 'نص', en: 'Text', fr: 'Texte' }) },
          { key: 'headerBg', label: localText(language, { ar: 'رأس الصفحة', en: 'Header', fr: 'En-tete' }) },
          { key: 'footerBg', label: localText(language, { ar: 'تذييل', en: 'Footer', fr: 'Pied de page' }) },
        ].map(({ key, label }) => (
          <div key={key} className="flex items-center gap-3 min-h-[48px]">
            <input
              type="color"
              value={colors[key as keyof EditorColors] || '#ffffff'}
              onChange={(e) => setColors({ ...colors, [key]: e.target.value })}
              className="w-12 h-12 rounded-xl border cursor-pointer flex-shrink-0"
            />
            <span className="text-sm text-slate-600">{label}</span>
          </div>
        ))}
      </div>

      {/* Text color controls: top bar + footer (black/white per preference) */}
      <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-100">
        {(() => {
          const ann = sections.find((s) => s.type === 'announcement');
          if (!ann) return null;
          return (
            <div className="flex items-center gap-3 min-h-[48px]">
              <input
                type="color"
                value={ann.content.textColor || '#ffffff'}
                onChange={(e) =>
                  setSections(
                    sections.map((s) =>
                      s.type === 'announcement'
                        ? { ...s, content: { ...s.content, textColor: e.target.value } }
                        : s,
                    ),
                  )
                }
                className="w-12 h-12 rounded-xl border cursor-pointer flex-shrink-0"
              />
              <span className="text-sm text-slate-600">
                {localText(language, { ar: 'نص الشريط العلوي', en: 'Top bar text', fr: 'Texte barre' })}
              </span>
            </div>
          );
        })()}
        <div className="flex items-center gap-3 min-h-[48px]">
          <input
            type="color"
            value={colors.footerText || (colorLuminance(colors.footerBg) > 0.6 ? '#1a1a1a' : '#ffffff')}
            onChange={(e) => setColors({ ...colors, footerText: e.target.value })}
            className="w-12 h-12 rounded-xl border cursor-pointer flex-shrink-0"
          />
          <span className="text-sm text-slate-600">
            {localText(language, { ar: 'نص التذييل', en: 'Footer text', fr: 'Texte pied' })}
          </span>
          {colors.footerText && (
            <button
              type="button"
              onClick={() => setColors({ ...colors, footerText: undefined })}
              className="text-xs text-slate-400 hover:text-slate-600 underline"
            >
              {localText(language, { ar: 'تلقائي', en: 'Auto', fr: 'Auto' })}
            </button>
          )}
        </div>
      </div>
    </div>
  );

  // Shared template picker. Premium templates render as larger preview cards
  // above the standard templates (small color-dot pills).
  const allTemplates = Object.values(templates);
  const premiumTemplates = allTemplates.filter((t) => t.premium);
  const standardTemplates = allTemplates.filter((t) => !t.premium);

  const templatePicker = (horizontal: boolean) => (
    <div className="p-4 border-b border-slate-100">
      <label className="block text-sm font-medium text-slate-700 mb-2">
        {localText(language, { ar: 'القوالب', en: 'Templates', fr: 'Modeles' })}
      </label>

      {/* Premium templates — preview cards */}
      {premiumTemplates.length > 0 && (
        <div className="mb-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#F7941D] uppercase tracking-wide mb-2">
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2l2.6 6.3L21 9l-5 4.3L17.5 20 12 16.5 6.5 20 8 13.3 3 9l6.4-.7z" />
            </svg>
            {localText(language, { ar: 'قوالب بريميوم', en: 'Premium', fr: 'Premium' })}
          </p>
          <div className={horizontal ? 'flex gap-2 overflow-x-auto pb-1' : 'grid grid-cols-1 sm:grid-cols-3 gap-2'}>
            {premiumTemplates.map((template) => {
              const isActive = selectedTemplateId === template.id;
              const isLocked = !!template.paidOnly && !seller?.isActivated;
              return (
                <button
                  key={template.id}
                  onClick={() => {
                    if (isLocked) {
                      // Exclusive template — send the seller to the founder offer
                      // (via the unsaved-changes guard if the editor is dirty).
                      if (isDirty) {
                        setPendingNavHref('/offer');
                      } else {
                        router.push('/offer');
                      }
                      return;
                    }
                    setPendingTemplateId(template.id);
                  }}
                  className={`${horizontal ? 'flex-shrink-0 w-44 ' : ''}relative text-start border rounded-xl overflow-hidden transition-all ${
                    isActive
                      ? 'border-[#0054A6] ring-2 ring-[#0054A6]/20'
                      : isLocked
                      ? 'border-slate-200 hover:border-[#F7941D]'
                      : 'border-slate-200 hover:border-[#0054A6]'
                  }`}
                >
                  {/* Color preview strip */}
                  <div className="h-12 flex" style={{ backgroundColor: template.colors.background }}>
                    <div className="flex-1" style={{ backgroundColor: template.colors.background }} />
                    <div className="w-1/4" style={{ backgroundColor: template.colors.primary }} />
                    <div className="w-1/4" style={{ backgroundColor: template.colors.accent }} />
                  </div>
                  {isLocked ? (
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide text-white bg-slate-900 flex items-center gap-1">
                      <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2a5 5 0 00-5 5v3H6a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2v-8a2 2 0 00-2-2h-1V7a5 5 0 00-5-5zm-3 8V7a3 3 0 016 0v3H9z" />
                      </svg>
                      {localText(language, { ar: 'حصري', en: 'Exclusive', fr: 'Exclusif' })}
                    </span>
                  ) : (
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide text-white bg-[#F7941D]">
                      {localText(language, { ar: 'بريميوم', en: 'Premium', fr: 'Premium' })}
                    </span>
                  )}
                  <div className="px-2.5 py-2 bg-white">
                    <span className={`block text-xs font-medium ${isActive ? 'text-[#0054A6]' : 'text-slate-700'}`}>
                      {getTemplateName(template, language)}
                    </span>
                    {isLocked && (
                      <span className="block text-[10px] font-medium text-[#F7941D] mt-0.5">
                        {localText(language, { ar: 'عرض المؤسسين ←', en: 'Founder offer →', fr: 'Offre fondateur →' })}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Standard templates — pills */}
      <div className={horizontal ? 'flex gap-2 overflow-x-auto pb-1' : 'flex flex-wrap gap-2'}>
        {standardTemplates.map((template) => (
          <button
            key={template.id}
            onClick={() => setPendingTemplateId(template.id)}
            className={`${horizontal ? 'flex-shrink-0 ' : ''}px-3 py-2 text-xs border rounded-lg transition-colors flex items-center gap-1.5 min-h-[40px] ${
              selectedTemplateId === template.id
                ? 'border-[#0054A6] bg-blue-50 text-[#0054A6] font-medium'
                : 'border-slate-200 hover:border-[#0054A6] hover:bg-slate-50'
            }`}
          >
            <span className="inline-block w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: template.colors.primary }} />
            <span className="inline-block w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: template.colors.accent }} />
            <span>{getTemplateName(template, language)}</span>
          </button>
        ))}
      </div>
    </div>
  );

  // Shared add-section dropdown
  const addSectionDropdown = showAddSection && (
    <div className="mb-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
      <p className="text-xs text-slate-500 mb-2">
        {localText(language, { ar: 'اختر نوع القسم', en: 'Choose section type', fr: 'Choisir le type de section' })}
      </p>
      <div className="space-y-1">
        {availableSectionTypes.map((type) => (
          <button
            key={type}
            onClick={() => addSection(type)}
            className="w-full text-start px-3 py-2.5 text-sm rounded hover:bg-white transition-colors min-h-[44px]"
          >
            {getSectionLabel(type, language)}
          </button>
        ))}
      </div>
    </div>
  );

  // Shared sections list — touch-friendly rows: [toggle] [name] [up] [down] [delete]
  const sectionsList = (onSelect: (id: string) => void) => (
    <div className="space-y-2">
      {sortedSections.map((section, index) => (
        <div
          key={section.id}
          className={`px-2 py-1.5 rounded-xl border transition-colors cursor-pointer ${
            selectedSectionId === section.id
              ? 'border-[#0054A6] bg-blue-50'
              : 'border-slate-200 hover:border-slate-300'
          }`}
          onClick={() => onSelect(section.id)}
        >
          <div className="flex items-center gap-1">
            <div className="min-w-[44px] min-h-[44px] flex items-center justify-center flex-shrink-0">
              <ToggleSwitch
                checked={section.enabled}
                onChange={() => toggleSection(section.id)}
                stopPropagation
                title={localText(language, { ar: 'تفعيل/تعطيل', en: 'Enable/disable', fr: 'Activer/desactiver' })}
              />
            </div>

            <span className={`flex-1 text-sm truncate ${!section.enabled ? 'opacity-50' : ''}`}>
              {getSectionLabel(section.type, language)}
            </span>

            <button
              onClick={(e) => { e.stopPropagation(); moveSection(index, 'up'); }}
              disabled={index === 0}
              className="text-slate-400 hover:text-slate-600 disabled:opacity-30 min-w-[40px] min-h-[44px] flex items-center justify-center"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
              </svg>
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); moveSection(index, 'down'); }}
              disabled={index === sortedSections.length - 1}
              className="text-slate-400 hover:text-slate-600 disabled:opacity-30 min-w-[40px] min-h-[44px] flex items-center justify-center"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); deleteSection(section.id); }}
              className="text-slate-400 hover:text-red-500 min-w-[40px] min-h-[44px] flex items-center justify-center"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <DashboardLayout
      seller={seller}
      title={localText(language, { ar: 'محرر القالب', en: 'Template Editor', fr: 'Editeur de boutique' })}
      subtitle={localText(language, { ar: 'خصص مظهر متجرك', en: 'Customize your store appearance', fr: "Personnaliser l'apparence de votre boutique" })}
      headerActions={
        <div className="flex items-center gap-3">
          {unsavedIndicator}
          <a
            href={`/${storefront.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:block px-3 py-1.5 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50"
          >
            {localText(language, { ar: 'فتح المتجر', en: 'Open store', fr: 'Ouvrir la boutique' })}
          </a>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? localText(language, { ar: 'جاري الحفظ...', en: 'Saving...', fr: 'Enregistrement...' }) : localText(language, { ar: 'حفظ', en: 'Save', fr: 'Enregistrer' })}
          </Button>
        </div>
      }
    >
      {/* ===== MOBILE LAYOUT (<md) ===== */}
      <div className="md:hidden flex flex-col h-[calc(100vh-180px)]">
        {/* Mobile Tab Bar */}
        <div className="flex gap-1 bg-slate-100 rounded-xl p-1 mb-3 flex-shrink-0">
          {([
            { key: 'sections' as const, label: localText(language, { ar: 'الأقسام', en: 'Sections', fr: 'Sections' }) },
            { key: 'edit' as const, label: localText(language, { ar: 'تحرير', en: 'Edit', fr: 'Modifier' }) },
            { key: 'colors' as const, label: localText(language, { ar: 'الألوان', en: 'Colors', fr: 'Couleurs' }) },
          ]).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 py-3 text-sm font-medium rounded-lg transition-colors ${
                activeTab === tab.key
                  ? 'bg-white text-[#0054A6] shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Mobile Content Area */}
        <div className="flex-1 overflow-y-auto min-h-0">
          {/* Sections Tab */}
          {activeTab === 'sections' && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col h-full">
              {templatePicker(true)}

              {/* Sections List */}
              <div className="flex-1 overflow-y-auto p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-slate-700">
                    {localText(language, { ar: 'الأقسام', en: 'Sections', fr: 'Sections' })}
                  </h3>
                  <button
                    onClick={() => setShowAddSection(!showAddSection)}
                    className="text-xs text-[#0054A6] hover:underline min-h-[44px] px-2"
                  >
                    {localText(language, { ar: '+ إضافة', en: '+ Add', fr: '+ Ajouter' })}
                  </button>
                </div>

                {addSectionDropdown}
                {sectionsList(selectSectionMobile)}
              </div>
            </div>
          )}

          {/* Edit Tab */}
          {activeTab === 'edit' && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col h-full">
              {selectedSection ? (
                <>
                  <div className="p-4 border-b border-slate-100 flex items-center gap-3">
                    <button
                      onClick={() => setActiveTab('sections')}
                      className="text-slate-400 hover:text-slate-600 min-w-[44px] min-h-[44px] flex items-center justify-center -ms-2"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={isRTL ? "M9 5l7 7-7 7" : "M15 19l-7-7 7-7"} />
                      </svg>
                    </button>
                    <h3 className="font-semibold text-slate-900">
                      {getSectionLabel(selectedSection.type, language)}
                    </h3>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4">
                    <SectionEditor
                      section={selectedSection}
                      onUpdate={(field, value) => updateSectionContent(selectedSection.id, field, value)}
                      onImageUpload={(file) => handleImageUpload(selectedSection.id, file)}
                      isRTL={isRTL}
                      language={language}
                      primaryColor={colors.primary}
                    />
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-slate-400 p-8">
                  <div className="text-center">
                    <p className="mb-3">{localText(language, { ar: 'اختر قسماً للتحرير', en: 'Select a section to edit', fr: 'Selectionnez une section a modifier' })}</p>
                    <button
                      onClick={() => setActiveTab('sections')}
                      className="text-sm text-[#0054A6] hover:underline"
                    >
                      {localText(language, { ar: 'عرض الأقسام', en: 'View sections', fr: 'Voir les sections' })}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Colors Tab */}
          {activeTab === 'colors' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <h3 className="text-sm font-medium text-slate-700 mb-4">
                {localText(language, { ar: 'الألوان', en: 'Colors', fr: 'Couleurs' })}
              </h3>
              {colorsPanel}
            </div>
          )}
        </div>

        {/* Mobile Sticky Bottom Bar */}
        <div className="flex-shrink-0 pt-3 flex gap-2">
          <button
            onClick={() => setShowMobilePreview(true)}
            className="flex-1 py-3 border border-slate-200 rounded-xl text-sm text-slate-600 text-center font-medium flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            {localText(language, { ar: 'معاينة', en: 'Preview', fr: 'Apercu' })}
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 py-3 bg-[#0054A6] text-white rounded-xl text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isDirty && !saving && <span className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" />}
            {saving ? localText(language, { ar: 'جاري الحفظ...', en: 'Saving...', fr: 'Enregistrement...' }) : localText(language, { ar: 'حفظ', en: 'Save', fr: 'Enregistrer' })}
          </button>
        </div>
      </div>

      {/* ===== DESKTOP LAYOUT (md+) ===== */}
      <div className="hidden md:flex gap-4 h-[calc(100vh-180px)]">
        {/* Left Panel — editing controls */}
        <div className="w-[360px] flex-shrink-0 bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col">
          {selectedSection ? (
            <>
              {/* Section editor with back header */}
              <div className="p-4 border-b border-slate-100 flex items-center gap-3 flex-shrink-0">
                <button
                  onClick={() => setSelectedSectionId(null)}
                  className="text-slate-400 hover:text-slate-600 min-w-[36px] min-h-[36px] flex items-center justify-center -ms-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={isRTL ? "M9 5l7 7-7 7" : "M15 19l-7-7 7-7"} />
                  </svg>
                </button>
                <h3 className="font-semibold text-slate-900">
                  {getSectionLabel(selectedSection.type, language)}
                </h3>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                <SectionEditor
                  section={selectedSection}
                  onUpdate={(field, value) => updateSectionContent(selectedSection.id, field, value)}
                  onImageUpload={(file) => handleImageUpload(selectedSection.id, file)}
                  isRTL={isRTL}
                  language={language}
                  primaryColor={colors.primary}
                />
              </div>
            </>
          ) : (
            <div className="flex-1 overflow-y-auto">
              {templatePicker(false)}

              {/* Sections List */}
              <div className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-slate-700">
                    {localText(language, { ar: 'الأقسام', en: 'Sections', fr: 'Sections' })}
                  </h3>
                  <button
                    onClick={() => setShowAddSection(!showAddSection)}
                    className="text-xs text-[#0054A6] hover:underline px-2 py-1"
                  >
                    {localText(language, { ar: '+ إضافة', en: '+ Add', fr: '+ Ajouter' })}
                  </button>
                </div>

                {addSectionDropdown}
                {sectionsList(setSelectedSectionId)}
              </div>

              {/* Colors */}
              <div className="p-4 border-t border-slate-100">
                <h3 className="text-sm font-medium text-slate-700 mb-3">
                  {localText(language, { ar: 'الألوان', en: 'Colors', fr: 'Couleurs' })}
                </h3>
                {colorsPanel}
              </div>
            </div>
          )}
        </div>

        {/* Right Panel — live preview */}
        <div className="flex-1 min-w-0 bg-slate-100 rounded-2xl border border-slate-200 overflow-hidden flex flex-col">
          {isDesktop && <PreviewFrame>{editorPreview}</PreviewFrame>}
        </div>
      </div>

      {/* ===== MOBILE FULL-SCREEN PREVIEW ===== */}
      {showMobilePreview && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col md:hidden">
          <div className="flex items-center justify-between px-4 h-14 border-b border-slate-200 flex-shrink-0">
            <span className="text-sm font-medium text-slate-700">
              {localText(language, { ar: 'معاينة مباشرة', en: 'Live Preview', fr: 'Aperçu en direct' })}
            </span>
            <button
              onClick={() => setShowMobilePreview(false)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-500 hover:text-slate-700"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          {/* translateZ(0) contains the storefront's position:fixed header/drawer
              inside the scroll area so they can't cover the overlay's close bar */}
          <div className="flex-1 overflow-y-auto" style={{ transform: 'translateZ(0)' }}>
            {editorPreview}
          </div>
        </div>
      )}

      {/* Template apply confirmation */}
      <ConfirmDialog
        open={pendingTemplateId !== null}
        title={localText(language, { ar: 'تطبيق القالب؟', en: 'Apply template?', fr: 'Appliquer le modèle ?' })}
        message={localText(language, {
          ar: 'تطبيق قالب جديد راح يبدّل الأقسام والألوان الحالية. التغيير ما يتسجلش حتى تضغط حفظ.',
          en: 'Applying a template replaces your current sections and colors. Nothing is saved until you press Save.',
          fr: "L'application d'un modèle remplace vos sections et couleurs actuelles. Rien n'est enregistré avant d'appuyer sur Enregistrer.",
        })}
        confirmLabel={localText(language, { ar: 'تطبيق', en: 'Apply', fr: 'Appliquer' })}
        cancelLabel={localText(language, { ar: 'إلغاء', en: 'Cancel', fr: 'Annuler' })}
        onConfirm={() => {
          if (pendingTemplateId) applyTemplateNow(pendingTemplateId);
          setPendingTemplateId(null);
        }}
        onCancel={() => setPendingTemplateId(null)}
      />

      {/* Leave-without-saving confirmation */}
      <ConfirmDialog
        open={pendingNavHref !== null}
        title={localText(language, { ar: 'تغييرات غير محفوظة', en: 'Unsaved changes', fr: 'Modifications non enregistrées' })}
        message={localText(language, {
          ar: 'عندك تغييرات ما زالت ما تحفظت. تخرج بلا ما تحفظ؟',
          en: 'You have unsaved changes. Leave without saving?',
          fr: 'Vous avez des modifications non enregistrées. Quitter sans enregistrer ?',
        })}
        confirmLabel={localText(language, { ar: 'اخرج بلا حفظ', en: 'Leave', fr: 'Quitter' })}
        cancelLabel={localText(language, { ar: 'ابقَ هنا', en: 'Stay', fr: 'Rester' })}
        destructive
        onConfirm={() => {
          const href = pendingNavHref;
          setPendingNavHref(null);
          savedSnapshotRef.current = serializedState; // suppress re-interception
          if (href) router.push(href);
        }}
        onCancel={() => setPendingNavHref(null)}
      />

      <ToastViewport toasts={toasts} />
    </DashboardLayout>
  );
}
