import { useState, useEffect, useRef, useCallback } from "react";
import { useGetCompanySettings, useUpdateCompanySettings, getGetCompanySettingsQueryKey } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Save, Building2, FileText, Star, CreditCard, Shield, Upload, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";

function parseList(json: string): string[] {
  try { return JSON.parse(json); } catch { return []; }
}

function EditableList({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  const add = () => onChange([...value, ""]);
  const remove = (i: number) => onChange(value.filter((_, idx) => idx !== i));
  const update = (i: number, v: string) => onChange(value.map((item, idx) => idx === i ? v : item));

  return (
    <div className="space-y-2">
      {value.map((item, i) => (
        <div key={i} className="flex gap-2 items-center">
          <span className="text-muted-foreground text-sm w-4 shrink-0">•</span>
          <Input
            value={item}
            onChange={e => update(i, e.target.value)}
            placeholder={placeholder}
            className="flex-1 text-sm"
          />
          <Button type="button" variant="ghost" size="sm" className="text-destructive shrink-0 px-2" onClick={() => remove(i)}>×</Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={add} className="text-xs">
        + Add item
      </Button>
    </div>
  );
}

function LogoUploader({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const { t } = useI18n();
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const compressAndSet = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    if (file.size > 2 * 1024 * 1024) {
      alert("Logo file must be under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const MAX = 400;
        let { width, height } = img;
        if (width > MAX || height > MAX) {
          if (width > height) { height = Math.round((height / width) * MAX); width = MAX; }
          else { width = Math.round((width / height) * MAX); height = MAX; }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/png", 0.92);
        onChange(dataUrl);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) compressAndSet(file);
  }, []);

  const onDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = () => setDragging(false);
  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) compressAndSet(file);
    e.target.value = "";
  };

  const effectiveSrc = value || "/company-logo.png";
  const hasCustomLogo = !!value;

  return (
    <div className="space-y-3">
      <Label>{t("settings_logo")}</Label>
      <p className="text-xs text-muted-foreground">{t("settings_logo_hint")}</p>

      {hasCustomLogo && (
        <div className="flex items-center gap-3 p-3 border rounded-lg bg-muted/30">
          <div className="w-20 h-14 border rounded bg-white flex items-center justify-center overflow-hidden shrink-0">
            <img
              src={effectiveSrc}
              alt="Logo preview"
              className="max-h-12 max-w-full object-contain"
              onError={(e) => { (e.target as HTMLImageElement).src = "/company-logo.png"; }}
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">{t("settings_logo_current")}</p>
            <p className="text-xs text-muted-foreground truncate">{value.startsWith("data:") ? "Uploaded file" : value}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive shrink-0"
            onClick={() => onChange("")}
          >
            <X className="h-4 w-4 me-1" />
            {t("settings_logo_remove")}
          </Button>
        </div>
      )}

      <div
        className={`relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
          dragging ? "border-primary bg-primary/5" : "border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/30"
        }`}
        onClick={() => inputRef.current?.click()}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/svg+xml,image/webp"
          className="hidden"
          onChange={onFileChange}
        />
        <Upload className="h-8 w-8 mx-auto mb-3 text-muted-foreground" />
        <p className="text-sm font-medium text-foreground">{t("settings_logo_drop")}</p>
        <p className="text-xs text-muted-foreground mt-1">{t("settings_logo_formats")}</p>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const { data: settings, isLoading } = useGetCompanySettings();
  const updateSettings = useUpdateCompanySettings();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useI18n();

  const [companyName, setCompanyName] = useState("");
  const [tagline, setTagline] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [vatNumber, setVatNumber] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [quoteValidityDays, setQuoteValidityDays] = useState("7");
  const [whyChooseUs, setWhyChooseUs] = useState<string[]>([]);
  const [paymentTerms, setPaymentTerms] = useState<string[]>([]);
  const [termsAndConditions, setTermsAndConditions] = useState<string[]>([]);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!settings) return;
    setCompanyName(settings.companyName ?? "");
    setTagline(settings.tagline ?? "");
    setPhone(settings.phone ?? "");
    setEmail(settings.email ?? "");
    setAddress(settings.address ?? "");
    setVatNumber(settings.vatNumber ?? "");
    setLogoUrl(settings.logoUrl ?? "");
    setQuoteValidityDays(String(settings.quoteValidityDays ?? 7));
    setWhyChooseUs(parseList(settings.whyChooseUs ?? "[]"));
    setPaymentTerms(parseList(settings.paymentTerms ?? "[]"));
    setTermsAndConditions(parseList(settings.termsAndConditions ?? "[]"));
  }, [settings]);

  const markDirty = <T,>(setter: (v: T) => void) => (v: T) => { setter(v); setDirty(true); };

  const handleSave = async () => {
    await updateSettings.mutateAsync({
      data: {
        companyName,
        tagline,
        phone: phone || null,
        email: email || null,
        address: address || null,
        vatNumber: vatNumber || null,
        logoUrl: logoUrl || null,
        quoteValidityDays: parseInt(quoteValidityDays) || 7,
        whyChooseUs: JSON.stringify(whyChooseUs.filter(s => s.trim())),
        paymentTerms: JSON.stringify(paymentTerms.filter(s => s.trim())),
        termsAndConditions: JSON.stringify(termsAndConditions.filter(s => s.trim())),
      },
    });
    queryClient.invalidateQueries({ queryKey: getGetCompanySettingsQueryKey() });
    toast({ title: t("settings_saved") });
    setDirty(false);
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex-1 p-8 pt-6">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-muted rounded w-48" />
            <div className="h-64 bg-muted rounded" />
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="flex-1 p-8 pt-6 space-y-6 max-w-3xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">{t("settings_title")}</h2>
            <p className="text-muted-foreground mt-1">{t("settings_subtitle")}</p>
          </div>
          <Button onClick={handleSave} disabled={updateSettings.isPending || !dirty} className="gap-2">
            <Save className="h-4 w-4" />
            {updateSettings.isPending ? t("settings_saving") : t("settings_save_btn")}
          </Button>
        </div>

        {dirty && (
          <div className="flex items-center gap-2 text-sm text-orange-600 bg-orange-50 border border-orange-200 rounded-md px-3 py-2">
            <span className="font-medium">{t("settings_unsaved")}</span> — {t("settings_unsaved_hint")}
          </div>
        )}

        {/* Company Profile */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <CardTitle className="text-base">{t("settings_company_profile")}</CardTitle>
            </div>
            <CardDescription>{t("settings_company_profile_desc")}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="company-name">{t("settings_company_name")}</Label>
                <Input id="company-name" value={companyName} onChange={e => markDirty(setCompanyName)(e.target.value)} placeholder="ProFactured" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tagline">{t("settings_tagline")}</Label>
                <Input id="tagline" value={tagline} onChange={e => markDirty(setTagline)(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="phone">{t("settings_phone")}</Label>
                <Input id="phone" value={phone} onChange={e => markDirty(setPhone)(e.target.value)} placeholder="+966 5X XXX XXXX" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">{t("settings_email")}</Label>
                <Input id="email" type="email" value={email} onChange={e => markDirty(setEmail)(e.target.value)} placeholder="info@company.com" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="address">{t("settings_address")}</Label>
              <Input id="address" value={address} onChange={e => markDirty(setAddress)(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vat">{t("settings_vat")}</Label>
              <Input id="vat" value={vatNumber} onChange={e => markDirty(setVatNumber)(e.target.value)} placeholder="3XXXXXXXXXXXXXXXXX3" />
            </div>

            <LogoUploader
              value={logoUrl}
              onChange={v => { setLogoUrl(v); setDirty(true); }}
            />
          </CardContent>
        </Card>

        {/* Quote Validity */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <CardTitle className="text-base">{t("settings_quote_validity")}</CardTitle>
            </div>
            <CardDescription>{t("settings_quote_validity_desc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3 max-w-xs">
              <Input
                type="number"
                min="1"
                max="365"
                value={quoteValidityDays}
                onChange={e => markDirty(setQuoteValidityDays)(e.target.value)}
                className="w-24"
              />
              <span className="text-sm text-muted-foreground">days from date of issue</span>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Preview: <em>"This quotation is valid for {quoteValidityDays} days from the date of issue."</em>
            </p>
          </CardContent>
        </Card>

        {/* Why Choose Us */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 text-muted-foreground" />
              <CardTitle className="text-base">Why Choose Us</CardTitle>
              <Badge variant="outline" className="text-xs">Appears in client PDF</Badge>
            </div>
            <CardDescription>Bullet points shown in the client-facing quotation to build trust and close deals.</CardDescription>
          </CardHeader>
          <CardContent>
            <EditableList
              label="Why Choose Us"
              value={whyChooseUs}
              onChange={markDirty(setWhyChooseUs)}
              placeholder="e.g. Use of certified, high-quality materials"
            />
          </CardContent>
        </Card>

        {/* Payment Terms */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-muted-foreground" />
              <CardTitle className="text-base">Payment Terms</CardTitle>
              <Badge variant="outline" className="text-xs">Appears in client PDF</Badge>
            </div>
            <CardDescription>Payment schedule shown in every client quotation.</CardDescription>
          </CardHeader>
          <CardContent>
            <EditableList
              label="Payment Terms"
              value={paymentTerms}
              onChange={markDirty(setPaymentTerms)}
              placeholder="e.g. 50% advance payment upon acceptance"
            />
          </CardContent>
        </Card>

        {/* Terms & Conditions */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-muted-foreground" />
              <CardTitle className="text-base">Terms & Conditions</CardTitle>
              <Badge variant="outline" className="text-xs">Appears in client PDF</Badge>
            </div>
            <CardDescription>Standard terms shown at the bottom of every client quotation.</CardDescription>
          </CardHeader>
          <CardContent>
            <EditableList
              label="Terms & Conditions"
              value={termsAndConditions}
              onChange={markDirty(setTermsAndConditions)}
              placeholder="e.g. This quotation is subject to site survey confirmation."
            />
          </CardContent>
        </Card>

        <div className="flex justify-end pb-6">
          <Button onClick={handleSave} disabled={updateSettings.isPending || !dirty} size="lg" className="gap-2">
            <Save className="h-4 w-4" />
            {updateSettings.isPending ? t("settings_saving") : t("settings_save_btn")}
          </Button>
        </div>
      </div>
    </AppLayout>
  );
}
