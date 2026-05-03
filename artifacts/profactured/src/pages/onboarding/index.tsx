import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Building2, User, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

type UserType = "company" | "individual";
type Purpose = "quotes" | "projects" | "personal" | "other";

interface OnboardingState {
  userType: UserType | null;
  purpose: Purpose | null;
  purposeOther: string;
}

export default function OnboardingPage() {
  const { t, lang, dir } = useI18n();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const [data, setData] = useState<OnboardingState>({
    userType: null,
    purpose: null,
    purposeOther: "",
  });

  const purposes: { key: Purpose; labelKey: keyof ReturnType<typeof t> extends never ? string : Parameters<typeof t>[0] }[] = [
    { key: "quotes", labelKey: "onboarding_purpose_quotes" },
    { key: "projects", labelKey: "onboarding_purpose_projects" },
    { key: "personal", labelKey: "onboarding_purpose_personal" },
    { key: "other", labelKey: "onboarding_purpose_other" },
  ];

  const companyFeatures = [
    "onboarding_feature_full_quote",
    "onboarding_feature_internal_costing",
    "onboarding_feature_company_settings",
    "onboarding_feature_multi_client",
  ] as const;

  const individualFeatures = [
    "onboarding_feature_basic_quote",
    "onboarding_feature_simple_ui",
    "onboarding_feature_personal_use",
  ] as const;

  const handleFinish = async () => {
    setSaving(true);
    try {
      const purposeValue =
        data.purpose === "other" && data.purposeOther
          ? `other: ${data.purposeOther}`
          : (data.purpose ?? "");
      await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userType: data.userType,
          registrationPurpose: purposeValue,
          onboardingCompleted: true,
          onboardingStep: 3,
        }),
      });
      queryClient.invalidateQueries({ queryKey: ["user-profile"] });
      setLocation("/dashboard");
    } catch {
      setSaving(false);
    }
  };

  const saveStep = async (stepNum: number) => {
    await fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ onboardingStep: stepNum }),
    });
  };

  return (
    <div
      className="min-h-screen bg-gray-950 flex flex-col items-center justify-center px-4 py-12"
      dir={dir}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 mb-10">
        <img src={`${basePath}/logo.svg`} alt="P" className="w-9 h-9" />
        <span className="text-white font-bold text-xl">ProFactured</span>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-2 mb-8">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                s < step
                  ? "bg-orange-600 text-white"
                  : s === step
                  ? "bg-orange-600 text-white"
                  : "bg-gray-800 text-gray-500"
              }`}
            >
              {s < step ? <CheckCircle2 className="h-4 w-4" /> : s}
            </div>
            {s < 3 && (
              <div
                className={`w-12 h-0.5 ${s < step ? "bg-orange-600" : "bg-gray-800"}`}
              />
            )}
          </div>
        ))}
      </div>
      <p className="text-gray-500 text-sm mb-8">
        {t("onboarding_step")} {step} {t("onboarding_of")} 3
      </p>

      {/* Card */}
      <div className="w-full max-w-lg bg-gray-900 border border-gray-800 rounded-2xl p-8">
        {/* ── Step 1: User Type ── */}
        {step === 1 && (
          <div>
            <h1 className="text-white text-2xl font-bold mb-2">{t("onboarding_step1_title")}</h1>
            <p className="text-gray-400 text-sm mb-8">{t("onboarding_step1_sub")}</p>
            <div className="grid grid-cols-2 gap-4 mb-8">
              {(["company", "individual"] as UserType[]).map((type) => {
                const isSelected = data.userType === type;
                const Icon = type === "company" ? Building2 : User;
                const label = type === "company" ? t("onboarding_company") : t("onboarding_individual");
                const desc = type === "company" ? t("onboarding_company_desc") : t("onboarding_individual_desc");
                return (
                  <button
                    key={type}
                    onClick={() => setData((d) => ({ ...d, userType: type }))}
                    className={`flex flex-col items-center gap-3 p-6 rounded-xl border-2 transition-all cursor-pointer ${
                      isSelected
                        ? "border-orange-600 bg-orange-950"
                        : "border-gray-700 bg-gray-800 hover:border-gray-600"
                    }`}
                  >
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                        isSelected ? "bg-orange-600" : "bg-gray-700"
                      }`}
                    >
                      <Icon className={`h-6 w-6 ${isSelected ? "text-white" : "text-gray-400"}`} />
                    </div>
                    <div className="text-center">
                      <div className={`font-bold ${isSelected ? "text-orange-400" : "text-white"}`}>{label}</div>
                      <div className="text-xs text-gray-400 mt-0.5">{desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
            <Button
              className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-3"
              disabled={!data.userType}
              onClick={async () => {
                await saveStep(1);
                setStep(2);
              }}
            >
              {t("btn_next")} →
            </Button>
          </div>
        )}

        {/* ── Step 2: Purpose ── */}
        {step === 2 && (
          <div>
            <h1 className="text-white text-2xl font-bold mb-2">{t("onboarding_step2_title")}</h1>
            <p className="text-gray-400 text-sm mb-8">{t("onboarding_step2_sub")}</p>
            <div className="space-y-3 mb-6">
              {purposes.map(({ key, labelKey }) => {
                const isSelected = data.purpose === key;
                return (
                  <button
                    key={key}
                    onClick={() => setData((d) => ({ ...d, purpose: key }))}
                    className={`w-full text-start flex items-center gap-3 px-4 py-3.5 rounded-xl border-2 transition-all ${
                      isSelected
                        ? "border-orange-600 bg-orange-950 text-orange-300"
                        : "border-gray-700 bg-gray-800 text-gray-300 hover:border-gray-600"
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        isSelected ? "border-orange-500 bg-orange-500" : "border-gray-500"
                      }`}
                    >
                      {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                    </div>
                    <span className="font-medium text-sm">{t(labelKey as Parameters<typeof t>[0])}</span>
                  </button>
                );
              })}
            </div>
            {data.purpose === "other" && (
              <input
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm placeholder:text-gray-500 focus:outline-none focus:border-orange-600 mb-4"
                placeholder={lang === "en" ? "Please describe..." : "يرجى التوضيح..."}
                value={data.purposeOther}
                onChange={(e) => setData((d) => ({ ...d, purposeOther: e.target.value }))}
              />
            )}
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1 border-gray-700 text-gray-300 hover:text-white"
                onClick={() => setStep(1)}
              >
                {t("btn_back")}
              </Button>
              <Button
                className="flex-1 bg-orange-600 hover:bg-orange-500 text-white font-bold"
                disabled={!data.purpose || (data.purpose === "other" && !data.purposeOther.trim())}
                onClick={async () => {
                  await saveStep(2);
                  setStep(3);
                }}
              >
                {t("btn_next")} →
              </Button>
            </div>
          </div>
        )}

        {/* ── Step 3: Confirmation ── */}
        {step === 3 && (
          <div>
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 rounded-full bg-green-950 border-2 border-green-600 flex items-center justify-center">
                <CheckCircle2 className="h-8 w-8 text-green-500" />
              </div>
            </div>
            <h1 className="text-white text-2xl font-bold mb-2 text-center">{t("onboarding_step3_title")}</h1>
            <p className="text-gray-400 text-sm mb-8 text-center">
              {data.userType === "company" ? t("onboarding_step3_sub_company") : t("onboarding_step3_sub_individual")}
            </p>

            <div className="bg-gray-800 rounded-xl p-5 mb-8">
              <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-4">
                {lang === "en" ? "Your workspace includes" : "مساحة عملك تشمل"}
              </p>
              <div className="space-y-3">
                {(data.userType === "company" ? companyFeatures : individualFeatures).map((key) => (
                  <div key={key} className="flex items-center gap-3">
                    <CheckCircle2 className="h-4 w-4 text-orange-500 shrink-0" />
                    <span className="text-gray-200 text-sm">{t(key)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <Button
                className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-3 text-base"
                onClick={handleFinish}
                disabled={saving}
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  t("onboarding_go_to_dashboard") + " →"
                )}
              </Button>
              <Button
                variant="ghost"
                className="text-gray-500 hover:text-gray-300"
                onClick={() => setStep(2)}
                disabled={saving}
              >
                {t("btn_back")}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
