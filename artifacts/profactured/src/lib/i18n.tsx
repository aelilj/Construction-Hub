import React, { createContext, useContext, useState, useEffect } from "react";

type Lang = "en" | "ar";

const translations = {
  en: {
    nav_dashboard: "Dashboard",
    nav_quotes: "Quotes",
    nav_packages: "Packages",
    nav_systems: "Systems",
    nav_items: "Items",
    nav_settings: "Settings",
    app_name: "ProFactured",
    app_tagline: "Saudi Construction Quotation Platform",
    auth_sign_in: "Sign In",
    auth_sign_up: "Get Started",
    auth_sign_out: "Sign Out",
    auth_hero_title_1: "Saudi Arabia's Leading",
    auth_hero_title_2: "Construction Quotation",
    auth_hero_title_3: "Platform",
    auth_hero_sub: "Professional waterproofing & construction quotes in minutes.",
    onboarding_step: "Step",
    onboarding_of: "of",
    onboarding_step1_title: "Who are you registering as?",
    onboarding_step1_sub: "This helps us configure the right tools for you.",
    onboarding_company: "Company",
    onboarding_company_desc: "Waterproofing or construction firm",
    onboarding_individual: "Individual",
    onboarding_individual_desc: "Freelancer or personal use",
    onboarding_step2_title: "Why are you registering?",
    onboarding_step2_sub: "Select the option that best describes your goal.",
    onboarding_purpose_quotes: "Creating quotations for clients",
    onboarding_purpose_projects: "Managing construction projects",
    onboarding_purpose_personal: "Personal use / learning",
    onboarding_purpose_other: "Other",
    onboarding_step3_title: "Your workspace is ready!",
    onboarding_step3_sub_company: "We've enabled the full suite for your company.",
    onboarding_step3_sub_individual: "We've set up a streamlined workspace for you.",
    onboarding_feature_full_quote: "Full quotation system",
    onboarding_feature_internal_costing: "Internal costing mode",
    onboarding_feature_company_settings: "Company settings & branding",
    onboarding_feature_multi_client: "Multi-client tracking",
    onboarding_feature_basic_quote: "Basic quote generation",
    onboarding_feature_simple_ui: "Simplified interface",
    onboarding_feature_personal_use: "Personal project tracking",
    onboarding_go_to_dashboard: "Go to Dashboard",
    btn_next: "Next",
    btn_back: "Back",
    btn_save: "Save",
    btn_cancel: "Cancel",
    btn_delete: "Delete",
    btn_edit: "Edit",
    btn_new: "New",
    btn_search: "Search",
    btn_filter: "Filter",
    btn_print: "Export PDF",
    loading: "Loading...",
    dashboard_welcome: "Welcome back",
    dashboard_pipeline: "Pipeline Revenue",
    dashboard_accepted: "Accepted Revenue",
    dashboard_conversion: "Conversion Rate",
    dashboard_active_quotes: "Active Quotes",
    dashboard_recent_quotes: "Recent Quotes",
    status_draft: "Draft",
    status_sent: "Sent",
    status_accepted: "Accepted",
    status_rejected: "Rejected",
    landing_hero_title: "Construction Quotations,",
    landing_hero_accent: "Saudi Market Ready.",
    landing_hero_sub: "Built for contractors, waterproofing specialists, and construction firms operating in Saudi Arabia.",
    landing_cta_start: "Start Free",
    landing_cta_signin: "Sign In",
    landing_f1_title: "SAR Pricing",
    landing_f1_desc: "All quotes in Saudi Riyals (﷼). Aligned with Jeddah, Riyadh & Makkah market rates.",
    landing_f2_title: "Instant PDFs",
    landing_f2_desc: "Professional client-facing PDFs with your logo, terms, and payment schedule.",
    landing_f3_title: "Phase-Based Scope",
    landing_f3_desc: "Structure quotes by Surface Preparation, Waterproofing System, and Finishing Works.",
    landing_f4_title: "Internal Costing",
    landing_f4_desc: "See real profit margins, difficulty factors, and cost breakdowns — separate from client view.",
  },
  ar: {
    nav_dashboard: "لوحة التحكم",
    nav_quotes: "عروض الأسعار",
    nav_packages: "الباقات",
    nav_systems: "الأنظمة",
    nav_items: "البنود",
    nav_settings: "الإعدادات",
    app_name: "بروفاكتشرد",
    app_tagline: "منصة عروض أسعار البناء السعودية",
    auth_sign_in: "تسجيل الدخول",
    auth_sign_up: "ابدأ الآن",
    auth_sign_out: "تسجيل الخروج",
    auth_hero_title_1: "منصة عروض الأسعار",
    auth_hero_title_2: "الرائدة في",
    auth_hero_title_3: "المملكة العربية السعودية",
    auth_hero_sub: "عروض أسعار احترافية للمقاولات والعزل المائي في دقائق.",
    onboarding_step: "الخطوة",
    onboarding_of: "من",
    onboarding_step1_title: "من أنت؟",
    onboarding_step1_sub: "سيساعدنا هذا في ضبط الأدوات المناسبة لك.",
    onboarding_company: "شركة",
    onboarding_company_desc: "شركة عزل أو مقاولات",
    onboarding_individual: "فرد",
    onboarding_individual_desc: "مستقل أو استخدام شخصي",
    onboarding_step2_title: "لماذا تسجل؟",
    onboarding_step2_sub: "اختر الخيار الذي يصف هدفك.",
    onboarding_purpose_quotes: "إعداد عروض أسعار للعملاء",
    onboarding_purpose_projects: "إدارة مشاريع البناء",
    onboarding_purpose_personal: "استخدام شخصي / تعلم",
    onboarding_purpose_other: "أخرى",
    onboarding_step3_title: "مساحة عملك جاهزة!",
    onboarding_step3_sub_company: "قمنا بتفعيل الحزمة الكاملة لشركتك.",
    onboarding_step3_sub_individual: "قمنا بإعداد مساحة عمل مبسطة لك.",
    onboarding_feature_full_quote: "نظام عروض أسعار كامل",
    onboarding_feature_internal_costing: "وضع التكلفة الداخلية",
    onboarding_feature_company_settings: "إعدادات الشركة والعلامة التجارية",
    onboarding_feature_multi_client: "تتبع متعدد العملاء",
    onboarding_feature_basic_quote: "إنشاء عروض أسعار أساسية",
    onboarding_feature_simple_ui: "واجهة مبسطة",
    onboarding_feature_personal_use: "تتبع المشاريع الشخصية",
    onboarding_go_to_dashboard: "الذهاب للوحة التحكم",
    btn_next: "التالي",
    btn_back: "رجوع",
    btn_save: "حفظ",
    btn_cancel: "إلغاء",
    btn_delete: "حذف",
    btn_edit: "تعديل",
    btn_new: "جديد",
    btn_search: "بحث",
    btn_filter: "فلتر",
    btn_print: "تصدير PDF",
    loading: "جاري التحميل...",
    dashboard_welcome: "مرحباً بعودتك",
    dashboard_pipeline: "إيرادات قيد المعالجة",
    dashboard_accepted: "الإيرادات المؤكدة",
    dashboard_conversion: "معدل التحويل",
    dashboard_active_quotes: "عروض نشطة",
    dashboard_recent_quotes: "عروض الأسعار الأخيرة",
    status_draft: "مسودة",
    status_sent: "مُرسل",
    status_accepted: "مقبول",
    status_rejected: "مرفوض",
    landing_hero_title: "عروض أسعار البناء،",
    landing_hero_accent: "جاهزة للسوق السعودي.",
    landing_hero_sub: "مصممة للمقاولين وشركات العزل وشركات البناء العاملة في المملكة العربية السعودية.",
    landing_cta_start: "ابدأ مجاناً",
    landing_cta_signin: "تسجيل الدخول",
    landing_f1_title: "أسعار بالريال السعودي",
    landing_f1_desc: "جميع العروض بالريال السعودي (﷼). متوافقة مع أسعار جدة والرياض ومكة المكرمة.",
    landing_f2_title: "ملفات PDF فورية",
    landing_f2_desc: "ملفات PDF احترافية مع شعارك وشروطك وجدول الدفع.",
    landing_f3_title: "نطاق عمل بالمراحل",
    landing_f3_desc: "هيكل عروضك حسب التحضير والعزل وأعمال التشطيب.",
    landing_f4_title: "التكلفة الداخلية",
    landing_f4_desc: "اطلع على هوامش الربح ومعاملات الصعوبة والتكاليف — منفصلة عن عرض العميل.",
  },
} as const;

export type TranslationKey = keyof typeof translations.en;

interface I18nContextType {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TranslationKey) => string;
  dir: "ltr" | "rtl";
}

const I18nContext = createContext<I18nContextType>({
  lang: "en",
  setLang: () => {},
  t: (key) => key as string,
  dir: "ltr",
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem("pf_lang") as Lang;
    return saved === "ar" ? "ar" : "en";
  });

  const setLang = (newLang: Lang) => {
    setLangState(newLang);
    localStorage.setItem("pf_lang", newLang);
  };

  const dir: "ltr" | "rtl" = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
  }, [lang, dir]);

  const t = (key: TranslationKey): string => {
    const langTranslations = translations[lang] as Record<string, string>;
    const enTranslations = translations.en as Record<string, string>;
    return langTranslations[key] ?? enTranslations[key] ?? (key as string);
  };

  return (
    <I18nContext.Provider value={{ lang, setLang, t, dir }}>
      {children}
    </I18nContext.Provider>
  );
}

export const useI18n = () => useContext(I18nContext);
