// Legal pages (Privacy / Terms / Cookies) rendered at /legal/[doc].
// Trilingual (ar/en/fr) — follows the site language toggle. Professional MSA Arabic
// + English + French. This is a sensible standard template tailored to SiteDZ's
// actual data flows — NOT lawyer-vetted advice. Review before relying on it.

import type { Language } from '@/lib/translations';

export type Localized = Record<Language, string>;
export type LocalizedList = Record<Language, string[]>;

export interface LegalSection {
  heading?: Localized;
  paragraphs?: LocalizedList;
  list?: LocalizedList;
}

export interface LegalDoc {
  slug: string;
  title: Localized;
  description: Localized;
  updated: string; // ISO date
  sections: LegalSection[];
}

const LAST_UPDATED = '2026-06-09';

export const LEGAL_DOCS: LegalDoc[] = [
  {
    slug: 'privacy',
    title: {
      ar: 'سياسة الخصوصية',
      en: 'Privacy Policy',
      fr: 'Politique de confidentialité',
    },
    description: {
      ar: 'كيف يجمع SiteDZ بياناتك ويستخدمها ويحميها، وما هي حقوقك المتعلقة ببياناتك الشخصية.',
      en: 'How SiteDZ collects, uses and protects your data, and your rights regarding your personal information.',
      fr: 'Comment SiteDZ collecte, utilise et protège vos données, et vos droits concernant vos informations personnelles.',
    },
    updated: LAST_UPDATED,
    sections: [
      {
        paragraphs: {
          ar: [
            'نحن في SiteDZ (SiteDZ) نحترم خصوصيتك ونلتزم بحماية بياناتك الشخصية. توضّح هذه السياسة أنواع البيانات التي نجمعها، وكيف نستخدمها، ومع من نشاركها، وما هي الخيارات المتاحة لك. باستخدامك للمنصة فإنك توافق على الممارسات الموضّحة هنا.',
          ],
          en: [
            'At SiteDZ we respect your privacy and are committed to protecting your personal data. This policy explains what data we collect, how we use it, who we share it with, and the choices available to you. By using the platform you agree to the practices described here.',
          ],
          fr: [
            'Chez SiteDZ, nous respectons votre vie privée et nous engageons à protéger vos données personnelles. Cette politique explique quelles données nous collectons, comment nous les utilisons, avec qui nous les partageons et les choix qui s\'offrent à vous. En utilisant la plateforme, vous acceptez les pratiques décrites ici.',
          ],
        },
      },
      {
        heading: { ar: 'البيانات التي نجمعها', en: 'Data we collect', fr: 'Données que nous collectons' },
        list: {
          ar: [
            'بيانات الحساب: الاسم، البريد الإلكتروني، رقم الهاتف، وعنوان النشاط.',
            'بيانات المتجر والمنتجات: أسماء المنتجات، الأسعار، الصور، وإعدادات المتجر.',
            'بيانات الطلبات: معلومات الزبائن (الاسم، الهاتف، الولاية، العنوان) اللازمة لتنفيذ الطلبات والتوصيل.',
            'بيانات الدفع: نحتفظ بإثباتات الدفع لأغراض تفعيل الاشتراك، ولا نقوم بتخزين بيانات البطاقات البنكية.',
            'بيانات الاستخدام: معلومات تقنية مثل عنوان IP ونوع المتصفح وملفات تعريف الارتباط (الكوكيز).',
          ],
          en: [
            'Account data: name, email, phone number, and business address.',
            'Store and product data: product names, prices, images, and store settings.',
            'Order data: customer information (name, phone, wilaya, address) needed to fulfil and deliver orders.',
            'Payment data: we keep payment proofs to activate subscriptions; we do not store bank card details.',
            'Usage data: technical information such as IP address, browser type, and cookies.',
          ],
          fr: [
            'Données de compte : nom, e-mail, numéro de téléphone et adresse professionnelle.',
            'Données de boutique et de produits : noms des produits, prix, images et paramètres de la boutique.',
            'Données de commande : informations clients (nom, téléphone, wilaya, adresse) nécessaires au traitement et à la livraison.',
            'Données de paiement : nous conservons les preuves de paiement pour activer les abonnements ; nous ne stockons pas les données de carte bancaire.',
            'Données d\'utilisation : informations techniques telles que l\'adresse IP, le type de navigateur et les cookies.',
          ],
        },
      },
      {
        heading: { ar: 'كيف نستخدم بياناتك', en: 'How we use your data', fr: 'Comment nous utilisons vos données' },
        list: {
          ar: [
            'تشغيل المنصة وتمكينك من إدارة متجرك وطلباتك.',
            'إرسال إشعارات الطلبات والتنبيهات المتعلقة بحسابك.',
            'تحسين خدماتنا وتحليل أداء المنصة.',
            'التواصل معك بخصوص الدعم والتحديثات.',
          ],
          en: [
            'Operate the platform and let you manage your store and orders.',
            'Send order notifications and alerts related to your account.',
            'Improve our services and analyse platform performance.',
            'Contact you regarding support and updates.',
          ],
          fr: [
            'Exploiter la plateforme et vous permettre de gérer votre boutique et vos commandes.',
            'Envoyer des notifications de commande et des alertes liées à votre compte.',
            'Améliorer nos services et analyser les performances de la plateforme.',
            'Vous contacter au sujet du support et des mises à jour.',
          ],
        },
      },
      {
        heading: {
          ar: 'مشاركة البيانات مع أطراف ثالثة',
          en: 'Sharing data with third parties',
          fr: 'Partage des données avec des tiers',
        },
        paragraphs: {
          ar: ['لا نبيع بياناتك. نشارك الحد الأدنى الضروري من البيانات مع مزوّدي خدمات موثوقين فقط لتشغيل المنصة:'],
          en: ['We do not sell your data. We share only the minimum necessary data with trusted service providers to operate the platform:'],
          fr: ['Nous ne vendons pas vos données. Nous ne partageons que le minimum nécessaire avec des prestataires de confiance pour exploiter la plateforme :'],
        },
        list: {
          ar: [
            'شركات التوصيل (مثل Yalidine وZR Express وMaystro) لتنفيذ شحن الطلبات.',
            'مزوّدو الاستضافة والبنية التحتية (Cloudflare وConvex) لتخزين البيانات وتشغيل الخدمة.',
            'أدوات التحليلات والتسويق (مثل Google Analytics وMeta Pixel) عند تفعيلها.',
          ],
          en: [
            'Delivery companies (such as Yalidine, ZR Express, Maystro) to ship orders.',
            'Hosting and infrastructure providers (Cloudflare, Convex) to store data and run the service.',
            'Analytics and marketing tools (such as Google Analytics and Meta Pixel) when enabled.',
          ],
          fr: [
            'Sociétés de livraison (telles que Yalidine, ZR Express, Maystro) pour expédier les commandes.',
            'Fournisseurs d\'hébergement et d\'infrastructure (Cloudflare, Convex) pour stocker les données et faire fonctionner le service.',
            'Outils d\'analyse et de marketing (tels que Google Analytics et Meta Pixel) lorsqu\'ils sont activés.',
          ],
        },
      },
      {
        heading: { ar: 'أمان البيانات', en: 'Data security', fr: 'Sécurité des données' },
        paragraphs: {
          ar: ['نتّخذ إجراءات تقنية وتنظيمية معقولة لحماية بياناتك من الوصول غير المصرّح به أو الفقدان. ومع ذلك، لا يمكن ضمان أمان أي نظام عبر الإنترنت بنسبة 100%.'],
          en: ['We take reasonable technical and organisational measures to protect your data from unauthorised access or loss. However, no online system can be guaranteed 100% secure.'],
          fr: ['Nous prenons des mesures techniques et organisationnelles raisonnables pour protéger vos données contre tout accès non autorisé ou toute perte. Cependant, aucun système en ligne ne peut être garanti sûr à 100 %.'],
        },
      },
      {
        heading: {
          ar: 'الاحتفاظ بالبيانات وحقوقك',
          en: 'Data retention and your rights',
          fr: 'Conservation des données et vos droits',
        },
        paragraphs: {
          ar: ['نحتفظ ببياناتك طالما كان حسابك نشطاً أو حسب ما يقتضيه القانون. يحق لك الوصول إلى بياناتك أو تصحيحها أو طلب حذفها عبر التواصل معنا.'],
          en: ['We retain your data while your account is active or as required by law. You have the right to access, correct or request deletion of your data by contacting us.'],
          fr: ['Nous conservons vos données tant que votre compte est actif ou selon les exigences légales. Vous avez le droit d\'accéder à vos données, de les corriger ou d\'en demander la suppression en nous contactant.'],
        },
      },
      {
        heading: { ar: 'التواصل معنا', en: 'Contact us', fr: 'Nous contacter' },
        paragraphs: {
          ar: ['لأي استفسار يتعلق بالخصوصية أو بياناتك، يمكنك التواصل معنا عبر صفحات SiteDZ الرسمية أو البريد الإلكتروني للدعم.'],
          en: ['For any question about privacy or your data, you can reach us through SiteDZ\'s official pages or the support email.'],
          fr: ['Pour toute question concernant la confidentialité ou vos données, vous pouvez nous contacter via les pages officielles de SiteDZ ou l\'e-mail de support.'],
        },
      },
    ],
  },
  {
    slug: 'terms',
    title: {
      ar: 'شروط الخدمة',
      en: 'Terms of Service',
      fr: 'Conditions d\'utilisation',
    },
    description: {
      ar: 'الشروط والأحكام التي تحكم استخدامك لمنصة SiteDZ لإنشاء وإدارة المتاجر الإلكترونية.',
      en: 'The terms and conditions that govern your use of the SiteDZ platform for creating and managing online stores.',
      fr: 'Les conditions générales régissant votre utilisation de la plateforme SiteDZ pour créer et gérer des boutiques en ligne.',
    },
    updated: LAST_UPDATED,
    sections: [
      {
        paragraphs: {
          ar: ['تحكم هذه الشروط استخدامك لمنصة SiteDZ (SiteDZ). بإنشائك لحساب أو استخدامك للخدمة، فإنك توافق على هذه الشروط بالكامل. إذا لم توافق عليها، يُرجى عدم استخدام المنصة.'],
          en: ['These terms govern your use of the SiteDZ platform. By creating an account or using the service, you agree to these terms in full. If you do not agree, please do not use the platform.'],
          fr: ['Ces conditions régissent votre utilisation de la plateforme SiteDZ. En créant un compte ou en utilisant le service, vous acceptez l\'intégralité de ces conditions. Si vous ne les acceptez pas, veuillez ne pas utiliser la plateforme.'],
        },
      },
      {
        heading: { ar: 'وصف الخدمة', en: 'Service description', fr: 'Description du service' },
        paragraphs: {
          ar: ['يوفّر SiteDZ أدوات لإنشاء متجر إلكتروني وإدارة المنتجات والطلبات وربط شركات التوصيل وأدوات تسويق ومساعد ذكاء اصطناعي، موجّهة للبائعين في الجزائر.'],
          en: ['SiteDZ provides tools to create an online store and manage products, orders, delivery integrations, marketing tools, and an AI assistant, aimed at sellers in Algeria.'],
          fr: ['SiteDZ fournit des outils pour créer une boutique en ligne et gérer les produits, les commandes, les intégrations de livraison, les outils marketing et un assistant IA, destinés aux vendeurs en Algérie.'],
        },
      },
      {
        heading: { ar: 'الحساب والتسجيل', en: 'Account and registration', fr: 'Compte et inscription' },
        paragraphs: {
          ar: ['أنت مسؤول عن دقة المعلومات التي تقدّمها وعن الحفاظ على سرية بيانات الدخول الخاصة بك. أنت مسؤول عن كل النشاطات التي تتم عبر حسابك.'],
          en: ['You are responsible for the accuracy of the information you provide and for keeping your login credentials confidential. You are responsible for all activity that occurs under your account.'],
          fr: ['Vous êtes responsable de l\'exactitude des informations que vous fournissez et de la confidentialité de vos identifiants. Vous êtes responsable de toute activité effectuée via votre compte.'],
        },
      },
      {
        heading: { ar: 'التزامات البائع', en: 'Seller obligations', fr: 'Obligations du vendeur' },
        list: {
          ar: [
            'بيع منتجات وخدمات قانونية فقط، والامتناع عن أي منتجات محظورة أو مخالفة للقانون.',
            'تقديم معلومات صحيحة عن المنتجات والأسعار وشروط التوصيل لزبائنك.',
            'احترام حقوق الملكية الفكرية وعدم استخدام محتوى لا تملك حقوقه.',
            'تحمّل المسؤولية الكاملة عن تنفيذ الطلبات والتعامل مع زبائنك.',
          ],
          en: [
            'Sell only legal products and services, and refrain from any prohibited or unlawful goods.',
            'Provide accurate information about products, prices and delivery terms to your customers.',
            'Respect intellectual property rights and not use content you do not own.',
            'Take full responsibility for fulfilling orders and dealing with your customers.',
          ],
          fr: [
            'Vendre uniquement des produits et services légaux, et s\'abstenir de tout bien interdit ou illégal.',
            'Fournir des informations exactes sur les produits, les prix et les conditions de livraison à vos clients.',
            'Respecter les droits de propriété intellectuelle et ne pas utiliser de contenu dont vous n\'êtes pas titulaire.',
            'Assumer l\'entière responsabilité du traitement des commandes et des relations avec vos clients.',
          ],
        },
      },
      {
        heading: {
          ar: 'الأسعار والاشتراك والدفع',
          en: 'Pricing, subscription and payment',
          fr: 'Tarifs, abonnement et paiement',
        },
        paragraphs: {
          ar: ['تخضع بعض الميزات لاشتراك مدفوع وفق الأسعار المعلنة على المنصة. قد تتغيّر الأسعار مع إشعار مسبق. الرسوم المدفوعة غير قابلة للاسترجاع إلا إذا نصّ القانون على خلاف ذلك.'],
          en: ['Some features require a paid subscription at the prices published on the platform. Prices may change with prior notice. Fees paid are non-refundable unless the law provides otherwise.'],
          fr: ['Certaines fonctionnalités nécessitent un abonnement payant aux tarifs publiés sur la plateforme. Les prix peuvent changer avec un préavis. Les frais payés ne sont pas remboursables, sauf disposition légale contraire.'],
        },
      },
      {
        heading: { ar: 'الملكية الفكرية', en: 'Intellectual property', fr: 'Propriété intellectuelle' },
        paragraphs: {
          ar: ['تبقى علامة SiteDZ وبرمجياتها وتصاميمها ملكاً لنا. يبقى المحتوى الذي ترفعه (منتجاتك وصورك) ملكاً لك، وتمنحنا ترخيصاً محدوداً لاستخدامه لغرض تشغيل متجرك.'],
          en: ['The SiteDZ brand, software and designs remain our property. Content you upload (your products and images) remains yours, and you grant us a limited licence to use it for the purpose of operating your store.'],
          fr: ['La marque SiteDZ, ses logiciels et ses designs restent notre propriété. Le contenu que vous téléversez (vos produits et images) reste le vôtre, et vous nous accordez une licence limitée pour l\'utiliser afin de faire fonctionner votre boutique.'],
        },
      },
      {
        heading: {
          ar: 'إخلاء المسؤولية وحدودها',
          en: 'Disclaimer and limitation of liability',
          fr: 'Avertissement et limitation de responsabilité',
        },
        paragraphs: {
          ar: ['تُقدَّم الخدمة "كما هي" دون ضمانات. لا نتحمّل المسؤولية عن الأضرار غير المباشرة الناتجة عن استخدام المنصة، بما في ذلك خسارة الأرباح أو البيانات، ضمن الحدود التي يسمح بها القانون.'],
          en: ['The service is provided "as is" without warranties. We are not liable for indirect damages arising from use of the platform, including loss of profits or data, to the extent permitted by law.'],
          fr: ['Le service est fourni « tel quel », sans garantie. Nous ne sommes pas responsables des dommages indirects résultant de l\'utilisation de la plateforme, y compris la perte de bénéfices ou de données, dans les limites permises par la loi.'],
        },
      },
      {
        heading: { ar: 'إنهاء الخدمة', en: 'Termination', fr: 'Résiliation' },
        paragraphs: {
          ar: ['يمكنك إنهاء حسابك في أي وقت. ونحتفظ بالحق في تعليق أو إنهاء الحسابات التي تخالف هذه الشروط.'],
          en: ['You may terminate your account at any time. We reserve the right to suspend or terminate accounts that violate these terms.'],
          fr: ['Vous pouvez résilier votre compte à tout moment. Nous nous réservons le droit de suspendre ou de résilier les comptes qui enfreignent ces conditions.'],
        },
      },
      {
        heading: {
          ar: 'القانون المطبّق والتعديلات',
          en: 'Governing law and amendments',
          fr: 'Droit applicable et modifications',
        },
        paragraphs: {
          ar: ['تخضع هذه الشروط للقوانين المعمول بها في الجمهورية الجزائرية. قد نقوم بتحديث هذه الشروط من وقت لآخر، ويسري التحديث فور نشره على هذه الصفحة.'],
          en: ['These terms are governed by the laws in force in the People\'s Democratic Republic of Algeria. We may update these terms from time to time, and updates take effect once published on this page.'],
          fr: ['Ces conditions sont régies par les lois en vigueur en République algérienne démocratique et populaire. Nous pouvons mettre à jour ces conditions de temps à autre, et les mises à jour prennent effet dès leur publication sur cette page.'],
        },
      },
    ],
  },
  {
    slug: 'cookies',
    title: {
      ar: 'سياسة ملفات تعريف الارتباط (الكوكيز)',
      en: 'Cookie Policy',
      fr: 'Politique des cookies',
    },
    description: {
      ar: 'كيف يستخدم SiteDZ ملفات تعريف الارتباط والتقنيات المشابهة، وكيف يمكنك التحكم بها.',
      en: 'How SiteDZ uses cookies and similar technologies, and how you can control them.',
      fr: 'Comment SiteDZ utilise les cookies et technologies similaires, et comment vous pouvez les contrôler.',
    },
    updated: LAST_UPDATED,
    sections: [
      {
        paragraphs: {
          ar: ['تستخدم منصة SiteDZ ملفات تعريف الارتباط (الكوكيز) والتقنيات المشابهة لتشغيل الخدمة وتحسين تجربتك. توضّح هذه السياسة أنواعها وكيفية التحكم بها.'],
          en: ['The SiteDZ platform uses cookies and similar technologies to operate the service and improve your experience. This policy explains the types we use and how to control them.'],
          fr: ['La plateforme SiteDZ utilise des cookies et technologies similaires pour faire fonctionner le service et améliorer votre expérience. Cette politique explique les types utilisés et comment les contrôler.'],
        },
      },
      {
        heading: {
          ar: 'ما هي ملفات تعريف الارتباط؟',
          en: 'What are cookies?',
          fr: 'Que sont les cookies ?',
        },
        paragraphs: {
          ar: ['هي ملفات صغيرة تُحفظ على جهازك عند زيارة الموقع، وتساعد على تذكّر تفضيلاتك وتسجيل دخولك وتحليل الاستخدام.'],
          en: ['Cookies are small files saved on your device when you visit the site. They help remember your preferences, keep you signed in, and analyse usage.'],
          fr: ['Les cookies sont de petits fichiers enregistrés sur votre appareil lorsque vous visitez le site. Ils aident à mémoriser vos préférences, à vous garder connecté et à analyser l\'utilisation.'],
        },
      },
      {
        heading: {
          ar: 'أنواع الكوكيز التي نستخدمها',
          en: 'Types of cookies we use',
          fr: 'Types de cookies que nous utilisons',
        },
        list: {
          ar: [
            'كوكيز أساسية: ضرورية لتسجيل الدخول، وحفظ جلسة العمل، وسلّة الشراء، وتفضيل اللغة. لا يمكن تعطيلها.',
            'كوكيز تحليلية: مثل Google Analytics لفهم كيفية استخدام المنصة وتحسينها.',
            'كوكيز تسويقية: مثل Meta Pixel لقياس فعالية الحملات الإعلانية، عند تفعيلها من طرف البائع.',
          ],
          en: [
            'Essential cookies: required for sign-in, session, shopping cart, and language preference. These cannot be disabled.',
            'Analytics cookies: such as Google Analytics to understand how the platform is used and improve it.',
            'Marketing cookies: such as Meta Pixel to measure ad campaign performance, when enabled by the seller.',
          ],
          fr: [
            'Cookies essentiels : nécessaires à la connexion, à la session, au panier et à la préférence de langue. Ils ne peuvent pas être désactivés.',
            'Cookies analytiques : tels que Google Analytics pour comprendre l\'utilisation de la plateforme et l\'améliorer.',
            'Cookies marketing : tels que Meta Pixel pour mesurer la performance des campagnes publicitaires, lorsqu\'ils sont activés par le vendeur.',
          ],
        },
      },
      {
        heading: {
          ar: 'كوكيز الطرف الثالث',
          en: 'Third-party cookies',
          fr: 'Cookies tiers',
        },
        paragraphs: {
          ar: ['قد تضع بعض الخدمات الخارجية التي ندمجها (مثل Google وMeta) ملفات تعريف ارتباط خاصة بها وفق سياساتها الخاصة.'],
          en: ['Some external services we integrate (such as Google and Meta) may set their own cookies according to their own policies.'],
          fr: ['Certains services externes que nous intégrons (tels que Google et Meta) peuvent déposer leurs propres cookies selon leurs propres politiques.'],
        },
      },
      {
        heading: {
          ar: 'التحكم في الكوكيز',
          en: 'Controlling cookies',
          fr: 'Contrôle des cookies',
        },
        paragraphs: {
          ar: ['يمكنك ضبط أو حذف ملفات تعريف الارتباط من إعدادات متصفحك. لاحظ أن تعطيل بعض الكوكيز الأساسية قد يؤثّر على عمل المنصة بشكل صحيح.'],
          en: ['You can adjust or delete cookies from your browser settings. Note that disabling some essential cookies may affect how the platform works.'],
          fr: ['Vous pouvez ajuster ou supprimer les cookies depuis les paramètres de votre navigateur. Notez que la désactivation de certains cookies essentiels peut affecter le bon fonctionnement de la plateforme.'],
        },
      },
      {
        heading: {
          ar: 'تحديثات هذه السياسة',
          en: 'Updates to this policy',
          fr: 'Mises à jour de cette politique',
        },
        paragraphs: {
          ar: ['قد نحدّث هذه السياسة من وقت لآخر، ويسري أي تغيير فور نشره على هذه الصفحة.'],
          en: ['We may update this policy from time to time, and any change takes effect once published on this page.'],
          fr: ['Nous pouvons mettre à jour cette politique de temps à autre, et toute modification prend effet dès sa publication sur cette page.'],
        },
      },
    ],
  },
];

export function getLegalDoc(slug: string): LegalDoc | undefined {
  return LEGAL_DOCS.find((d) => d.slug === slug);
}
