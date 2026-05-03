import { Link } from "wouter";
import { useI18n } from "@/lib/i18n";
import { Building2, FileText, Layers, BarChart3 } from "lucide-react";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function Landing() {
  const { t, lang, setLang, dir } = useI18n();

  const features = [
    { icon: BarChart3, titleKey: "landing_f1_title" as const, descKey: "landing_f1_desc" as const },
    { icon: FileText, titleKey: "landing_f2_title" as const, descKey: "landing_f2_desc" as const },
    { icon: Layers, titleKey: "landing_f3_title" as const, descKey: "landing_f3_desc" as const },
    { icon: Building2, titleKey: "landing_f4_title" as const, descKey: "landing_f4_desc" as const },
  ];

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col" dir={dir}>
      {/* Nav */}
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src={`${basePath}/logo.svg`} alt="P" className="w-8 h-8" />
          <span className="font-bold text-lg text-white">ProFactured</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setLang(lang === "en" ? "ar" : "en")}
            className="text-gray-400 hover:text-white text-sm font-medium px-3 py-1.5 rounded-md border border-gray-700 hover:border-gray-500 transition-colors"
          >
            {lang === "en" ? "عربي" : "EN"}
          </button>
          <Link href="/sign-in">
            <button className="text-gray-300 hover:text-white text-sm font-medium px-4 py-1.5 transition-colors">
              {t("auth_sign_in")}
            </button>
          </Link>
          <Link href="/sign-up">
            <button className="bg-orange-600 hover:bg-orange-500 text-white text-sm font-semibold px-5 py-2 rounded-lg transition-colors">
              {t("landing_cta_start")}
            </button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="max-w-5xl mx-auto px-6 pt-24 pb-20 text-center">
          <div className="inline-flex items-center gap-2 bg-orange-950 border border-orange-800 rounded-full px-4 py-1.5 text-orange-400 text-sm font-medium mb-8">
            🇸🇦 &nbsp;{lang === "en" ? "Made for Saudi Arabia" : "مصنوع للمملكة العربية السعودية"}
          </div>
          <h1 className="text-5xl sm:text-6xl font-black tracking-tight leading-tight mb-6">
            {t("landing_hero_title")}<br />
            <span className="text-orange-500">{t("landing_hero_accent")}</span>
          </h1>
          <p className="text-gray-400 text-xl max-w-2xl mx-auto mb-10">
            {t("landing_hero_sub")}
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Link href="/sign-up">
              <button className="bg-orange-600 hover:bg-orange-500 text-white font-bold px-8 py-3.5 rounded-xl text-lg transition-colors shadow-lg shadow-orange-900/40">
                {t("landing_cta_start")} →
              </button>
            </Link>
            <Link href="/sign-in">
              <button className="border border-gray-700 hover:border-gray-500 text-gray-300 hover:text-white font-medium px-8 py-3.5 rounded-xl text-lg transition-colors">
                {t("landing_cta_signin")}
              </button>
            </Link>
          </div>
        </section>

        {/* Features */}
        <section className="max-w-5xl mx-auto px-6 pb-24">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map(({ icon: Icon, titleKey, descKey }) => (
              <div
                key={titleKey}
                className="bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-orange-800 transition-colors"
              >
                <div className="w-10 h-10 bg-orange-950 rounded-xl flex items-center justify-center mb-4">
                  <Icon className="h-5 w-5 text-orange-500" />
                </div>
                <h3 className="font-bold text-white mb-2">{t(titleKey)}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{t(descKey)}</p>
              </div>
            ))}
          </div>
        </section>

        {/* SAR badge */}
        <section className="border-t border-gray-800 py-12 text-center">
          <p className="text-gray-500 text-4xl font-black mb-2">﷼</p>
          <p className="text-gray-400 text-sm">
            {lang === "en"
              ? "All pricing in Saudi Riyals (SAR) — aligned with local contractor rates"
              : "جميع الأسعار بالريال السعودي — متوافقة مع أسعار المقاولين المحليين"}
          </p>
        </section>
      </main>

      <footer className="border-t border-gray-800 px-6 py-6 text-center text-gray-600 text-sm">
        © {new Date().getFullYear()} ProFactured · {lang === "en" ? "Saudi Arabia" : "المملكة العربية السعودية"}
      </footer>
    </div>
  );
}
