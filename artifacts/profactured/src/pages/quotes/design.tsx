import { useState } from "react";
import {
  useGetQuote, useGetCompanySettings, useUpdateCompanySettings,
  getGetCompanySettingsQueryKey, getGetQuoteQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft, GripVertical, Printer, RotateCcw, Save } from "lucide-react";
import { Link, useParams } from "wouter";
import { formatCurrency, formatDate } from "@/lib/format";
import { ProFacturedWordmark } from "@/components/profactured-wordmark";
import {
  TEMPLATES, DEFAULT_DESIGN, parseDesignConfig, groupSectionsForRender,
  LOGO_SIZE_MAP, SECTION_SPACING_MAP, FONT_SCALE_MAP, resolveDividerStyle,
  type TemplateId, type QuoteDesignConfig, type SectionConfig,
  type HeaderLayoutConfig, type SpacingConfig, type TypographyConfig,
  type LogoPosition, type LogoSize, type CompanyInfoPlacement, type CompanyInfoAlign,
  type SectionSpacing, type DividerOverride, type FontSize, type SectionTitleStyle,
  type SectionColumn,
} from "@/lib/quote-templates";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

type Tab = "templates" | "sections" | "layout" | "typography";

function useDragReorder(sections: SectionConfig[], setSections: (s: SectionConfig[]) => void) {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const onDragStart = (i: number) => setDragIdx(i);
  const onDragOver = (e: React.DragEvent, i: number) => { e.preventDefault(); setOverIdx(i); };
  const onDrop = (i: number) => {
    if (dragIdx === null || dragIdx === i) { setDragIdx(null); setOverIdx(null); return; }
    const next = [...sections];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(i, 0, moved);
    setSections(next.map((s, idx) => ({ ...s, order: idx })));
    setDragIdx(null); setOverIdx(null);
  };
  const onDragEnd = () => { setDragIdx(null); setOverIdx(null); };
  return { dragIdx, overIdx, onDragStart, onDragOver, onDrop, onDragEnd };
}

function parseList(json: string | null | undefined): string[] {
  try { return JSON.parse(json ?? "[]"); } catch { return []; }
}

function ControlRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <div className="text-xs font-semibold text-gray-600 mb-1.5">{label}</div>
      {children}
    </div>
  );
}

function SegmentedControl<T extends string>({
  options, value, onChange, fullWidth,
}: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; fullWidth?: boolean }) {
  return (
    <div className={`flex gap-1 ${fullWidth ? "w-full" : ""}`}>
      {options.map(opt => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`${fullWidth ? "flex-1" : ""} px-2 py-1.5 text-xs rounded border font-medium transition-all ${value === opt.value ? "bg-orange-500 border-orange-500 text-white" : "border-gray-200 text-gray-600 hover:border-gray-300 bg-white"}`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export default function QuoteDesign() {
  const { id } = useParams<{ id: string }>();
  const quoteId = parseInt(id, 10);
  const { data: quote } = useGetQuote(quoteId, { query: { enabled: !!quoteId, queryKey: getGetQuoteQueryKey(quoteId) } });
  const { data: co } = useGetCompanySettings({ query: { queryKey: getGetCompanySettingsQueryKey() } });
  const updateSettings = useUpdateCompanySettings();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const savedDesign = parseDesignConfig(co?.quoteDesign);
  const [activeTab, setActiveTab] = useState<Tab>("templates");
  const [templateId, setTemplateId] = useState<TemplateId>(savedDesign.templateId);
  const [sections, setSections] = useState<SectionConfig[]>(savedDesign.sections);
  const [headerLayout, setHeaderLayout] = useState<HeaderLayoutConfig>(savedDesign.headerLayout);
  const [spacing, setSpacing] = useState<SpacingConfig>(savedDesign.spacing);
  const [typography, setTypography] = useState<TypographyConfig>(savedDesign.typography);
  const [saving, setSaving] = useState(false);

  const drag = useDragReorder(sections, setSections);
  const t = TEMPLATES[templateId];
  const sectionMb = SECTION_SPACING_MAP[spacing.sectionSpacing];
  const fs = FONT_SCALE_MAP[typography.fontSize];

  const updateHL = (updates: Partial<HeaderLayoutConfig>) => setHeaderLayout(hl => ({ ...hl, ...updates }));
  const updateSpacing = (updates: Partial<SpacingConfig>) => setSpacing(sp => ({ ...sp, ...updates }));
  const updateTypography = (updates: Partial<TypographyConfig>) => setTypography(ty => ({ ...ty, ...updates }));
  const setSectionColumn = (secId: string, col: SectionColumn) =>
    setSections(s => s.map(sec => sec.id === secId ? { ...sec, column: col } : sec));
  const toggleSection = (secId: string) =>
    setSections(s => s.map(sec => sec.id === secId ? { ...sec, visible: !sec.visible } : sec));

  const handleSave = async () => {
    setSaving(true);
    try {
      const design: QuoteDesignConfig = { templateId, sections, headerLayout, spacing, typography };
      await updateSettings.mutateAsync({ data: { quoteDesign: JSON.stringify(design) } });
      await queryClient.invalidateQueries({ queryKey: getGetCompanySettingsQueryKey() });
      toast({ title: "Design saved", description: "Your quote layout has been saved." });
    } catch {
      toast({ title: "Failed to save", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setTemplateId(DEFAULT_DESIGN.templateId);
    setSections(DEFAULT_DESIGN.sections);
    setHeaderLayout(DEFAULT_DESIGN.headerLayout);
    setSpacing(DEFAULT_DESIGN.spacing);
    setTypography(DEFAULT_DESIGN.typography);
    toast({ title: "Reset to defaults" });
  };

  // Company data
  const companyName = co?.companyName ?? "ProFactured";
  const tagline = co?.tagline ?? "Construction & Waterproofing Specialists";
  const phone = co?.phone ?? null;
  const email = co?.email ?? null;
  const address = co?.address ?? null;
  const vatNumber = co?.vatNumber ?? null;
  const logoUrl = co?.logoUrl ?? null;
  const whyChooseUs = parseList(co?.whyChooseUs);
  const paymentTerms = parseList(co?.paymentTerms);
  const termsAndConditions = parseList(co?.termsAndConditions);
  const quoteValidityDays = co?.quoteValidityDays ?? 7;

  // Quote data
  const clientName = quote?.clientName ?? "Ahmed Al-Rashidi";
  const zone = quote?.zone ?? "Riyadh";
  const areaSqm = parseFloat(String(quote?.areaSqm ?? "250"));
  const subtotal = parseFloat(String(quote?.subtotal ?? "18500"));
  const vatAmount = parseFloat(String(quote?.vatAmount ?? "2775"));
  const finalPrice = parseFloat(String(quote?.finalPrice ?? "21275"));
  const quoteNumber = quote?.quoteNumber ?? "QUO-2025-001";
  const status = quote?.status ?? "sent";
  const estimatedDays = parseFloat(String(quote?.estimatedDays ?? "12"));
  const createdAt = quote?.createdAt ? String(quote.createdAt) : new Date().toISOString();
  const allItems = quote?.items ?? [];
  const pricedItems = allItems.filter(i => i.itemType !== "Tool");

  const statusColor: Record<string, string> = { draft: "#6b7280", sent: "#1e40af", accepted: "#15803d", rejected: "#dc2626" };
  const statusLabel: Record<string, string> = { draft: "DRAFT", sent: "QUOTATION", accepted: "ACCEPTED", rejected: "REJECTED" };

  // ── Render helpers ──
  const dividerEl = () => {
    const ds = resolveDividerStyle(spacing.dividerStyle, t.dividerStyle);
    const mb = sectionMb;
    if (ds === "none") return <div style={{ marginBottom: mb }} />;
    if (ds === "gradient" || ds === "accent") return <div style={{ height: "2px", background: `linear-gradient(to right, ${t.accent}, #fbbf24)`, borderRadius: "2px", marginBottom: mb }} />;
    if (ds === "double") return <div style={{ borderTop: `3px double ${t.accent}`, marginBottom: mb }} />;
    if (ds === "dashed") return <div style={{ borderTop: `1px dashed ${t.border}`, marginBottom: mb }} />;
    if (ds === "thick") return <div style={{ height: "4px", backgroundColor: t.accent, marginBottom: mb }} />;
    return <div style={{ height: "1px", backgroundColor: t.border, marginBottom: mb }} />;
  };

  const sectionLabelEl = (text: string) => {
    const ts = {
      bold:       { fontWeight: 700 as const, textDecoration: "none" as const,      color: t.sectionLabelColor, borderBottom: `2px solid ${t.sectionLabelBorder}` },
      underlined: { fontWeight: 600 as const, textDecoration: "underline" as const, color: t.sectionLabelColor, borderBottom: "none" },
      accent:     { fontWeight: 700 as const, textDecoration: "none" as const,      color: t.accent,            borderBottom: `2px solid ${t.accent}` },
    }[typography.sectionTitleStyle];
    return (
      <div style={{ fontSize: `${Math.round(9 * fs)}px`, fontWeight: ts.fontWeight, color: ts.color, textDecoration: ts.textDecoration, textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: "10px", paddingBottom: "5px", borderBottom: ts.borderBottom, display: "inline-block" }}>
        {text}
      </div>
    );
  };

  // ── Header renderer (uses headerLayout config) ──
  const renderHeader = () => {
    const hl = headerLayout;
    const logoH = LOGO_SIZE_MAP[hl.logoSize];
    const isCentered = hl.logoPosition === "center";
    const isRight = hl.logoPosition === "right";
    const isBelow = hl.companyInfoPlacement === "below";
    const logoBg = t.headerBg !== "#ffffff";

    const logoEl = logoUrl
      ? <img src={logoUrl} alt="Logo" style={{ height: logoH, width: "auto", objectFit: "contain" }} />
      : <ProFacturedWordmark style={{ fontSize: `${Math.round(logoH * 0.42)}px` }} light={logoBg} />;

    const infoColor = logoBg ? t.headerText : t.dark;
    const align = isCentered ? "center" : hl.companyInfoAlign;
    const companyInfoEl = (
      <div style={{ textAlign: align, color: infoColor }}>
        <div style={{ fontSize: `${Math.round(14 * fs)}px`, fontWeight: 800, lineHeight: 1.1 }}>{companyName}</div>
        <div style={{ fontSize: `${Math.round(10 * fs)}px`, opacity: 0.75, marginTop: "2px" }}>{tagline}</div>
        {phone && <div style={{ fontSize: `${Math.round(9 * fs)}px`, opacity: 0.65, marginTop: "2px" }}>{phone}</div>}
        {email && <div style={{ fontSize: `${Math.round(9 * fs)}px`, opacity: 0.65 }}>{email}</div>}
        {address && <div style={{ fontSize: `${Math.round(9 * fs)}px`, opacity: 0.65 }}>{address}</div>}
        {vatNumber && <div style={{ fontSize: `${Math.round(9 * fs)}px`, opacity: 0.65 }}>VAT: {vatNumber}</div>}
      </div>
    );

    const quoteInfoEl = (
      <div style={{ textAlign: isCentered ? "center" : "right" }}>
        <div style={{ fontSize: `${Math.round(20 * fs)}px`, fontWeight: 800, color: t.dark, letterSpacing: "-0.5px" }}>{quoteNumber}</div>
        <div style={{ fontSize: `${Math.round(11 * fs)}px`, color: t.muted, marginTop: "2px" }}>Date: {formatDate(createdAt)}</div>
        <div style={{ display: "inline-block", marginTop: "5px", padding: "2px 10px", borderRadius: "20px", fontSize: "9px", fontWeight: 700, color: "white", backgroundColor: statusColor[status] ?? "#6b7280" }}>
          {statusLabel[status] ?? status.toUpperCase()}
        </div>
      </div>
    );

    const logoBlockStyle: React.CSSProperties = {
      display: "flex",
      flexDirection: isBelow ? "column" : "row",
      alignItems: isBelow ? (hl.companyInfoAlign === "center" ? "center" : hl.companyInfoAlign === "right" ? "flex-end" : "flex-start") : "center",
      gap: "10px",
      backgroundColor: logoBg ? t.headerBg : "transparent",
      padding: logoBg ? "10px 14px" : "0",
      borderRadius: t.cardRadius,
    };
    const logoBlock = <div style={logoBlockStyle}>{logoEl}{companyInfoEl}</div>;

    if (isCentered) {
      return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px", marginBottom: sectionMb, textAlign: "center" }}>
          {logoBlock}
          {quoteInfoEl}
        </div>
      );
    }
    return (
      <div style={{ display: "flex", flexDirection: isRight ? "row-reverse" : "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: sectionMb }}>
        {logoBlock}
        {quoteInfoEl}
      </div>
    );
  };

  const renderClientInfo = () => (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginBottom: sectionMb }}>
      <div style={{ backgroundColor: t.light, border: `1px solid ${t.border}`, borderRadius: t.cardRadius, padding: "12px 14px" }}>
        <div style={{ fontSize: "9px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "5px" }}>Prepared For</div>
        <div style={{ fontSize: `${Math.round(15 * fs)}px`, fontWeight: 700, color: t.dark }}>{clientName}</div>
        <div style={{ fontSize: `${Math.round(11 * fs)}px`, color: t.muted }}>{zone} · {areaSqm.toFixed(1)} m²</div>
      </div>
      <div style={{ backgroundColor: t.light, border: `1px solid ${t.border}`, borderRadius: t.cardRadius, padding: "12px 14px" }}>
        <div style={{ fontSize: "9px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "5px" }}>Project Details</div>
        <div style={{ fontSize: `${Math.round(11 * fs)}px`, color: t.dark, lineHeight: 1.8 }}>
          <div>Est. Duration: <strong>{estimatedDays.toFixed(1)} days</strong></div>
        </div>
      </div>
    </div>
  );

  const renderScope = () => (
    <div style={{ marginBottom: sectionMb }}>
      {sectionLabelEl("Section 1 — Scope of Work")}
      <div style={{ backgroundColor: t.light, border: `1px solid ${t.border}`, borderRadius: t.cardRadius, padding: "12px 16px" }}>
        {pricedItems.length > 0 ? (
          <p style={{ fontSize: `${Math.round(12 * fs)}px`, color: "#374151", margin: 0 }}>{pricedItems.map(i => i.description).join(", ")}.</p>
        ) : (
          <p style={{ fontSize: `${Math.round(12 * fs)}px`, color: "#374151", margin: 0 }}>{zone} waterproofing and construction works as per client specifications.</p>
        )}
      </div>
    </div>
  );

  const renderWorks = () => (
    <div style={{ marginBottom: sectionMb }}>
      {sectionLabelEl("Section 2 — Works Included")}
      <div style={{ backgroundColor: t.light, border: `1px solid ${t.border}`, borderRadius: t.cardRadius, padding: "12px 16px" }}>
        {pricedItems.length > 0 ? (
          <ul style={{ margin: 0, padding: "0 0 0 14px", listStyleType: "disc" }}>
            {pricedItems.slice(0, 5).map(item => (
              <li key={item.id} style={{ fontSize: `${Math.round(12 * fs)}px`, color: "#374151", lineHeight: 1.75 }}>{item.description}</li>
            ))}
          </ul>
        ) : (
          <ul style={{ margin: 0, padding: "0 0 0 14px", listStyleType: "disc" }}>
            <li style={{ fontSize: `${Math.round(12 * fs)}px`, color: "#374151", lineHeight: 1.75 }}>Surface preparation and priming</li>
            <li style={{ fontSize: `${Math.round(12 * fs)}px`, color: "#374151", lineHeight: 1.75 }}>Waterproofing membrane installation</li>
            <li style={{ fontSize: `${Math.round(12 * fs)}px`, color: "#374151", lineHeight: 1.75 }}>Final finishing and protection coat</li>
          </ul>
        )}
      </div>
    </div>
  );

  const renderWhyUs = () => (
    <div style={{ marginBottom: sectionMb }}>
      {sectionLabelEl(`Why Choose ${companyName}`)}
      <div style={{ backgroundColor: "#fffbf5", border: `1px solid #fed7aa`, borderRadius: t.cardRadius, padding: "12px 16px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "5px 16px" }}>
          {(whyChooseUs.length > 0 ? whyChooseUs : ["Quality materials", "Experienced team", "Written guarantees", "Saudi-certified"]).map((item, i) => (
            <div key={i} style={{ display: "flex", gap: "7px", alignItems: "flex-start" }}>
              <div style={{ width: "14px", height: "14px", borderRadius: "50%", backgroundColor: t.accent, color: "white", fontSize: "8px", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: "2px" }}>✓</div>
              <span style={{ fontSize: `${Math.round(11 * fs)}px`, color: "#374151", lineHeight: 1.5 }}>{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderPricing = () => (
    <div style={{ marginBottom: sectionMb }}>
      {sectionLabelEl("Section 3 — Pricing Summary")}
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <div style={{ width: "260px", border: `1px solid ${t.border}`, borderRadius: t.cardRadius, overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "9px 12px", fontSize: `${Math.round(12 * fs)}px`, borderBottom: `1px solid ${t.border}` }}>
            <span style={{ color: "#374151" }}>Subtotal</span>
            <span style={{ fontWeight: 600 }}>{formatCurrency(subtotal)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "9px 12px", fontSize: `${Math.round(12 * fs)}px`, borderBottom: `1px solid ${t.border}` }}>
            <span style={{ color: "#374151" }}>VAT (15%)</span>
            <span style={{ fontWeight: 600 }}>{formatCurrency(vatAmount)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 14px", fontSize: `${Math.round(14 * fs)}px`, fontWeight: 700, backgroundColor: t.totalBg, color: t.totalText }}>
            <span>TOTAL DUE</span>
            <span>{formatCurrency(finalPrice)}</span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderPayment = () => (
    <div style={{ marginBottom: sectionMb }}>
      {sectionLabelEl("Payment Terms")}
      <div style={{ backgroundColor: t.light, border: `1px solid ${t.border}`, borderRadius: t.cardRadius, padding: "10px 14px" }}>
        {(paymentTerms.length > 0 ? paymentTerms : ["50% advance on acceptance", "50% on completion"]).map((term, i) => (
          <div key={i} style={{ display: "flex", gap: "9px", alignItems: "flex-start", paddingBottom: i < paymentTerms.length - 1 ? "7px" : 0, marginBottom: i < paymentTerms.length - 1 ? "7px" : 0, borderBottom: i < paymentTerms.length - 1 ? `1px solid ${t.border}` : "none" }}>
            <div style={{ width: "18px", height: "18px", borderRadius: "50%", backgroundColor: "#e0f2fe", color: "#0369a1", fontSize: "9px", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{i + 1}</div>
            <span style={{ fontSize: `${Math.round(12 * fs)}px`, color: "#374151" }}>{term}</span>
          </div>
        ))}
      </div>
    </div>
  );

  const renderTerms = () => (
    <div style={{ marginBottom: sectionMb }}>
      {sectionLabelEl("Terms & Conditions")}
      <div style={{ backgroundColor: t.light, border: `1px solid ${t.border}`, borderRadius: t.cardRadius, padding: "10px 14px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3px 20px" }}>
          {(termsAndConditions.length > 0 ? termsAndConditions : ["Subject to site survey.", "Variations quoted separately."]).map((term, i) => (
            <div key={i} style={{ fontSize: `${Math.round(10 * fs)}px`, color: t.muted, lineHeight: 1.6 }}>• {term}</div>
          ))}
        </div>
        <div style={{ marginTop: "8px", paddingTop: "7px", borderTop: `1px solid ${t.border}`, fontSize: `${Math.round(10 * fs)}px`, color: t.muted, fontStyle: "italic" }}>
          Valid for <strong>{quoteValidityDays} days</strong> from {formatDate(createdAt)}.
        </div>
      </div>
    </div>
  );

  const renderSignature = () => (
    <div style={{ marginTop: "20px", paddingTop: "14px", borderTop: `1px solid ${t.border}`, display: "flex", justifyContent: "space-between" }}>
      <div>
        <div style={{ fontSize: `${Math.round(10 * fs)}px`, color: t.muted, marginBottom: "24px" }}>Authorised by {companyName}</div>
        <div style={{ width: "140px", borderTop: "1px solid #9ca3af" }} />
        <div style={{ fontSize: "9px", color: "#9ca3af", marginTop: "3px" }}>Signature & Date</div>
      </div>
      <div style={{ textAlign: "right" }}>
        <div style={{ fontSize: `${Math.round(10 * fs)}px`, color: t.muted, marginBottom: "24px" }}>Client Acceptance</div>
        <div style={{ width: "140px", borderTop: "1px solid #9ca3af" }} />
        <div style={{ fontSize: "9px", color: "#9ca3af", marginTop: "3px" }}>Signature & Date</div>
      </div>
    </div>
  );

  const sectionRenderers: Record<string, () => React.ReactNode> = {
    header: renderHeader,
    clientInfo: renderClientInfo,
    scope: renderScope,
    works: renderWorks,
    whyUs: renderWhyUs,
    pricing: renderPricing,
    payment: renderPayment,
    terms: renderTerms,
    signature: renderSignature,
  };

  const renderGroups = groupSectionsForRender(sections);
  const headerGroupIdx = renderGroups.findIndex(g => g.type === "single" && g.section.id === "header");
  const orderedSections = [...sections].sort((a, b) => a.order - b.order);

  const TABS: { id: Tab; label: string }[] = [
    { id: "templates", label: "Style" },
    { id: "sections",  label: "Sections" },
    { id: "layout",    label: "Layout" },
    { id: "typography", label: "Text" },
  ];

  const NO_COLUMN_SECTIONS = new Set(["header", "signature"]);

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-gray-50">
      {/* Toolbar */}
      <div className="flex items-center gap-3 px-6 py-3 bg-white border-b shadow-sm flex-shrink-0">
        <Link href={`/quotes/${quoteId}`}>
          <Button variant="outline" size="sm"><ArrowLeft className="h-4 w-4 mr-1.5" />Back</Button>
        </Link>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-orange-500" />
          <span className="text-sm font-semibold text-gray-800">Customize Design</span>
          {quote && <span className="text-xs text-gray-400">— {quote.quoteNumber}</span>}
        </div>
        <div className="flex-1" />
        <Button variant="outline" size="sm" onClick={handleReset}>
          <RotateCcw className="h-3.5 w-3.5 mr-1.5" />Reset
        </Button>
        <Button size="sm" onClick={handleSave} disabled={saving}>
          <Save className="h-3.5 w-3.5 mr-1.5" />{saving ? "Saving…" : "Save Design"}
        </Button>
        <Link href={`/quotes/${quoteId}/print`}>
          <Button variant="outline" size="sm">
            <Printer className="h-3.5 w-3.5 mr-1.5" />Print Preview
          </Button>
        </Link>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* ── LEFT PANEL ── */}
        <div className="w-80 flex-shrink-0 bg-white border-r flex flex-col overflow-hidden">
          {/* Tab bar */}
          <div className="flex border-b flex-shrink-0">
            {TABS.map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 py-2.5 text-xs font-semibold border-b-2 transition-all ${activeTab === tab.id ? "border-orange-500 text-orange-600 bg-orange-50" : "border-transparent text-gray-500 hover:text-gray-700"}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto">

            {/* ── Tab 1: Templates ── */}
            {activeTab === "templates" && (
              <div className="p-4">
                <p className="text-xs text-gray-400 mb-3">Choose a colour scheme and font style</p>
                <div className="space-y-2">
                  {Object.values(TEMPLATES).map(tmpl => (
                    <button
                      key={tmpl.id}
                      type="button"
                      onClick={() => setTemplateId(tmpl.id)}
                      className={`w-full text-left rounded-lg p-3 border-2 transition-all ${templateId === tmpl.id ? "border-orange-500 bg-orange-50" : "border-gray-200 hover:border-gray-300"}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex gap-1 flex-shrink-0">
                          <div className="w-5 h-8 rounded-sm" style={{ backgroundColor: tmpl.headerBg === "#ffffff" ? tmpl.accent : tmpl.headerBg }} />
                          <div className="w-3 h-8 rounded-sm" style={{ backgroundColor: tmpl.accent, opacity: 0.5 }} />
                        </div>
                        <div>
                          <div className={`text-sm font-semibold ${templateId === tmpl.id ? "text-orange-700" : "text-gray-800"}`}>{tmpl.name}</div>
                          <div className="text-xs text-gray-500">{tmpl.description}</div>
                        </div>
                        {templateId === tmpl.id && (
                          <div className="ml-auto w-4 h-4 rounded-full bg-orange-500 flex items-center justify-center flex-shrink-0">
                            <div className="w-2 h-2 rounded-full bg-white" />
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ── Tab 2: Sections ── */}
            {activeTab === "sections" && (
              <div className="p-4">
                <p className="text-xs text-gray-400 mb-3">Drag to reorder · Toggle to show/hide · Assign columns</p>
                <div className="space-y-1.5">
                  {orderedSections.map((sec, i) => {
                    const canAssignColumn = !NO_COLUMN_SECTIONS.has(sec.id);
                    return (
                      <div
                        key={sec.id}
                        draggable
                        onDragStart={() => drag.onDragStart(i)}
                        onDragOver={e => drag.onDragOver(e, i)}
                        onDrop={() => drag.onDrop(i)}
                        onDragEnd={drag.onDragEnd}
                        className={`rounded-lg border transition-all ${drag.overIdx === i && drag.dragIdx !== i ? "border-orange-400 bg-orange-50" : "border-gray-200 bg-gray-50 hover:bg-gray-100"} ${!sec.visible ? "opacity-50" : ""}`}
                      >
                        <div className="flex items-center gap-2 p-2 cursor-grab active:cursor-grabbing">
                          <GripVertical className="h-4 w-4 text-gray-400 flex-shrink-0" />
                          <span className="text-xs text-gray-700 flex-1 leading-tight">{sec.label}</span>
                          <Switch checked={sec.visible} onCheckedChange={() => toggleSection(sec.id)} className="flex-shrink-0 scale-75" />
                        </div>
                        {canAssignColumn && (
                          <div className="px-2 pb-2 flex gap-1">
                            {(["full", "left", "right"] as SectionColumn[]).map(col => (
                              <button
                                key={col}
                                type="button"
                                onClick={() => setSectionColumn(sec.id, col)}
                                className={`flex-1 py-0.5 text-[10px] rounded border font-medium transition-all ${sec.column === col ? "bg-orange-500 border-orange-500 text-white" : "border-gray-200 text-gray-500 hover:border-gray-300 bg-white"}`}
                              >
                                {col === "full" ? "Full" : col === "left" ? "← Left" : "Right →"}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-gray-400 mt-3 leading-relaxed">
                  Pair a "← Left" section with a "Right →" section to display them side by side.
                </p>
              </div>
            )}

            {/* ── Tab 3: Layout ── */}
            {activeTab === "layout" && (
              <div className="p-4">
                <p className="text-xs text-gray-400 mb-4">Control logo placement, size, and company info alignment</p>

                <ControlRow label="Logo Position">
                  <SegmentedControl<LogoPosition>
                    options={[{ value: "left", label: "Left" }, { value: "center", label: "Center" }, { value: "right", label: "Right" }]}
                    value={headerLayout.logoPosition}
                    onChange={v => updateHL({ logoPosition: v })}
                    fullWidth
                  />
                </ControlRow>

                <ControlRow label="Logo Size">
                  <SegmentedControl<LogoSize>
                    options={[{ value: "small", label: "Small" }, { value: "medium", label: "Medium" }, { value: "large", label: "Large" }]}
                    value={headerLayout.logoSize}
                    onChange={v => updateHL({ logoSize: v })}
                    fullWidth
                  />
                </ControlRow>

                <ControlRow label="Company Info">
                  <SegmentedControl<CompanyInfoPlacement>
                    options={[{ value: "beside", label: "Beside Logo" }, { value: "below", label: "Below Logo" }]}
                    value={headerLayout.companyInfoPlacement}
                    onChange={v => updateHL({ companyInfoPlacement: v })}
                    fullWidth
                  />
                </ControlRow>

                <ControlRow label="Company Info Alignment">
                  <SegmentedControl<CompanyInfoAlign>
                    options={[{ value: "left", label: "Left" }, { value: "center", label: "Center" }, { value: "right", label: "Right" }]}
                    value={headerLayout.companyInfoAlign}
                    onChange={v => updateHL({ companyInfoAlign: v })}
                    fullWidth
                  />
                </ControlRow>

                <div className="mt-2 p-3 rounded-lg bg-blue-50 border border-blue-100">
                  <p className="text-xs text-blue-700 font-medium mb-1">Logo Upload</p>
                  <p className="text-xs text-blue-600">Upload your company logo in <strong>Settings → Company Profile</strong>. It will appear instantly in all previews.</p>
                </div>
              </div>
            )}

            {/* ── Tab 4: Typography ── */}
            {activeTab === "typography" && (
              <div className="p-4">
                <p className="text-xs text-gray-400 mb-4">Adjust text size, section titles, spacing, and dividers</p>

                <ControlRow label="Content Font Size">
                  <SegmentedControl<FontSize>
                    options={[{ value: "small", label: "Small" }, { value: "normal", label: "Normal" }, { value: "large", label: "Large" }]}
                    value={typography.fontSize}
                    onChange={v => updateTypography({ fontSize: v })}
                    fullWidth
                  />
                </ControlRow>

                <ControlRow label="Section Title Style">
                  <SegmentedControl<SectionTitleStyle>
                    options={[{ value: "bold", label: "Bold" }, { value: "underlined", label: "Underline" }, { value: "accent", label: "Accent" }]}
                    value={typography.sectionTitleStyle}
                    onChange={v => updateTypography({ sectionTitleStyle: v })}
                    fullWidth
                  />
                </ControlRow>

                <ControlRow label="Section Spacing">
                  <SegmentedControl<SectionSpacing>
                    options={[{ value: "small", label: "Compact" }, { value: "medium", label: "Normal" }, { value: "large", label: "Spacious" }]}
                    value={spacing.sectionSpacing}
                    onChange={v => updateSpacing({ sectionSpacing: v })}
                    fullWidth
                  />
                </ControlRow>

                <ControlRow label="Divider Line">
                  <div className="grid grid-cols-2 gap-1">
                    {([
                      { value: "template", label: "Template Default" },
                      { value: "none",     label: "None" },
                      { value: "thin",     label: "Thin Line" },
                      { value: "thick",    label: "Thick Bar" },
                      { value: "accent",   label: "Gradient" },
                    ] as { value: DividerOverride; label: string }[]).map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateSpacing({ dividerStyle: opt.value })}
                        className={`py-1.5 text-xs rounded border font-medium transition-all ${spacing.dividerStyle === opt.value ? "bg-orange-500 border-orange-500 text-white" : "border-gray-200 text-gray-600 hover:border-gray-300 bg-white"}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </ControlRow>
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT PANEL: Live Preview ── */}
        <div className="flex-1 overflow-y-auto bg-gray-200 p-6">
          <div className="text-xs text-gray-500 text-center mb-4 font-medium">Live Preview — updates instantly</div>
          <div
            className="bg-white mx-auto shadow-xl"
            style={{ width: "210mm", minHeight: "297mm", padding: "14mm 18mm", fontFamily: t.fontFamily }}
          >
            {renderGroups.map((group, idx) => {
              const showDivider = headerGroupIdx >= 0 && idx === headerGroupIdx + 1;

              if (group.type === "pair") {
                const leftContent = sectionRenderers[group.left.id]?.();
                const rightContent = sectionRenderers[group.right.id]?.();
                if (!leftContent && !rightContent) return null;
                return (
                  <div key={`${group.left.id}-${group.right.id}`}>
                    {showDivider && dividerEl()}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                      <div>{leftContent}</div>
                      <div>{rightContent}</div>
                    </div>
                  </div>
                );
              }

              const sec = group.section;
              const render = sectionRenderers[sec.id];
              if (!render) return null;
              const content = render();
              if (!content) return null;
              return (
                <div key={sec.id}>
                  {showDivider && dividerEl()}
                  {content}
                </div>
              );
            })}

            <div style={{ marginTop: "14px", textAlign: "center" }}>
              <p style={{ fontSize: "9px", color: "#d1d5db", margin: 0 }}>
                {companyName} · {vatNumber ? `VAT Reg: ${vatNumber} · ` : ""}{new Date().toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
