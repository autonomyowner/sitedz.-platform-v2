// Category presets for quick onboarding — sellers pick one and we bulk-create
// the parent/child structure in one mutation call.

export interface CategoryPresetChild {
  name: string;
  nameAr: string;
}

export interface CategoryPresetParent {
  name: string;
  nameAr: string;
  children?: CategoryPresetChild[];
}

export interface CategoryPreset {
  id: string;
  label: { ar: string; en: string; fr: string };
  description: { ar: string; en: string; fr: string };
  icon: string; // emoji or short text — kept simple to avoid SVG bloat
  parents: CategoryPresetParent[];
}

export const CATEGORY_PRESETS: CategoryPreset[] = [
  {
    id: 'clothing-detailed',
    label: { ar: 'ملابس وأزياء (مفصل)', en: 'Clothing & Fashion (Detailed)', fr: 'Mode & Vêtements (Détaillé)' },
    description: {
      ar: 'رجال، نساء، أطفال — مع فئات فرعية لكل واحد (قمصان، فساتين، أحذية...)',
      en: 'Men, Women, Kids — each with subcategories (shirts, dresses, shoes...)',
      fr: 'Hommes, Femmes, Enfants — chacun avec sous-catégories',
    },
    icon: '👔',
    parents: [
      {
        name: 'Men',
        nameAr: 'رجال',
        children: [
          { name: 'Shirts', nameAr: 'قمصان' },
          { name: 'T-Shirts', nameAr: 'تيشيرتات' },
          { name: 'Pants', nameAr: 'سراويل' },
          { name: 'Jackets', nameAr: 'جاكيتات' },
          { name: 'Shoes', nameAr: 'أحذية' },
          { name: 'Accessories', nameAr: 'إكسسوارات' },
        ],
      },
      {
        name: 'Women',
        nameAr: 'نساء',
        children: [
          { name: 'Dresses', nameAr: 'فساتين' },
          { name: 'Tops', nameAr: 'بلوزات' },
          { name: 'Pants', nameAr: 'سراويل' },
          { name: 'Shoes', nameAr: 'أحذية' },
          { name: 'Bags', nameAr: 'حقائب' },
          { name: 'Accessories', nameAr: 'إكسسوارات' },
        ],
      },
      {
        name: 'Kids',
        nameAr: 'أطفال',
        children: [
          { name: 'Boys', nameAr: 'أولاد' },
          { name: 'Girls', nameAr: 'بنات' },
          { name: 'Babies', nameAr: 'رضع' },
        ],
      },
    ],
  },
  {
    id: 'clothing-simple',
    label: { ar: 'ملابس بسيط', en: 'Clothing (Simple)', fr: 'Vêtements (Simple)' },
    description: {
      ar: 'فقط رجال، نساء، أطفال — بدون فئات فرعية',
      en: 'Just Men, Women, Kids — no subcategories',
      fr: 'Juste Hommes, Femmes, Enfants — sans sous-catégories',
    },
    icon: '👕',
    parents: [
      { name: 'Men', nameAr: 'رجال' },
      { name: 'Women', nameAr: 'نساء' },
      { name: 'Kids', nameAr: 'أطفال' },
    ],
  },
  {
    id: 'cosmetics',
    label: { ar: 'تجميل ومستحضرات', en: 'Beauty & Cosmetics', fr: 'Beauté & Cosmétiques' },
    description: {
      ar: 'العناية بالبشرة، مكياج، عطور، شعر',
      en: 'Skincare, makeup, perfumes, hair',
      fr: 'Soins, maquillage, parfums, cheveux',
    },
    icon: '💄',
    parents: [
      {
        name: 'Skincare',
        nameAr: 'العناية بالبشرة',
        children: [
          { name: 'Cleansers', nameAr: 'منظفات' },
          { name: 'Moisturizers', nameAr: 'مرطبات' },
          { name: 'Serums', nameAr: 'سيروم' },
        ],
      },
      {
        name: 'Makeup',
        nameAr: 'مكياج',
        children: [
          { name: 'Face', nameAr: 'وجه' },
          { name: 'Eyes', nameAr: 'عيون' },
          { name: 'Lips', nameAr: 'شفاه' },
        ],
      },
      { name: 'Perfumes', nameAr: 'عطور' },
      { name: 'Hair Care', nameAr: 'العناية بالشعر' },
    ],
  },
  {
    id: 'electronics',
    label: { ar: 'إلكترونيات', en: 'Electronics', fr: 'Électronique' },
    description: {
      ar: 'هواتف، حواسيب، صوتيات، إكسسوارات',
      en: 'Phones, computers, audio, accessories',
      fr: 'Téléphones, ordinateurs, audio, accessoires',
    },
    icon: '📱',
    parents: [
      {
        name: 'Phones',
        nameAr: 'هواتف',
        children: [
          { name: 'Smartphones', nameAr: 'هواتف ذكية' },
          { name: 'Cases', nameAr: 'أغلفة' },
          { name: 'Chargers', nameAr: 'شواحن' },
        ],
      },
      { name: 'Computers', nameAr: 'حواسيب' },
      { name: 'Audio', nameAr: 'صوتيات' },
      { name: 'Accessories', nameAr: 'إكسسوارات' },
    ],
  },
  {
    id: 'home',
    label: { ar: 'بيت ومطبخ', en: 'Home & Kitchen', fr: 'Maison & Cuisine' },
    description: {
      ar: 'مطبخ، ديكور، أثاث، أجهزة منزلية',
      en: 'Kitchen, decor, furniture, appliances',
      fr: 'Cuisine, déco, meubles, électroménager',
    },
    icon: '🏠',
    parents: [
      { name: 'Kitchen', nameAr: 'مطبخ' },
      { name: 'Decor', nameAr: 'ديكور' },
      { name: 'Furniture', nameAr: 'أثاث' },
      { name: 'Appliances', nameAr: 'أجهزة منزلية' },
    ],
  },
];
