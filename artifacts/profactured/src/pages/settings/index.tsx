import { useState, useEffect } from "react";
import { useGetCompanySettings, useUpdateCompanySettings, getGetCompanySettingsQueryKey } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Save, Building2, FileText, Star, CreditCard, Shield } from "lucide-react";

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

export default function SettingsPage() {
  const { data: settings, isLoading } = useGetCompanySettings();
  const updateSettings = useUpdateCompanySettings();
  const queryClient = useQueryClient();
  const { toast } = useToast();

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
    toast({ title: "Settings saved successfully" });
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
            <h2 className="text-3xl font-bold tracking-tight">Company Settings</h2>
            <p className="text-muted-foreground mt-1">Configure your company profile. All fields appear automatically in client PDFs.</p>
          </div>
          <Button onClick={handleSave} disabled={updateSettings.isPending || !dirty} className="gap-2">
            <Save className="h-4 w-4" />
            {updateSettings.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>

        {dirty && (
          <div className="flex items-center gap-2 text-sm text-orange-600 bg-orange-50 border border-orange-200 rounded-md px-3 py-2">
            <span className="font-medium">Unsaved changes</span> — click Save Changes to apply.
          </div>
        )}

        {/* Company Profile */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <CardTitle className="text-base">Company Profile</CardTitle>
            </div>
            <CardDescription>Appears in the header of every client PDF.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="company-name">Company Name</Label>
                <Input id="company-name" value={companyName} onChange={e => markDirty(setCompanyName)(e.target.value)} placeholder="ProFactured" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tagline">Tagline / Subtitle</Label>
                <Input id="tagline" value={tagline} onChange={e => markDirty(setTagline)(e.target.value)} placeholder="Construction & Waterproofing Specialists" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone Number</Label>
                <Input id="phone" value={phone} onChange={e => markDirty(setPhone)(e.target.value)} placeholder="+971 50 000 0000" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email Address</Label>
                <Input id="email" type="email" value={email} onChange={e => markDirty(setEmail)(e.target.value)} placeholder="info@company.com" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="address">Address</Label>
              <Input id="address" value={address} onChange={e => markDirty(setAddress)(e.target.value)} placeholder="Building 5, Industrial Area, Dubai, UAE" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="vat">VAT Registration Number</Label>
                <Input id="vat" value={vatNumber} onChange={e => markDirty(setVatNumber)(e.target.value)} placeholder="100XXXXXXXXX0003" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="logo">Logo URL (optional)</Label>
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-16 h-12 border rounded-md bg-white flex items-center justify-center overflow-hidden shrink-0">
                    <img
                      src={logoUrl || "/company-logo.png"}
                      alt="Logo preview"
                      className="max-h-10 max-w-full object-contain"
                      onError={(e) => { (e.target as HTMLImageElement).src = "/company-logo.png"; }}
                    />
                  </div>
                  <Input id="logo" value={logoUrl} onChange={e => markDirty(setLogoUrl)(e.target.value)} placeholder="Leave empty to use default logo" />
                </div>
                <p className="text-xs text-muted-foreground">Leave blank to use the default company logo. Paste a URL to override it.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quote Validity */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <CardTitle className="text-base">Quote Validity</CardTitle>
            </div>
            <CardDescription>How long your quotations remain valid after issue.</CardDescription>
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
            {updateSettings.isPending ? "Saving..." : "Save All Changes"}
          </Button>
        </div>
      </div>
    </AppLayout>
  );
}
