'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery, useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { Doc, Id } from '@/convex/_generated/dataModel';
import { useLanguage } from '@/lib/LanguageContext';
import { localText } from '@/lib/translations';
import { useCurrentSeller } from '@/hooks/useCurrentSeller';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import ImageUpload from '@/components/ui/ImageUpload';
import { sellerHasAccess } from '@/lib/sellerAccess';
import FounderOfferGate from '@/components/dashboard/FounderOfferGate';
import { getR2PublicUrl } from '@/lib/r2';
import { CATEGORY_PRESETS } from '@/lib/categoryPresets';

type Category = Doc<'categories'>;

interface FormState {
  name: string;
  nameAr: string;
  slug: string;
  parentId: Id<'categories'> | null;
  imageKey: string | undefined;
  descriptionEn: string;
  descriptionAr: string;
}

const emptyForm: FormState = {
  name: '',
  nameAr: '',
  slug: '',
  parentId: null,
  imageKey: undefined,
  descriptionEn: '',
  descriptionAr: '',
};

export default function CategoriesPage() {
  const { language } = useLanguage();
  const { seller } = useCurrentSeller();

  const categories = useQuery(api.categories.getCategories);
  const productCounts = useQuery(api.products.getProductCountsByCategory) as
    | Record<string, number>
    | undefined;
  const createCategory = useMutation(api.categories.createCategory);
  const updateCategory = useMutation(api.categories.updateCategory);
  const deleteCategory = useMutation(api.categories.deleteCategory);
  const applyCategoryPreset = useMutation(api.categories.applyCategoryPreset);
  const [applyingPreset, setApplyingPreset] = useState<string | null>(null);

  const handleApplyPreset = async (presetId: string) => {
    const preset = CATEGORY_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setApplyingPreset(presetId);
    try {
      await applyCategoryPreset({ parents: preset.parents });
    } catch (e) {
      console.error('Apply preset failed:', e);
      alert((e as Error).message);
    } finally {
      setApplyingPreset(null);
    }
  };

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<Id<'categories'> | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [slugTouched, setSlugTouched] = useState(false);

  const slugCheck = useQuery(
    api.categories.checkCategorySlugAvailability,
    form.slug ? { slug: form.slug, excludeId: editingId ?? undefined } : 'skip',
  );

  // Auto-derive slug from English name when creating, unless user typed one
  useEffect(() => {
    if (!showForm || editingId || slugTouched) return;
    if (!form.name) return;
    const base = form.name
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\u0600-\u06ff]+/gi, '-')
      .replace(/^-+|-+$/g, '');
    setForm((f) => ({ ...f, slug: base }));
  }, [form.name, showForm, editingId, slugTouched]);

  const tree = useMemo(() => {
    if (!categories) return { topLevel: [] as Category[], childrenByParent: new Map<string, Category[]>() };
    const topLevel: Category[] = [];
    const childrenByParent = new Map<string, Category[]>();
    for (const c of categories) {
      if (!c.parentId) {
        topLevel.push(c);
      } else {
        const list = childrenByParent.get(c.parentId) ?? [];
        list.push(c);
        childrenByParent.set(c.parentId, list);
      }
    }
    topLevel.sort((a, b) => a.sortOrder - b.sortOrder);
    return { topLevel, childrenByParent };
  }, [categories]);

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.nameAr.trim()) {
      alert(localText(language, { ar: 'يرجى ملء الاسم بالإنجليزية والعربية', en: 'Please fill in both English and Arabic names', fr: 'Veuillez remplir les noms en anglais et en arabe' }));
      return;
    }
    if (slugCheck && !slugCheck.available && slugCheck.reason === 'taken') {
      alert(localText(language, { ar: 'هذا الـ slug مستعمل', en: 'This slug is already taken', fr: 'Ce slug est déjà pris' }));
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateCategory({
          categoryId: editingId,
          name: form.name,
          nameAr: form.nameAr,
          slug: form.slug || undefined,
          parentId: form.parentId ?? null,
          imageKey: form.imageKey ?? null,
          descriptionEn: form.descriptionEn,
          descriptionAr: form.descriptionAr,
        });
      } else {
        await createCategory({
          name: form.name,
          nameAr: form.nameAr,
          slug: form.slug || undefined,
          parentId: form.parentId ?? undefined,
          imageKey: form.imageKey,
          descriptionEn: form.descriptionEn || undefined,
          descriptionAr: form.descriptionAr || undefined,
        });
      }
      resetForm();
    } catch (error) {
      console.error('Save error:', error);
      alert((error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (category: Category) => {
    setEditingId(category._id);
    setForm({
      name: category.name,
      nameAr: category.nameAr,
      slug: category.slug ?? '',
      parentId: (category.parentId ?? null) as Id<'categories'> | null,
      imageKey: category.imageKey,
      descriptionEn: category.descriptionEn ?? '',
      descriptionAr: category.descriptionAr ?? '',
    });
    setSlugTouched(true);
    setShowForm(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddChild = (parentId: Id<'categories'>) => {
    setEditingId(null);
    setForm({ ...emptyForm, parentId });
    setSlugTouched(false);
    setShowForm(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddTopLevel = () => {
    setEditingId(null);
    setForm(emptyForm);
    setSlugTouched(false);
    setShowForm(true);
  };

  const handleDelete = async (categoryId: Id<'categories'>, hasChildren: boolean) => {
    const msg = hasChildren
      ? localText(language, {
          ar: 'هذه الفئة عندها فئات فرعية. الفرعيات تولّيوا توب-ليفل بعد الحذف. متأكد؟',
          en: 'This category has subcategories. They will become top-level after delete. Continue?',
          fr: 'Cette catégorie a des sous-catégories. Elles deviendront principales après suppression. Continuer ?',
        })
      : localText(language, { ar: 'هل أنت متأكد من حذف هذه الفئة؟', en: 'Are you sure you want to delete this category?', fr: 'Êtes-vous sûr de vouloir supprimer cette catégorie ?' });
    if (!confirm(msg)) return;
    await deleteCategory({ categoryId });
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setSlugTouched(false);
  };

  const layoutTitle = localText(language, { ar: 'فئات المنتجات', en: 'Product Categories', fr: 'Catégories de produits' });
  const layoutSubtitle = localText(language, {
    ar: 'نظّم منتجاتك في فئات وفئات فرعية',
    en: 'Organize your products into categories and subcategories',
    fr: 'Organisez vos produits en catégories et sous-catégories',
  });

  if (seller && !sellerHasAccess(seller)) {
    return (
      <DashboardLayout seller={seller} title={layoutTitle}>
        <FounderOfferGate />
      </DashboardLayout>
    );
  }

  if (!categories) {
    return (
      <DashboardLayout seller={seller} title={layoutTitle} subtitle={layoutSubtitle}>
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-slate-200 rounded w-1/3"></div>
          <div className="h-64 bg-slate-200 rounded-2xl"></div>
        </div>
      </DashboardLayout>
    );
  }

  const slugStatus = (() => {
    if (!form.slug) return null;
    if (!slugCheck) return null;
    if (slugCheck.available) return { ok: true, msg: localText(language, { ar: 'متاح ✓', en: 'Available ✓', fr: 'Disponible ✓' }) };
    if (slugCheck.reason === 'taken') return { ok: false, msg: localText(language, { ar: 'مستعمل', en: 'Already taken', fr: 'Déjà pris' }) };
    return { ok: false, msg: localText(language, { ar: 'غير صالح', en: 'Invalid', fr: 'Invalide' }) };
  })();

  const renderImageThumb = (cat: Category, size: 'md' | 'lg' = 'md') => {
    const dim = size === 'lg' ? 'w-16 h-16' : 'w-12 h-12';
    if (cat.imageKey) {
      return (
        <img
          src={getR2PublicUrl(cat.imageKey)}
          alt={cat.name}
          className={`${dim} rounded-lg object-cover border border-slate-200 flex-shrink-0`}
        />
      );
    }
    return (
      <div className={`${dim} rounded-lg bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center flex-shrink-0`}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-slate-400">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
      </div>
    );
  };

  const renderActions = (cat: Category, isParent: boolean, hasChildren: boolean) => (
    <div className="flex items-center gap-1 flex-shrink-0">
      {isParent && (
        <button
          onClick={() => handleAddChild(cat._id)}
          className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          title={localText(language, { ar: 'إضافة فئة فرعية', en: 'Add subcategory', fr: 'Ajouter sous-catégorie' })}
        >
          + {localText(language, { ar: 'فرعية', en: 'Sub', fr: 'Sous' })}
        </button>
      )}
      <button
        onClick={() => handleEdit(cat)}
        className="p-2 text-slate-500 hover:text-[#0054A6] hover:bg-blue-50 rounded-lg transition-colors"
        title={localText(language, { ar: 'تعديل', en: 'Edit', fr: 'Modifier' })}
        aria-label="Edit"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
        </svg>
      </button>
      <button
        onClick={() => handleDelete(cat._id, hasChildren)}
        className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
        title={localText(language, { ar: 'حذف', en: 'Delete', fr: 'Supprimer' })}
        aria-label="Delete"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        </svg>
      </button>
    </div>
  );

  return (
    <DashboardLayout
      seller={seller}
      title={layoutTitle}
      subtitle={layoutSubtitle}
      headerActions={
        !showForm ? (
          <Button onClick={handleAddTopLevel}>
            + {localText(language, { ar: 'فئة جديدة', en: 'New Category', fr: 'Nouvelle catégorie' })}
          </Button>
        ) : undefined
      }
    >
    <div className="space-y-6 max-w-5xl">

      {/* Add/Edit Form Panel */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {editingId
                  ? localText(language, { ar: 'تعديل الفئة', en: 'Edit Category', fr: 'Modifier la catégorie' })
                  : form.parentId
                  ? localText(language, { ar: 'إضافة فئة فرعية', en: 'New Subcategory', fr: 'Nouvelle sous-catégorie' })
                  : localText(language, { ar: 'إضافة فئة جديدة', en: 'New Category', fr: 'Nouvelle catégorie' })}
              </h2>
              {form.parentId && (
                <p className="text-xs text-slate-500 mt-0.5">
                  {localText(language, { ar: 'تحت:', en: 'Under:', fr: 'Sous :' })}{' '}
                  <span className="font-medium text-slate-700">
                    {tree.topLevel.find((p) => p._id === form.parentId)?.name}
                  </span>
                </p>
              )}
            </div>
            <button
              onClick={resetForm}
              className="text-slate-400 hover:text-slate-700 p-1"
              aria-label="Close"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
            </button>
          </div>

          <div className="p-6 space-y-5">
            {/* Names */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {localText(language, { ar: 'الاسم بالإنجليزية', en: 'English Name', fr: 'Nom anglais' })} *
                </label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Shirts"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {localText(language, { ar: 'الاسم بالعربية', en: 'Arabic Name', fr: 'Nom arabe' })} *
                </label>
                <Input
                  value={form.nameAr}
                  onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
                  placeholder="قمصان"
                  dir="rtl"
                />
              </div>
            </div>

            {/* Parent + Slug */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {localText(language, { ar: 'الفئة الأم', en: 'Parent', fr: 'Parente' })}
                </label>
                <select
                  value={form.parentId ?? ''}
                  onChange={(e) => setForm({ ...form, parentId: (e.target.value || null) as Id<'categories'> | null })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#0054A6] focus:border-transparent"
                >
                  <option value="">
                    {localText(language, { ar: '— فئة رئيسية —', en: '— Top level —', fr: '— Niveau supérieur —' })}
                  </option>
                  {tree.topLevel
                    .filter((p) => p._id !== editingId)
                    .map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} / {p.nameAr}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {localText(language, { ar: 'رابط URL', en: 'URL slug', fr: 'Slug URL' })}
                </label>
                <div className="flex items-center">
                  <span className="px-2 py-2 text-xs text-slate-400 bg-slate-100 border border-r-0 border-slate-300 rounded-s-lg whitespace-nowrap">
                    /c/
                  </span>
                  <input
                    value={form.slug}
                    onChange={(e) => { setForm({ ...form, slug: e.target.value }); setSlugTouched(true); }}
                    placeholder="shirts"
                    dir="ltr"
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-e-lg focus:outline-none focus:ring-2 focus:ring-[#0054A6] focus:border-transparent"
                  />
                </div>
                {slugStatus && (
                  <div className={`mt-1 text-xs ${slugStatus.ok ? 'text-green-600' : 'text-red-600'}`}>
                    {slugStatus.msg}
                  </div>
                )}
              </div>
            </div>

            {/* Image */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {localText(language, { ar: 'صورة الفئة', en: 'Category Image', fr: 'Image' })}
                <span className="text-slate-400 font-normal ms-1">
                  ({localText(language, { ar: 'اختياري', en: 'optional', fr: 'optionnel' })})
                </span>
              </label>
              <p className="text-xs text-slate-500 mb-2">
                {localText(language, {
                  ar: 'تستعمل في تايل الفئة وفي الـhero تاع صفحة الفئة. مقاس مثالي: 1200×900',
                  en: 'Used in the category tile and as the hero on the category page. Ideal: 1200×900',
                  fr: 'Utilisée pour la tuile et le hero de la page. Idéal : 1200×900',
                })}
              </p>
              <ImageUpload
                value={form.imageKey ? [form.imageKey] : []}
                onChange={(keys) => setForm({ ...form, imageKey: keys[0] })}
                maxImages={1}
                folder="categories"
                id="category-image-upload"
              />
            </div>

            {/* Descriptions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {localText(language, { ar: 'وصف بالإنجليزية', en: 'English description', fr: 'Description anglaise' })}
                  <span className="text-slate-400 font-normal ms-1">
                    ({localText(language, { ar: 'اختياري', en: 'optional', fr: 'optionnel' })})
                  </span>
                </label>
                <textarea
                  value={form.descriptionEn}
                  onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0054A6] focus:border-transparent"
                  dir="ltr"
                  placeholder="High-quality shirts for every occasion..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {localText(language, { ar: 'وصف بالعربية', en: 'Arabic description', fr: 'Description arabe' })}
                  <span className="text-slate-400 font-normal ms-1">
                    ({localText(language, { ar: 'اختياري', en: 'optional', fr: 'optionnel' })})
                  </span>
                </label>
                <textarea
                  value={form.descriptionAr}
                  onChange={(e) => setForm({ ...form, descriptionAr: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0054A6] focus:border-transparent"
                  dir="rtl"
                  placeholder="قمصان بجودة عالية لكل المناسبات..."
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2 border-t border-slate-100">
              <Button onClick={handleSubmit} disabled={saving}>
                {saving
                  ? localText(language, { ar: 'جاري الحفظ...', en: 'Saving...', fr: 'Enregistrement...' })
                  : editingId
                  ? localText(language, { ar: 'حفظ التغييرات', en: 'Save changes', fr: 'Enregistrer' })
                  : localText(language, { ar: 'إضافة الفئة', en: 'Add category', fr: 'Ajouter' })}
              </Button>
              <Button variant="secondary" onClick={resetForm}>
                {localText(language, { ar: 'إلغاء', en: 'Cancel', fr: 'Annuler' })}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Categories Tree */}
      {tree.topLevel.length === 0 ? (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-slate-400">
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
              </svg>
            </div>
            <h3 className="text-base font-semibold text-slate-900 mb-1">
              {localText(language, { ar: 'لا توجد فئات بعد', en: 'No categories yet', fr: 'Aucune catégorie' })}
            </h3>
            <p className="text-sm text-slate-500 mb-5 max-w-sm mx-auto">
              {localText(language, {
                ar: 'إبدا بقالب جاهز بضربة وحدة، ولا أنشئ فئة يدوياً.',
                en: 'Start with a ready-made preset in one click, or create a category manually.',
                fr: 'Commencez avec un modèle prêt en un clic, ou créez une catégorie manuellement.',
              })}
            </p>
            {!showForm && (
              <Button onClick={handleAddTopLevel} variant="secondary">
                + {localText(language, { ar: 'إنشاء يدوي', en: 'Create manually', fr: 'Créer manuellement' })}
              </Button>
            )}
          </div>

          {/* Preset picker */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
              <h3 className="text-base font-semibold text-slate-900">
                {localText(language, { ar: 'قوالب جاهزة', en: 'Quick-start presets', fr: 'Modèles rapides' })}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {localText(language, {
                  ar: 'إختار حسب نوع متجرك. تقدر تعدل ولا تحذف أي فئة من بعد.',
                  en: 'Pick the one closest to your store. You can edit or delete any category afterwards.',
                  fr: 'Choisissez selon votre boutique. Vous pourrez tout modifier ensuite.',
                })}
              </p>
            </div>
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CATEGORY_PRESETS.map((preset) => {
                const totalChildren = preset.parents.reduce((sum, p) => sum + (p.children?.length ?? 0), 0);
                const isApplying = applyingPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => handleApplyPreset(preset.id)}
                    disabled={applyingPreset !== null}
                    className="group flex items-start gap-3 p-4 border border-slate-200 hover:border-[#0054A6] rounded-xl transition-colors text-left disabled:opacity-50"
                  >
                    <div className="text-2xl flex-shrink-0 leading-none mt-0.5">{preset.icon}</div>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-slate-900 text-sm group-hover:text-[#0054A6]">
                        {localText(language, preset.label)}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                        {localText(language, preset.description)}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1.5 font-mono">
                        {preset.parents.length} {localText(language, { ar: 'رئيسية', en: 'parents', fr: 'parents' })}
                        {totalChildren > 0 && (
                          <> · {totalChildren} {localText(language, { ar: 'فرعية', en: 'subcategories', fr: 'sous-cat.' })}</>
                        )}
                      </div>
                      {isApplying && (
                        <div className="text-xs text-[#0054A6] mt-2">
                          {localText(language, { ar: 'جاري الإنشاء...', en: 'Creating...', fr: 'Création...' })}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {tree.topLevel.map((parent) => {
            const children = (tree.childrenByParent.get(parent._id) ?? []).sort((a, b) => a.sortOrder - b.sortOrder);
            const isExpanded = expanded[parent._id] ?? true;
            const parentCount = (productCounts ?? {})[parent._id] ?? 0;

            return (
              <div key={parent._id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                {/* Parent row */}
                <div className="px-4 py-3 flex items-center gap-3 hover:bg-slate-50/50 transition-colors">
                  {children.length > 0 ? (
                    <button
                      onClick={() => setExpanded((e) => ({ ...e, [parent._id]: !isExpanded }))}
                      className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors flex-shrink-0"
                      aria-label={isExpanded ? 'Collapse' : 'Expand'}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.15s' }}>
                        <polyline points="9 6 15 12 9 18" />
                      </svg>
                    </button>
                  ) : (
                    <span className="w-7 flex-shrink-0" />
                  )}

                  {renderImageThumb(parent, 'lg')}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-slate-900 text-base">{parent.name}</span>
                      <span className="text-sm text-slate-500" dir="rtl">{parent.nameAr}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-0.5 text-xs text-slate-500">
                      {parent.slug && (
                        <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">
                          /c/{parent.slug}
                        </span>
                      )}
                      <span>
                        {parentCount} {localText(language, { ar: 'منتج', en: 'products', fr: 'produits' })}
                      </span>
                      {children.length > 0 && (
                        <span>
                          · {children.length} {localText(language, { ar: 'فئة فرعية', en: 'subcategories', fr: 'sous-catégories' })}
                        </span>
                      )}
                    </div>
                  </div>

                  {renderActions(parent, true, children.length > 0)}
                </div>

                {/* Children */}
                {isExpanded && children.length > 0 && (
                  <div className="border-t border-slate-100 bg-slate-50/30">
                    {children.map((child, i) => {
                      const childCount = (productCounts ?? {})[child._id] ?? 0;
                      return (
                        <div
                          key={child._id}
                          className={`px-4 py-2.5 flex items-center gap-3 hover:bg-white/80 transition-colors ${i !== children.length - 1 ? 'border-b border-slate-100' : ''}`}
                        >
                          <span className="w-7 flex-shrink-0 flex justify-center text-slate-300">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                              <path d="M9 6v8a3 3 0 0 0 3 3h6" />
                            </svg>
                          </span>

                          {renderImageThumb(child, 'md')}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium text-slate-900 text-sm">{child.name}</span>
                              <span className="text-xs text-slate-500" dir="rtl">{child.nameAr}</span>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                              {child.slug && (
                                <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 text-[10px]">
                                  /c/{child.slug}
                                </span>
                              )}
                              <span>
                                {childCount} {localText(language, { ar: 'منتج', en: 'products', fr: 'produits' })}
                              </span>
                            </div>
                          </div>

                          {renderActions(child, false, false)}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
    </DashboardLayout>
  );
}
