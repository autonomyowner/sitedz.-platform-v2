'use client';

import { localText, type Language } from '@/lib/translations';
import { getR2PublicUrl } from '@/lib/r2';
import { StorefrontSection } from '@/components/storefront/sections';
import Input from '@/components/ui/Input';

interface SectionEditorProps {
  section: StorefrontSection;
  onUpdate: (field: string, value: unknown) => void;
  onImageUpload: (file: File) => void;
  isRTL: boolean;
  language: Language;
  primaryColor: string;
}

export default function SectionEditor({ section, onUpdate, onImageUpload, isRTL, language, primaryColor }: SectionEditorProps) {
  const renderField = (field: string, label: string, labelAr: string, type: 'text' | 'textarea' | 'color' | 'number' = 'text', labelFr?: string) => {
    const value = section.content[field as keyof typeof section.content] || '';

    return (
      <div key={field} className="mb-4">
        <label className="block text-sm font-medium text-slate-700 mb-1">
          {localText(language, { ar: labelAr, en: label, fr: labelFr || label })}
        </label>
        {type === 'textarea' ? (
          <textarea
            value={value as string}
            onChange={(e) => onUpdate(field, e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0054A6]"
          />
        ) : type === 'color' ? (
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={(value as string) || primaryColor}
              onChange={(e) => onUpdate(field, e.target.value)}
              className="w-10 h-10 rounded border cursor-pointer"
            />
            <input
              type="text"
              value={(value as string) || ''}
              onChange={(e) => onUpdate(field, e.target.value)}
              placeholder={primaryColor}
              className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono"
            />
          </div>
        ) : type === 'number' ? (
          <input
            type="number"
            value={value as number}
            onChange={(e) => onUpdate(field, parseInt(e.target.value) || 0)}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0054A6]"
          />
        ) : (
          <Input
            value={value as string}
            onChange={(e) => onUpdate(field, e.target.value)}
          />
        )}
      </div>
    );
  };

  const renderImageUpload = () => {
    const imageKey = section.content.imageKey;
    const imageUrl = imageKey ? getR2PublicUrl(imageKey) : null;

    return (
      <div className="mb-4">
        <label className="block text-sm font-medium text-slate-700 mb-2">
          {localText(language, { ar: 'صورة الخلفية', en: 'Background Image', fr: "Image d'arriere-plan" })}
        </label>
        <div className="flex items-start gap-3">
          {imageUrl ? (
            <div className="relative">
              <img src={imageUrl} alt="Section" className="w-24 h-16 object-cover rounded-lg border" />
              <button
                onClick={() => onUpdate('imageKey', '')}
                className="absolute -top-1.5 -right-1.5 w-6 h-6 bg-red-500 text-white rounded-full text-xs flex items-center justify-center"
              >
                ×
              </button>
            </div>
          ) : (
            <div className="w-24 h-16 bg-slate-100 rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 text-xs">
              {localText(language, { ar: 'صورة', en: 'Image', fr: 'Image' })}
            </div>
          )}
          <div>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImageUpload(file);
              }}
              className="hidden"
              id={`image-upload-${section.id}`}
            />
            <label
              htmlFor={`image-upload-${section.id}`}
              className="inline-block px-3 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm font-medium cursor-pointer hover:bg-slate-200 min-h-[36px]"
            >
              {localText(language, { ar: 'رفع', en: 'Upload', fr: 'Telecharger' })}
            </label>
          </div>
        </div>
      </div>
    );
  };

  // Render different fields based on section type
  switch (section.type) {
    case 'hero':
      return (
        <div>
          {renderField('title', 'Title (English)', 'العنوان (إنجليزي)', 'text', 'Titre (anglais)')}
          {renderField('titleAr', 'Title (Arabic)', 'العنوان (عربي)', 'text', 'Titre (arabe)')}
          {renderField('subtitle', 'Subtitle (English)', 'العنوان الفرعي (إنجليزي)', 'textarea', 'Sous-titre (anglais)')}
          {renderField('subtitleAr', 'Subtitle (Arabic)', 'العنوان الفرعي (عربي)', 'textarea', 'Sous-titre (arabe)')}
          {renderField('ctaText', 'Button Text (English)', 'نص الزر (إنجليزي)', 'text', 'Texte du bouton (anglais)')}
          {renderField('ctaTextAr', 'Button Text (Arabic)', 'نص الزر (عربي)', 'text', 'Texte du bouton (arabe)')}
          {renderField('ctaLink', 'Button Link', 'رابط الزر', 'text', 'Lien du bouton')}
          {renderImageUpload()}
          {section.content.imageKey && (
            <>
              {/* Overlay toggle */}
              <div className="mb-4 flex items-center justify-between">
                <label className="text-sm font-medium text-slate-700">
                  {localText(language, { ar: 'تعتيم الصورة', en: 'Darken Image', fr: "Assombrir l'image" })}
                </label>
                <button
                  type="button"
                  onClick={() => onUpdate('overlayEnabled', section.content.overlayEnabled === false ? true : false)}
                  className="relative w-11 h-6 rounded-full transition-colors"
                  style={{ backgroundColor: section.content.overlayEnabled !== false ? '#22c55e' : '#cbd5e1' }}
                >
                  <span
                    className="absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform"
                    style={{ transform: section.content.overlayEnabled !== false ? 'translateX(22px)' : 'translateX(2px)' }}
                  />
                </button>
              </div>
              {/* Overlay opacity % */}
              {section.content.overlayEnabled !== false && (
                <div className="mb-4">
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {localText(language, { ar: 'نسبة التعتيم', en: 'Darkness', fr: 'Assombrissement' })}
                    {' '}({section.content.overlayOpacity ?? 60}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={section.content.overlayOpacity ?? 60}
                    onChange={(e) => onUpdate('overlayOpacity', parseInt(e.target.value))}
                    className="w-full accent-[#0054A6]"
                  />
                </div>
              )}
            </>
          )}
          {renderField('backgroundColor', 'Overlay Color', 'لون الغطاء', 'color', 'Couleur de superposition')}
          {renderField('textColor', 'Text Color', 'لون النص', 'color', 'Couleur du texte')}
        </div>
      );

    case 'announcement':
      return (
        <div>
          {renderField('title', 'Text (English)', 'النص (إنجليزي)', 'text', 'Texte (anglais)')}
          {renderField('titleAr', 'Text (Arabic)', 'النص (عربي)', 'text', 'Texte (arabe)')}
          {renderField('backgroundColor', 'Background Color', 'لون الخلفية', 'color', "Couleur d'arriere-plan")}
          {renderField('textColor', 'Text Color', 'لون النص', 'color', 'Couleur du texte')}
        </div>
      );

    case 'featured':
      return (
        <div>
          {renderField('title', 'Title (English)', 'العنوان (إنجليزي)', 'text', 'Titre (anglais)')}
          {renderField('titleAr', 'Title (Arabic)', 'العنوان (عربي)', 'text', 'Titre (arabe)')}
          {renderField('productCount', 'Number of Products', 'عدد المنتجات', 'number', 'Nombre de produits')}
          {renderField('backgroundColor', 'Background Color', 'لون الخلفية', 'color', "Couleur d'arriere-plan")}
        </div>
      );

    case 'features':
      return (
        <div>
          {renderField('title', 'Title (English)', 'العنوان (إنجليزي)', 'text', 'Titre (anglais)')}
          {renderField('titleAr', 'Title (Arabic)', 'العنوان (عربي)', 'text', 'Titre (arabe)')}
          {renderField('backgroundColor', 'Background Color', 'لون الخلفية', 'color', "Couleur d'arriere-plan")}
          <p className="text-sm text-slate-500 mt-4">
            {localText(language, { ar: 'سيتم عرض 4 مميزات افتراضية', en: 'Default 4 features will be displayed', fr: '4 caracteristiques par defaut seront affichees' })}
          </p>
        </div>
      );

    case 'grid':
      return (
        <div>
          {renderField('title', 'Title (English)', 'العنوان (إنجليزي)', 'text', 'Titre (anglais)')}
          {renderField('titleAr', 'Title (Arabic)', 'العنوان (عربي)', 'text', 'Titre (arabe)')}
          {renderField('productsPerRow', 'Products Per Row', 'المنتجات في الصف', 'number', 'Produits par ligne')}
        </div>
      );

    case 'newsletter':
      return (
        <div>
          {renderField('title', 'Title (English)', 'العنوان (إنجليزي)', 'text', 'Titre (anglais)')}
          {renderField('titleAr', 'Title (Arabic)', 'العنوان (عربي)', 'text', 'Titre (arabe)')}
          {renderField('subtitle', 'Subtitle (English)', 'العنوان الفرعي (إنجليزي)', 'textarea', 'Sous-titre (anglais)')}
          {renderField('subtitleAr', 'Subtitle (Arabic)', 'العنوان الفرعي (عربي)', 'textarea', 'Sous-titre (arabe)')}
          {renderField('backgroundColor', 'Background Color', 'لون الخلفية', 'color', "Couleur d'arriere-plan")}
        </div>
      );

    case 'about':
      return (
        <div>
          {renderField('title', 'Title (English)', 'العنوان (إنجليزي)', 'text', 'Titre (anglais)')}
          {renderField('titleAr', 'Title (Arabic)', 'العنوان (عربي)', 'text', 'Titre (arabe)')}
          {renderField('subtitle', 'Content (English)', 'المحتوى (إنجليزي)', 'textarea', 'Contenu (anglais)')}
          {renderField('subtitleAr', 'Content (Arabic)', 'المحتوى (عربي)', 'textarea', 'Contenu (arabe)')}
          {renderImageUpload()}
        </div>
      );

    case 'categories':
      return (
        <div>
          <p className="text-sm text-slate-500">
            {localText(language, { ar: 'سيتم عرض الأقسام من منتجاتك تلقائياً', en: 'Categories from your products will be displayed automatically', fr: 'Les categories de vos produits seront affichees automatiquement' })}
          </p>
        </div>
      );

    case 'categoryShowcase':
      return (
        <div>
          {renderField('title', 'Title (English)', 'العنوان (إنجليزي)', 'text', 'Titre (anglais)')}
          {renderField('titleAr', 'Title (Arabic)', 'العنوان (عربي)', 'text', 'Titre (arabe)')}
          {renderField('productsPerRow', 'Columns (2-4)', 'عدد الأعمدة (2-4)', 'number', 'Colonnes (2-4)')}
          {renderField('backgroundColor', 'Background', 'لون الخلفية', 'color', 'Arrière-plan')}
          {renderField('textColor', 'Text Color', 'لون النص', 'color', 'Couleur du texte')}
          <p className="text-sm text-slate-500 mt-3">
            {localText(language, {
              ar: 'يستعمل صور الفئات الرئيسية لي رفعتيها من /dashboard/storefront/categories',
              en: 'Uses top-level category images uploaded in /dashboard/storefront/categories',
              fr: 'Utilise les images de catégories principales téléchargées depuis /dashboard/storefront/categories',
            })}
          </p>
        </div>
      );

    case 'collection':
      return (
        <div>
          {renderField('title', 'Title (English)', 'العنوان (إنجليزي)', 'text', 'Titre (anglais)')}
          {renderField('titleAr', 'Title (Arabic)', 'العنوان (عربي)', 'text', 'Titre (arabe)')}
          <p className="text-sm text-slate-500 mt-4">
            {localText(language, { ar: 'أضف المجموعات من إعدادات المتجر', en: 'Add collections from store settings', fr: 'Ajoutez des collections depuis les parametres de la boutique' })}
          </p>
        </div>
      );

    default:
      return (
        <div>
          {renderField('title', 'Title (English)', 'العنوان (إنجليزي)', 'text', 'Titre (anglais)')}
          {renderField('titleAr', 'Title (Arabic)', 'العنوان (عربي)', 'text', 'Titre (arabe)')}
        </div>
      );
  }
}
