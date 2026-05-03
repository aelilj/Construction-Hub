import { useState } from "react";
import { useGetQuote, useGetCompanySettings, getGetQuoteQueryKey, getGetCompanySettingsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Printer, Eye, EyeOff } from "lucide-react";
import { useParams, Link } from "wouter";
import { formatCurrency, formatDate } from "@/lib/format";

const statusLabel: Record<string, string> = {
  draft: "DRAFT",
  sent: "QUOTATION",
  accepted: "ACCEPTED",
  rejected: "REJECTED",
};

const statusColor: Record<string, string> = {
  draft: "#6b7280",
  sent: "#1e40af",
  accepted: "#15803d",
  rejected: "#dc2626",
};

// Map internal phase names → client-friendly section labels
const PHASE_LABELS: Record<string, string> = {
  Preparation: "Surface Preparation",
  Waterproofing: "Waterproofing System",
  Finishing: "Finishing Works",
};
const PHASE_ORDER = ["Preparation", "Waterproofing", "Finishing"];

function parseList(json: string | null | undefined): string[] {
  try { return JSON.parse(json ?? "[]"); } catch { return []; }
}

export default function QuotePrint() {
  const { id } = useParams<{ id: string }>();
  const quoteId = parseInt(id, 10);
  const { data: quote, isLoading: quoteLoading } = useGetQuote(quoteId, {
    query: { enabled: !!quoteId, queryKey: getGetQuoteQueryKey(quoteId) }
  });
  const { data: co, isLoading: coLoading } = useGetCompanySettings({
    query: { queryKey: getGetCompanySettingsQueryKey() }
  });
  const [mode, setMode] = useState<"client" | "internal">("client");

  const handlePrint = () => window.print();

  if (quoteLoading || coLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">Loading quote...</div>
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="min-h-screen flex items-center justify-center text-center">
        <div>
          <p className="text-gray-500">Quote not found.</p>
          <Link href="/quotes"><Button className="mt-4">Back to Quotes</Button></Link>
        </div>
      </div>
    );
  }

  // Company defaults
  const companyName = co?.companyName ?? "ProFactured";
  const tagline = co?.tagline ?? "Construction & Waterproofing Specialists";
  const phone = co?.phone ?? null;
  const email = co?.email ?? null;
  const address = co?.address ?? null;
  const vatNumber = co?.vatNumber ?? null;
  const logoUrl = co?.logoUrl ?? null;
  const quoteValidityDays = co?.quoteValidityDays ?? 7;
  const whyChooseUs = parseList(co?.whyChooseUs);
  const paymentTerms = parseList(co?.paymentTerms);
  const termsAndConditions = parseList(co?.termsAndConditions);

  const allItems = quote.items ?? [];
  const pricedItems = allItems.filter(i => i.itemType !== "Tool");
  const toolItems = allItems.filter(i => i.itemType === "Tool");

  const areaSqm = parseFloat(String(quote.areaSqm));
  const subtotal = parseFloat(String(quote.subtotal));
  const vatAmount = parseFloat(String(quote.vatAmount));
  const finalPrice = parseFloat(String(quote.finalPrice));
  const discountPct = parseFloat(String(quote.discountPercent));
  const diffFactor = parseFloat(String(quote.difficultyFactor));
  const profitMargin = parseFloat(String(quote.profitMargin ?? 0));
  const totalMat = parseFloat(String(quote.totalMaterialCost));
  const totalLab = parseFloat(String(quote.totalLaborCost));
  const estimatedDays = parseFloat(String(quote.estimatedDays));
  const costAfterDiff = totalMat + totalLab;

  // Group items by phase for display
  const phaseGroups = PHASE_ORDER.map(phase => ({
    phase,
    label: PHASE_LABELS[phase] ?? phase,
    items: pricedItems.filter(i => i.phase === phase),
  })).filter(g => g.items.length > 0);
  const unphased = pricedItems.filter(i => !i.phase);

  const isClient = mode === "client";

  // Accent colour
  const accent = "#ea580c";
  const dark = "#1f2937";
  const muted = "#6b7280";
  const light = "#f8fafc";
  const border = "#e2e8f0";

  const sectionLabel = (text: string) => (
    <div style={{ fontSize: "9px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" as const, letterSpacing: "0.12em", marginBottom: "12px", paddingBottom: "6px", borderBottom: `2px solid ${accent}`, display: "inline-block" }}>
      {text}
    </div>
  );

  return (
    <>
      {/* Toolbar */}
      <div className="print:hidden sticky top-0 z-10 bg-white border-b shadow-sm px-8 py-3 flex items-center gap-3 flex-wrap">
        <Link href={`/quotes/${quote.id}`}>
          <Button variant="outline" size="sm"><ArrowLeft className="h-4 w-4 mr-1.5" />Back</Button>
        </Link>

        <div className="flex items-center gap-0 border rounded-md overflow-hidden ml-2">
          <button
            type="button"
            onClick={() => setMode("client")}
            className={`px-4 py-1.5 text-sm font-medium flex items-center gap-1.5 transition-colors ${isClient ? "bg-gray-900 text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}
          >
            <Eye className="h-3.5 w-3.5" />Client Version
          </button>
          <button
            type="button"
            onClick={() => setMode("internal")}
            className={`px-4 py-1.5 text-sm font-medium flex items-center gap-1.5 transition-colors border-l ${!isClient ? "bg-orange-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}
          >
            <EyeOff className="h-3.5 w-3.5" />Internal Detail
          </button>
        </div>

        {!isClient && (
          <span className="text-xs text-orange-600 font-medium bg-orange-50 border border-orange-200 rounded px-2 py-1">
            ⚠️ Contains internal cost data — do not share with clients
          </span>
        )}

        <div className="flex-1" />
        <Button onClick={handlePrint} size="sm">
          <Printer className="h-4 w-4 mr-1.5" />
          {isClient ? "Export Client PDF" : "Print Internal Copy"}
        </Button>
      </div>

      {/* A4 Document */}
      <div className="bg-gray-100 min-h-screen print:bg-white py-8 print:py-0">
        <div
          className="bg-white mx-auto shadow-lg print:shadow-none"
          style={{ width: "210mm", minHeight: "297mm", padding: "16mm 20mm" }}
        >

          {/* ══ HEADER ══ */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              {logoUrl ? (
                <img src={logoUrl} alt="Logo" style={{ height: "48px", width: "auto", objectFit: "contain" }} />
              ) : (
                <div style={{ width: "46px", height: "46px", backgroundColor: accent, borderRadius: "10px", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: 900, fontSize: "22px" }}>
                  {companyName.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <div style={{ fontSize: "20px", fontWeight: 800, color: dark, lineHeight: 1.1 }}>{companyName}</div>
                <div style={{ fontSize: "11px", color: muted, marginTop: "2px" }}>{tagline}</div>
                {(phone || email) && (
                  <div style={{ fontSize: "10px", color: muted, marginTop: "4px" }}>
                    {phone && <span>{phone}</span>}
                    {phone && email && <span>  ·  </span>}
                    {email && <span>{email}</span>}
                  </div>
                )}
                {address && <div style={{ fontSize: "10px", color: muted }}>{address}</div>}
                {vatNumber && <div style={{ fontSize: "10px", color: muted }}>VAT Reg: {vatNumber}</div>}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "26px", fontWeight: 800, color: dark, letterSpacing: "-0.5px" }}>{quote.quoteNumber}</div>
              <div style={{ fontSize: "12px", color: muted, marginTop: "2px" }}>Date: {formatDate(String(quote.createdAt))}</div>
              <div
                style={{ display: "inline-block", marginTop: "6px", padding: "3px 12px", borderRadius: "20px", fontSize: "10px", fontWeight: 700, color: "white", letterSpacing: "0.05em", backgroundColor: statusColor[quote.status] ?? "#6b7280" }}
              >
                {statusLabel[quote.status] ?? quote.status.toUpperCase()}
              </div>
            </div>
          </div>

          <div style={{ height: "2px", background: `linear-gradient(to right, ${accent}, #fbbf24)`, borderRadius: "2px", marginBottom: "20px" }} />

          {/* ══ CLIENT INFO ══ */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", marginBottom: "22px" }}>
            <div style={{ backgroundColor: light, border: `1px solid ${border}`, borderRadius: "8px", padding: "14px 16px" }}>
              <div style={{ fontSize: "9px", fontWeight: 700, color: muted, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "6px" }}>Prepared For</div>
              <div style={{ fontSize: "17px", fontWeight: 700, color: dark }}>{quote.clientName}</div>
              <div style={{ fontSize: "12px", color: muted, marginTop: "3px" }}>{quote.zone} Area &nbsp;·&nbsp; {areaSqm.toFixed(1)} m²</div>
            </div>
            <div style={{ backgroundColor: light, border: `1px solid ${border}`, borderRadius: "8px", padding: "14px 16px" }}>
              <div style={{ fontSize: "9px", fontWeight: 700, color: muted, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "6px" }}>Project Details</div>
              <div style={{ fontSize: "12px", color: "#374151", lineHeight: 1.8 }}>
                <div>Estimated Duration: <strong style={{ color: dark }}>{estimatedDays.toFixed(1)} working days</strong></div>
                {discountPct > 0 && <div>Discount Applied: <strong style={{ color: "#15803d" }}>{discountPct}%</strong></div>}
                {!isClient && (
                  <>
                    <div style={{ color: "#92400e" }}>Difficulty: <strong>×{diffFactor}</strong></div>
                    <div style={{ color: "#92400e" }}>Profit Margin: <strong>{profitMargin}%</strong></div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* ══ SECTION 1: SCOPE OF WORK ══ */}
          <div style={{ marginBottom: "22px" }}>
            {sectionLabel("Section 1 — Scope of Work")}
            <div style={{ backgroundColor: light, border: `1px solid ${border}`, borderRadius: "8px", padding: "14px 18px" }}>
              {phaseGroups.length > 0 ? (
                <ul style={{ margin: 0, padding: "0 0 0 14px", listStyleType: "disc" }}>
                  {phaseGroups.map(g => (
                    <li key={g.phase} style={{ fontSize: "13px", color: "#374151", lineHeight: 1.9 }}>
                      <strong style={{ color: dark }}>{g.label}:</strong>{" "}
                      {g.items.map(i => i.description).join(", ")}.
                    </li>
                  ))}
                  {unphased.length > 0 && (
                    <li style={{ fontSize: "13px", color: "#374151", lineHeight: 1.9 }}>
                      <strong style={{ color: dark }}>Additional Works:</strong>{" "}
                      {unphased.map(i => i.description).join(", ")}.
                    </li>
                  )}
                </ul>
              ) : pricedItems.length > 0 ? (
                <p style={{ fontSize: "13px", color: "#374151", lineHeight: 1.8, margin: 0 }}>
                  {pricedItems.map(i => i.description).join(", ")}.
                </p>
              ) : (
                <p style={{ fontSize: "13px", color: "#374151", lineHeight: 1.8, margin: 0 }}>
                  {quote.zone} waterproofing and construction works as per site requirements and client specifications.
                </p>
              )}
              {quote.notes && (
                <p style={{ fontSize: "11px", color: muted, marginTop: "10px", fontStyle: "italic", borderTop: `1px solid ${border}`, paddingTop: "8px", marginBottom: 0 }}>
                  Note: {quote.notes}
                </p>
              )}
            </div>
          </div>

          {/* ══ SECTION 2: WORKS INCLUDED ══ */}
          {pricedItems.length > 0 && (
            <div style={{ marginBottom: "22px" }}>
              {sectionLabel("Section 2 — Works Included")}

              {isClient ? (
                /* CLIENT: clean phase-labelled list, no prices */
                <div>
                  {phaseGroups.length > 0 ? (
                    phaseGroups.map(({ phase, label, items }) => (
                      <div key={phase} style={{ marginBottom: "12px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                          <div style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: accent, flexShrink: 0 }} />
                          <span style={{ fontSize: "12px", fontWeight: 700, color: dark, textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</span>
                        </div>
                        <ul style={{ margin: 0, padding: "0 0 0 26px", listStyleType: "disc" }}>
                          {items.map(item => (
                            <li key={item.id} style={{ fontSize: "13px", color: "#374151", lineHeight: 1.75 }}>
                              {item.description}
                              {item.unitType === "per_m2" && (
                                <span style={{ fontSize: "11px", color: muted }}> — {parseFloat(String(item.quantity)).toFixed(1)} m²</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))
                  ) : (
                    <ul style={{ margin: 0, padding: "0 0 0 16px", listStyleType: "disc" }}>
                      {pricedItems.map(item => (
                        <li key={item.id} style={{ fontSize: "13px", color: "#374151", lineHeight: 1.75 }}>
                          {item.description}
                          {item.unitType === "per_m2" && (
                            <span style={{ fontSize: "11px", color: muted }}> — {parseFloat(String(item.quantity)).toFixed(1)} m²</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  {unphased.length > 0 && phaseGroups.length > 0 && (
                    <ul style={{ margin: "8px 0 0 16px", padding: "0 0 0 14px", listStyleType: "disc" }}>
                      {unphased.map(item => (
                        <li key={item.id} style={{ fontSize: "13px", color: "#374151", lineHeight: 1.75 }}>{item.description}</li>
                      ))}
                    </ul>
                  )}
                  {toolItems.length > 0 && (
                    <p style={{ fontSize: "11px", color: muted, marginTop: "10px", fontStyle: "italic" }}>
                      All necessary equipment and tools are included in the project cost.
                    </p>
                  )}
                </div>
              ) : (
                /* INTERNAL: full table with material, labour, phase, duration */
                <div>
                  {[...phaseGroups.map(g => ({ ...g, displayLabel: g.label })), ...(unphased.length > 0 ? [{ phase: "Unassigned", label: "No Phase", displayLabel: "Unassigned", items: unphased }] : [])].map(({ phase, displayLabel, items }) => (
                    <div key={phase} style={{ marginBottom: "14px" }}>
                      <div style={{ fontSize: "10px", fontWeight: 700, color: "#92400e", textTransform: "uppercase", letterSpacing: "0.07em", padding: "3px 8px", backgroundColor: "#fef3c7", borderRadius: "4px", display: "inline-block", marginBottom: "6px" }}>
                        {displayLabel}
                      </div>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
                        <thead>
                          <tr style={{ backgroundColor: dark, color: "white" }}>
                            <th style={{ textAlign: "left", padding: "6px 8px", fontWeight: 500 }}>Description</th>
                            <th style={{ textAlign: "center", padding: "6px 8px", fontWeight: 500 }}>Type</th>
                            <th style={{ textAlign: "right", padding: "6px 8px", fontWeight: 500 }}>Qty</th>
                            <th style={{ textAlign: "right", padding: "6px 8px", fontWeight: 500 }}>Material</th>
                            <th style={{ textAlign: "right", padding: "6px 8px", fontWeight: 500 }}>Labour</th>
                            <th style={{ textAlign: "right", padding: "6px 8px", fontWeight: 500 }}>Total</th>
                            <th style={{ textAlign: "right", padding: "6px 8px", fontWeight: 500 }}>Days</th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((item, i) => (
                            <tr key={item.id} style={{ backgroundColor: i % 2 === 0 ? "#ffffff" : "#f9fafb" }}>
                              <td style={{ padding: "6px 8px", color: dark }}>{item.description}</td>
                              <td style={{ padding: "6px 8px", textAlign: "center", color: muted }}>{item.itemType}</td>
                              <td style={{ padding: "6px 8px", textAlign: "right", color: muted }}>
                                {item.unitType === "per_m2" ? `${parseFloat(String(item.quantity)).toFixed(1)}` : "—"}
                              </td>
                              <td style={{ padding: "6px 8px", textAlign: "right", color: "#1d4ed8" }}>{formatCurrency(parseFloat(String(item.materialCost)))}</td>
                              <td style={{ padding: "6px 8px", textAlign: "right", color: "#15803d" }}>{formatCurrency(parseFloat(String(item.laborCost)))}</td>
                              <td style={{ padding: "6px 8px", textAlign: "right", fontWeight: 600 }}>{formatCurrency(parseFloat(String(item.totalCost)))}</td>
                              <td style={{ padding: "6px 8px", textAlign: "right", color: muted }}>{parseFloat(String(item.durationDays)).toFixed(1)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
                  {toolItems.length > 0 && (
                    <div style={{ marginTop: "8px", padding: "8px 12px", backgroundColor: "#f3f4f6", borderRadius: "4px" }}>
                      <div style={{ fontSize: "10px", fontWeight: 700, color: muted, textTransform: "uppercase", marginBottom: "4px" }}>Tools (not priced)</div>
                      {toolItems.map(t => <div key={t.id} style={{ fontSize: "11px", color: "#9ca3af" }}>• {t.description}</div>)}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ══ WHY CHOOSE US (client only) ══ */}
          {isClient && whyChooseUs.length > 0 && (
            <div style={{ marginBottom: "22px" }}>
              {sectionLabel(`Why Choose ${companyName}`)}
              <div style={{ backgroundColor: "#fffbf5", border: `1px solid #fed7aa`, borderRadius: "8px", padding: "14px 18px" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 20px" }}>
                  {whyChooseUs.map((item, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                      <div style={{ width: "16px", height: "16px", borderRadius: "50%", backgroundColor: accent, color: "white", fontSize: "9px", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: "2px" }}>
                        ✓
                      </div>
                      <span style={{ fontSize: "12px", color: "#374151", lineHeight: 1.6 }}>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ══ SECTION 3: PRICING SUMMARY ══ */}
          <div style={{ marginBottom: "22px" }}>
            {sectionLabel("Section 3 — Pricing Summary")}
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <div style={{ width: "300px", border: `1px solid ${border}`, borderRadius: "8px", overflow: "hidden" }}>
                {!isClient && (
                  <>
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 14px", fontSize: "11px", backgroundColor: "#fef9f0", borderBottom: "1px solid #fde68a" }}>
                      <span style={{ color: "#92400e" }}>Raw Material Cost</span>
                      <span style={{ color: "#92400e", fontWeight: 600 }}>{formatCurrency(totalMat / diffFactor)}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 14px", fontSize: "11px", backgroundColor: "#fef9f0", borderBottom: "1px solid #fde68a" }}>
                      <span style={{ color: "#92400e" }}>Raw Labour Cost</span>
                      <span style={{ color: "#92400e", fontWeight: 600 }}>{formatCurrency(totalLab / diffFactor)}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 14px", fontSize: "11px", backgroundColor: "#fef9f0", borderBottom: "1px solid #fde68a" }}>
                      <span style={{ color: "#92400e" }}>After Difficulty (×{diffFactor})</span>
                      <span style={{ color: "#92400e", fontWeight: 600 }}>{formatCurrency(costAfterDiff)}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 14px", fontSize: "11px", backgroundColor: "#fef9f0", borderBottom: "1px solid #f59e0b" }}>
                      <span style={{ color: "#92400e" }}>After Profit (+{profitMargin}%)</span>
                      <span style={{ color: "#92400e", fontWeight: 600 }}>{formatCurrency(costAfterDiff * (1 + profitMargin / 100))}</span>
                    </div>
                  </>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 14px", fontSize: "13px", borderBottom: `1px solid ${border}` }}>
                  <span style={{ color: "#374151" }}>Subtotal</span>
                  <span style={{ fontWeight: 600 }}>{formatCurrency(subtotal)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 14px", fontSize: "13px", borderBottom: `1px solid ${border}` }}>
                  <span style={{ color: "#374151" }}>VAT (15%)</span>
                  <span style={{ fontWeight: 600 }}>{formatCurrency(vatAmount)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 16px", fontSize: "15px", fontWeight: 700, backgroundColor: dark, color: "white" }}>
                  <span>TOTAL DUE</span>
                  <span>{formatCurrency(finalPrice)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* ══ PAYMENT TERMS (client only) ══ */}
          {isClient && paymentTerms.length > 0 && (
            <div style={{ marginBottom: "22px" }}>
              {sectionLabel("Payment Terms")}
              <div style={{ backgroundColor: light, border: `1px solid ${border}`, borderRadius: "8px", padding: "12px 18px" }}>
                {paymentTerms.map((term, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "10px", paddingBottom: i < paymentTerms.length - 1 ? "8px" : "0", marginBottom: i < paymentTerms.length - 1 ? "8px" : "0", borderBottom: i < paymentTerms.length - 1 ? `1px solid ${border}` : "none" }}>
                    <div style={{ width: "20px", height: "20px", borderRadius: "50%", backgroundColor: "#e0f2fe", color: "#0369a1", fontSize: "10px", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      {i + 1}
                    </div>
                    <span style={{ fontSize: "13px", color: "#374151", lineHeight: 1.6 }}>{term}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ══ TERMS & CONDITIONS ══ */}
          {isClient && termsAndConditions.length > 0 && (
            <div style={{ marginBottom: "22px" }}>
              {sectionLabel("Terms & Conditions")}
              <div style={{ backgroundColor: light, border: `1px solid ${border}`, borderRadius: "8px", padding: "12px 18px" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 24px" }}>
                  {termsAndConditions.map((term, i) => (
                    <div key={i} style={{ fontSize: "11px", color: muted, lineHeight: 1.7 }}>• {term}</div>
                  ))}
                </div>
                <div style={{ marginTop: "10px", paddingTop: "8px", borderTop: `1px solid ${border}`, fontSize: "11px", color: muted, fontStyle: "italic" }}>
                  This quotation is valid for <strong>{quoteValidityDays} days</strong> from the date of issue ({formatDate(String(quote.createdAt))}).
                </div>
              </div>
            </div>
          )}

          {/* ══ SIGNATURE BLOCK ══ */}
          <div style={{ marginTop: "24px", paddingTop: "16px", borderTop: `1px solid ${border}`, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div>
              <div style={{ fontSize: "11px", color: muted, marginBottom: "28px" }}>Authorised by {companyName}</div>
              <div style={{ width: "160px", borderTop: `1px solid #9ca3af` }} />
              <div style={{ fontSize: "10px", color: "#9ca3af", marginTop: "4px" }}>Signature & Date</div>
            </div>
            {isClient ? (
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "11px", color: muted, marginBottom: "28px" }}>Client Acceptance</div>
                <div style={{ width: "160px", borderTop: `1px solid #9ca3af` }} />
                <div style={{ fontSize: "10px", color: "#9ca3af", marginTop: "4px" }}>Signature & Date</div>
              </div>
            ) : (
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "10px", color: "#ef4444", fontWeight: 700 }}>INTERNAL COPY — CONFIDENTIAL</div>
                <div style={{ fontSize: "10px", color: "#9ca3af", marginTop: "2px" }}>Not for client distribution</div>
              </div>
            )}
          </div>

          <div style={{ marginTop: "14px", textAlign: "center" }}>
            <p style={{ fontSize: "10px", color: "#d1d5db", margin: 0 }}>
              {companyName} · {vatNumber ? `VAT Reg: ${vatNumber} · ` : ""}{new Date().toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          @page { size: A4; margin: 0; }
          body { margin: 0; }
          .print\\:hidden { display: none !important; }
        }
      `}</style>
    </>
  );
}
