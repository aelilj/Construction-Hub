import { useState, useCallback } from "react";
import { useGetQuote, useGetCompanySettings, useUpdateCompanySettings, getGetCompanySettingsQueryKey, getGetQuoteQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft, GripVertical, Printer, RotateCcw, Save } from "lucide-react";
import { Link, useParams } from "wouter";
import { formatCurrency, formatDate } from "@/lib/format";
import { ProFacturedWordmark } from "@/components/profactured-wordmark";
import {
  TEMPLATES, DEFAULT_DESIGN, parseDesignConfig,
  type TemplateId, type QuoteDesignConfig, type SectionConfig,
} from "@/lib/quote-templates";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

// Minimal drag-and-drop for section reordering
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

export default function QuoteDesign() {
  const { id } = useParams<{ id: string }>();
  const quoteId = parseInt(id, 10);

  const { data: quote } = useGetQuote(quoteId, {
    query: { enabled: !!quoteId, queryKey: getGetQuoteQueryKey(quoteId) }
  });
  const { data: co } = useGetCompanySettings({
    query: { queryKey: getGetCompanySettingsQueryKey() }
  });
  const updateSettings = useUpdateCompanySettings();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const savedDesign = parseDesignConfig(co?.quoteDesign);
  const [templateId, setTemplateId] = useState<TemplateId>(savedDesign.templateId);
  const [sections, setSections] = useState<SectionConfig[]>(savedDesign.sections);
  const [saving, setSaving] = useState(false);

  const drag = useDragReorder(sections, setSections);

  const template = TEMPLATES[templateId];

  const toggleSection = (id: string) => {
    setSections(s => s.map(sec => sec.id === id ? { ...sec, visible: !sec.visible } : sec));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const design: QuoteDesignConfig = { templateId, sections };
      await updateSettings.mutateAsync({ data: { quoteDesign: JSON.stringify(design) } });
      await queryClient.invalidateQueries({ queryKey: getGetCompanySettingsQueryKey() });
      toast({ title: "Design saved", description: "Your quote template has been saved." });
    } catch {
      toast({ title: "Save failed", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setTemplateId(DEFAULT_DESIGN.templateId);
    setSections(DEFAULT_DESIGN.sections);
    toast({ title: "Reset to default" });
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

  // Quote data (use placeholder if loading)
  const clientName = quote?.clientName ?? "Ahmed Al-Rashidi";
  const zone = quote?.zone ?? "Riyadh";
  const areaSqm = parseFloat(String(quote?.areaSqm ?? "250"));
  const subtotal = parseFloat(String(quote?.subtotal ?? "18500"));
  const vatAmount = parseFloat(String(quote?.vatAmount ?? "2775"));
  const finalPrice = parseFloat(String(quote?.finalPrice ?? "21275"));
  const quoteNumber = quote?.quoteNumber ?? "QUO-2025-001";
  const status = quote?.status ?? "sent";
  const estimatedDays = parseFloat(String(quote?.estimatedDays ?? "12"));
  const allItems = quote?.items ?? [];
  const pricedItems = allItems.filter(i => i.itemType !== "Tool");
  const createdAt = quote?.createdAt ? String(quote.createdAt) : new Date().toISOString();

  const orderedSections = [...sections].sort((a, b) => a.order - b.order);
  const isVisible = (sid: string) => sections.find(s => s.id === sid)?.visible !== false;

  const t = template;

  const divider = () => {
    if (t.dividerStyle === "gradient")
      return <div style={{ height: "2px", background: `linear-gradient(to right, ${t.accent}, #fbbf24)`, borderRadius: "2px", marginBottom: "18px" }} />;
    if (t.dividerStyle === "double")
      return <div style={{ borderTop: `3px double ${t.accent}`, marginBottom: "18px" }} />;
    if (t.dividerStyle === "dashed")
      return <div style={{ borderTop: `1px dashed ${t.border}`, marginBottom: "18px" }} />;
    if (t.dividerStyle === "thick")
      return <div style={{ height: "4px", backgroundColor: t.accent, marginBottom: "18px" }} />;
    return <div style={{ height: "1px", backgroundColor: t.border, marginBottom: "18px" }} />;
  };

  const sectionLabel = (text: string) => (
    <div style={{ fontSize: "9px", fontWeight: 700, color: t.sectionLabelColor, textTransform: "uppercase" as const, letterSpacing: "0.12em", marginBottom: "10px", paddingBottom: "5px", borderBottom: `2px solid ${t.sectionLabelBorder}`, display: "inline-block" }}>
      {text}
    </div>
  );

  const statusColor: Record<string, string> = {
    draft: "#6b7280", sent: "#1e40af", accepted: "#15803d", rejected: "#dc2626",
  };
  const statusLabel: Record<string, string> = {
    draft: "DRAFT", sent: "QUOTATION", accepted: "ACCEPTED", rejected: "REJECTED",
  };

  const renderHeader = () => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "18px",
      ...(t.headerLayout === "centered" ? { flexDirection: "column" as const, alignItems: "center" as const, textAlign: "center" as const, gap: "12px" } : {}) }}>
      {t.headerLayout === "centered" ? (
        <div style={{ textAlign: "center" }}>
          <div style={{ backgroundColor: t.headerBg, padding: "16px 24px", borderRadius: t.cardRadius, display: "inline-flex", alignItems: "center", gap: "12px", width: "100%" }}>
            {logoUrl
              ? <img src={logoUrl} alt="Logo" style={{ height: "50px", width: "auto", objectFit: "contain" }} />
              : <ProFacturedWordmark style={{ fontSize: "22px" }} light={t.headerBg !== "#ffffff"} />
            }
            <div style={{ color: t.headerText }}>
              <div style={{ fontSize: "16px", fontWeight: 800 }}>{companyName}</div>
              <div style={{ fontSize: "10px", opacity: 0.7 }}>{tagline}</div>
            </div>
          </div>
          <div style={{ marginTop: "10px", textAlign: "center" }}>
            <div style={{ fontSize: "22px", fontWeight: 800, color: t.dark }}>{quoteNumber}</div>
            <div style={{ fontSize: "11px", color: t.muted }}>Date: {formatDate(createdAt)}</div>
            <div style={{ display: "inline-block", marginTop: "4px", padding: "2px 10px", borderRadius: "20px", fontSize: "9px", fontWeight: 700, color: "white", backgroundColor: statusColor[status] ?? "#6b7280" }}>
              {statusLabel[status] ?? status.toUpperCase()}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: "10px",
            ...(t.headerLayout === "left-heavy" ? { flex: 1 } : {}),
            backgroundColor: t.headerBg !== "#ffffff" ? t.headerBg : "transparent",
            padding: t.headerBg !== "#ffffff" ? "10px 14px" : "0",
            borderRadius: t.cardRadius,
          }}>
            {logoUrl
              ? <img src={logoUrl} alt="Logo" style={{ height: "44px", width: "auto", objectFit: "contain" }} />
              : <ProFacturedWordmark style={{ fontSize: "18px" }} light={t.headerBg !== "#ffffff"} />
            }
            {t.headerLayout === "left-heavy" && (
              <div style={{ marginLeft: "8px", color: t.headerBg !== "#ffffff" ? t.headerText : t.dark }}>
                <div style={{ fontSize: "13px", fontWeight: 700 }}>{companyName}</div>
                <div style={{ fontSize: "10px", opacity: 0.75 }}>{tagline}</div>
                {phone && <div style={{ fontSize: "9px", opacity: 0.65, marginTop: "2px" }}>{phone}</div>}
                {email && <div style={{ fontSize: "9px", opacity: 0.65 }}>{email}</div>}
              </div>
            )}
          </div>
          {t.headerLayout !== "left-heavy" && (
            <div>
              <div style={{ fontSize: "14px", fontWeight: 700, color: t.dark }}>{companyName}</div>
              <div style={{ fontSize: "10px", color: t.muted }}>{tagline}</div>
              {phone && <div style={{ fontSize: "9px", color: t.muted }}>{phone}</div>}
              {email && <div style={{ fontSize: "9px", color: t.muted }}>{email}</div>}
              {address && <div style={{ fontSize: "9px", color: t.muted }}>{address}</div>}
              {vatNumber && <div style={{ fontSize: "9px", color: t.muted }}>VAT: {vatNumber}</div>}
            </div>
          )}
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "20px", fontWeight: 800, color: t.dark }}>{quoteNumber}</div>
            <div style={{ fontSize: "11px", color: t.muted }}>Date: {formatDate(createdAt)}</div>
            <div style={{ display: "inline-block", marginTop: "5px", padding: "2px 10px", borderRadius: "20px", fontSize: "9px", fontWeight: 700, color: "white", backgroundColor: statusColor[status] ?? "#6b7280" }}>
              {statusLabel[status] ?? status.toUpperCase()}
            </div>
          </div>
        </>
      )}
    </div>
  );

  const renderClientInfo = () => (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "18px" }}>
      <div style={{ backgroundColor: t.light, border: `1px solid ${t.border}`, borderRadius: t.cardRadius, padding: "12px 14px" }}>
        <div style={{ fontSize: "9px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "5px" }}>Prepared For</div>
        <div style={{ fontSize: "15px", fontWeight: 700, color: t.dark }}>{clientName}</div>
        <div style={{ fontSize: "11px", color: t.muted }}>{zone} · {areaSqm.toFixed(1)} m²</div>
      </div>
      <div style={{ backgroundColor: t.light, border: `1px solid ${t.border}`, borderRadius: t.cardRadius, padding: "12px 14px" }}>
        <div style={{ fontSize: "9px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "5px" }}>Project Details</div>
        <div style={{ fontSize: "11px", color: t.dark, lineHeight: 1.8 }}>
          <div>Est. Duration: <strong>{estimatedDays.toFixed(1)} days</strong></div>
        </div>
      </div>
    </div>
  );

  const renderScope = () => (
    <div style={{ marginBottom: "18px" }}>
      {sectionLabel("Section 1 — Scope of Work")}
      <div style={{ backgroundColor: t.light, border: `1px solid ${t.border}`, borderRadius: t.cardRadius, padding: "12px 16px" }}>
        {pricedItems.length > 0 ? (
          <p style={{ fontSize: "12px", color: "#374151", margin: 0 }}>
            {pricedItems.map(i => i.description).join(", ")}.
          </p>
        ) : (
          <p style={{ fontSize: "12px", color: "#374151", margin: 0 }}>
            {zone} waterproofing and construction works as per client specifications.
          </p>
        )}
      </div>
    </div>
  );

  const renderWorks = () => (
    <div style={{ marginBottom: "18px" }}>
      {sectionLabel("Section 2 — Works Included")}
      <div style={{ backgroundColor: t.light, border: `1px solid ${t.border}`, borderRadius: t.cardRadius, padding: "12px 16px" }}>
        {pricedItems.length > 0 ? (
          <ul style={{ margin: 0, padding: "0 0 0 14px", listStyleType: "disc" }}>
            {pricedItems.slice(0, 5).map(item => (
              <li key={item.id} style={{ fontSize: "12px", color: "#374151", lineHeight: 1.75 }}>{item.description}</li>
            ))}
          </ul>
        ) : (
          <ul style={{ margin: 0, padding: "0 0 0 14px", listStyleType: "disc" }}>
            <li style={{ fontSize: "12px", color: "#374151", lineHeight: 1.75 }}>Surface preparation and priming</li>
            <li style={{ fontSize: "12px", color: "#374151", lineHeight: 1.75 }}>Waterproofing membrane installation</li>
            <li style={{ fontSize: "12px", color: "#374151", lineHeight: 1.75 }}>Final finishing and protection coat</li>
          </ul>
        )}
      </div>
    </div>
  );

  const renderWhyUs = () => (
    <div style={{ marginBottom: "18px" }}>
      {sectionLabel(`Why Choose ${companyName}`)}
      <div style={{ backgroundColor: "#fffbf5", border: `1px solid #fed7aa`, borderRadius: t.cardRadius, padding: "12px 16px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "5px 16px" }}>
          {(whyChooseUs.length > 0 ? whyChooseUs : ["Quality materials", "Experienced team", "Written guarantees", "Saudi-certified"]).map((item, i) => (
            <div key={i} style={{ display: "flex", gap: "7px", alignItems: "flex-start" }}>
              <div style={{ width: "14px", height: "14px", borderRadius: "50%", backgroundColor: t.accent, color: "white", fontSize: "8px", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: "2px" }}>✓</div>
              <span style={{ fontSize: "11px", color: "#374151", lineHeight: 1.5 }}>{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderPricing = () => (
    <div style={{ marginBottom: "18px" }}>
      {sectionLabel("Section 3 — Pricing Summary")}
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <div style={{ width: "260px", border: `1px solid ${t.border}`, borderRadius: t.cardRadius, overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "9px 12px", fontSize: "12px", borderBottom: `1px solid ${t.border}` }}>
            <span style={{ color: "#374151" }}>Subtotal</span>
            <span style={{ fontWeight: 600 }}>{formatCurrency(subtotal)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "9px 12px", fontSize: "12px", borderBottom: `1px solid ${t.border}` }}>
            <span style={{ color: "#374151" }}>VAT (15%)</span>
            <span style={{ fontWeight: 600 }}>{formatCurrency(vatAmount)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 14px", fontSize: "14px", fontWeight: 700, backgroundColor: t.totalBg, color: t.totalText }}>
            <span>TOTAL DUE</span>
            <span>{formatCurrency(finalPrice)}</span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderPayment = () => (
    <div style={{ marginBottom: "18px" }}>
      {sectionLabel("Payment Terms")}
      <div style={{ backgroundColor: t.light, border: `1px solid ${t.border}`, borderRadius: t.cardRadius, padding: "10px 14px" }}>
        {(paymentTerms.length > 0 ? paymentTerms : ["50% advance on acceptance", "50% on completion"]).map((term, i) => (
          <div key={i} style={{ display: "flex", gap: "9px", alignItems: "flex-start", paddingBottom: i < paymentTerms.length - 1 ? "7px" : 0, marginBottom: i < paymentTerms.length - 1 ? "7px" : 0, borderBottom: i < paymentTerms.length - 1 ? `1px solid ${t.border}` : "none" }}>
            <div style={{ width: "18px", height: "18px", borderRadius: "50%", backgroundColor: "#e0f2fe", color: "#0369a1", fontSize: "9px", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{i + 1}</div>
            <span style={{ fontSize: "12px", color: "#374151" }}>{term}</span>
          </div>
        ))}
      </div>
    </div>
  );

  const renderTerms = () => (
    <div style={{ marginBottom: "18px" }}>
      {sectionLabel("Terms & Conditions")}
      <div style={{ backgroundColor: t.light, border: `1px solid ${t.border}`, borderRadius: t.cardRadius, padding: "10px 14px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3px 20px" }}>
          {(termsAndConditions.length > 0 ? termsAndConditions : ["Subject to site survey.", "Variations quoted separately."]).map((term, i) => (
            <div key={i} style={{ fontSize: "10px", color: t.muted, lineHeight: 1.6 }}>• {term}</div>
          ))}
        </div>
        <div style={{ marginTop: "8px", paddingTop: "7px", borderTop: `1px solid ${t.border}`, fontSize: "10px", color: t.muted, fontStyle: "italic" }}>
          Valid for <strong>{quoteValidityDays} days</strong> from {formatDate(createdAt)}.
        </div>
      </div>
    </div>
  );

  const renderSignature = () => (
    <div style={{ marginTop: "20px", paddingTop: "14px", borderTop: `1px solid ${t.border}`, display: "flex", justifyContent: "space-between" }}>
      <div>
        <div style={{ fontSize: "10px", color: t.muted, marginBottom: "24px" }}>Authorised by {companyName}</div>
        <div style={{ width: "140px", borderTop: `1px solid #9ca3af` }} />
        <div style={{ fontSize: "9px", color: "#9ca3af", marginTop: "3px" }}>Signature & Date</div>
      </div>
      <div style={{ textAlign: "right" }}>
        <div style={{ fontSize: "10px", color: t.muted, marginBottom: "24px" }}>Client Acceptance</div>
        <div style={{ width: "140px", borderTop: `1px solid #9ca3af` }} />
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

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-gray-50">
      {/* Top toolbar */}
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

      {/* Main content: controls (left) + preview (right) */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── LEFT PANEL ── */}
        <div className="w-80 flex-shrink-0 bg-white border-r overflow-y-auto">
          {/* Template picker */}
          <div className="p-4 border-b">
            <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Choose Template Style</h2>
            <div className="space-y-2">
              {(Object.values(TEMPLATES)).map(tmpl => (
                <button
                  key={tmpl.id}
                  type="button"
                  onClick={() => setTemplateId(tmpl.id)}
                  className={`w-full text-left rounded-lg p-3 border-2 transition-all ${templateId === tmpl.id ? "border-orange-500 bg-orange-50" : "border-gray-200 hover:border-gray-300"}`}
                >
                  <div className="flex items-center gap-3">
                    {/* Color swatch */}
                    <div className="flex gap-1 flex-shrink-0">
                      <div className="w-5 h-8 rounded-sm" style={{ backgroundColor: TEMPLATES[tmpl.id].headerBg === "#ffffff" ? TEMPLATES[tmpl.id].accent : TEMPLATES[tmpl.id].headerBg }} />
                      <div className="w-3 h-8 rounded-sm" style={{ backgroundColor: TEMPLATES[tmpl.id].accent, opacity: 0.5 }} />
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

          {/* Section visibility + order */}
          <div className="p-4">
            <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Sections</h2>
            <p className="text-xs text-gray-400 mb-3">Drag to reorder · Toggle to show/hide</p>
            <div className="space-y-1.5">
              {orderedSections.map((sec, i) => (
                <div
                  key={sec.id}
                  draggable
                  onDragStart={() => drag.onDragStart(i)}
                  onDragOver={(e) => drag.onDragOver(e, i)}
                  onDrop={() => drag.onDrop(i)}
                  onDragEnd={drag.onDragEnd}
                  className={`flex items-center gap-2.5 p-2.5 rounded-lg border transition-all cursor-grab active:cursor-grabbing
                    ${drag.overIdx === i && drag.dragIdx !== i ? "border-orange-400 bg-orange-50" : "border-gray-200 bg-gray-50 hover:bg-gray-100"}
                    ${!sec.visible ? "opacity-50" : ""}`}
                >
                  <GripVertical className="h-4 w-4 text-gray-400 flex-shrink-0" />
                  <span className="text-sm text-gray-700 flex-1 leading-tight">{sec.label}</span>
                  <Switch
                    checked={sec.visible}
                    onCheckedChange={() => toggleSection(sec.id)}
                    className="flex-shrink-0"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── RIGHT PANEL: Live Preview ── */}
        <div className="flex-1 overflow-y-auto bg-gray-200 p-6">
          <div className="text-xs text-gray-500 text-center mb-4 font-medium">Live Preview — changes reflect instantly</div>
          <div
            className="bg-white mx-auto shadow-xl"
            style={{
              width: "210mm",
              minHeight: "297mm",
              padding: "14mm 18mm",
              fontFamily: t.fontFamily,
            }}
          >
            {orderedSections
              .filter(s => s.visible)
              .map(sec => {
                const render = sectionRenderers[sec.id];
                return render ? <div key={sec.id}>{sec.id === "header" ? renderHeader() : sec.id === "clientInfo" ? <>{divider()}{renderClientInfo()}</> : render()}</div> : null;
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
