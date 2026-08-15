// City landing pages for local SEO. Each entry powers a server-rendered page at
// /villes/[slug] targeting searches like "متجر إلكتروني في وهران" /
// "créer une boutique en ligne à Oran". Content is professional MSA Arabic +
// French (landing copy convention — Darija is reserved for tool/social pages).

export interface SeoCity {
  slug: string;      // latin slug used in the URL (/villes/oran)
  nameAr: string;    // Arabic city name
  nameFr: string;    // French city name
  nameEn: string;    // English city name
}

export const SEO_CITIES: SeoCity[] = [
  { slug: 'alger', nameAr: 'الجزائر العاصمة', nameFr: 'Alger', nameEn: 'Algiers' },
  { slug: 'oran', nameAr: 'وهران', nameFr: 'Oran', nameEn: 'Oran' },
  { slug: 'constantine', nameAr: 'قسنطينة', nameFr: 'Constantine', nameEn: 'Constantine' },
  { slug: 'annaba', nameAr: 'عنابة', nameFr: 'Annaba', nameEn: 'Annaba' },
  { slug: 'blida', nameAr: 'البليدة', nameFr: 'Blida', nameEn: 'Blida' },
  { slug: 'setif', nameAr: 'سطيف', nameFr: 'Sétif', nameEn: 'Setif' },
  { slug: 'batna', nameAr: 'باتنة', nameFr: 'Batna', nameEn: 'Batna' },
  { slug: 'tlemcen', nameAr: 'تلمسان', nameFr: 'Tlemcen', nameEn: 'Tlemcen' },
  { slug: 'bejaia', nameAr: 'بجاية', nameFr: 'Béjaïa', nameEn: 'Bejaia' },
  { slug: 'tizi-ouzou', nameAr: 'تيزي وزو', nameFr: 'Tizi Ouzou', nameEn: 'Tizi Ouzou' },
  { slug: 'djelfa', nameAr: 'الجلفة', nameFr: 'Djelfa', nameEn: 'Djelfa' },
  { slug: 'ouargla', nameAr: 'ورقلة', nameFr: 'Ouargla', nameEn: 'Ouargla' },
  { slug: 'mostaganem', nameAr: 'مستغانم', nameFr: 'Mostaganem', nameEn: 'Mostaganem' },
  { slug: 'biskra', nameAr: 'بسكرة', nameFr: 'Biskra', nameEn: 'Biskra' },
];

export function getCity(slug: string): SeoCity | undefined {
  return SEO_CITIES.find((c) => c.slug === slug);
}
