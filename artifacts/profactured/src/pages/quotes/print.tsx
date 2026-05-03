import { useState } from "react";
import { useGetQuote, getGetQuoteQueryKey } from "@workspace/api-client-react";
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

const PHASE_ORDER = ["Preparation", "Waterproofing", "Finishing"];

export default function QuotePrint() {
  const { id } = useParams<{ id: string }>();
  const quoteId = parseInt(id, 10);
  const { data: quote, isLoading } = useGetQuote(quoteId, {
    query: { enabled: !!quoteId, queryKey: getGetQuoteQueryKey(quoteId) }
  });
  const [mode, setMode] = useState<"client" | "internal">("client");

  const handlePrint = () => window.print();

  if (isLoading) {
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

  // Group items by phase for internal view
  const phaseGroups = PHASE_ORDER.map(phase => ({
    phase,
    items: pricedItems.filter(i => i.phase === phase),
  })).filter(g => g.items.length > 0);
  const unphased = pricedItems.filter(i => !i.phase);

  // Scope sentences per phase for client version
  const buildClientScope = (): string[] => {
    const lines: string[] = [];
    if (phaseGroups.length > 0) {
      phaseGroups.forEach(g => {
        lines.push(`${g.phase}: ${g.items.map(i => i.description).join(", ")}.`);
      });
      if (unphased.length > 0) {
        lines.push(`Additional works: ${unphased.map(i => i.description).join(", ")}.`);
      }
    } else if (pricedItems.length > 0) {
      lines.push(pricedItems.map(i => i.description).join(", ") + ".");
    }
    return lines;
  };
  const clientScopeLines = buildClientScope();

  const isClient = mode === "client";

  return (
    <>
      {/* Toolbar — hidden on print */}
      <div className="print:hidden sticky top-0 z-10 bg-white border-b shadow-sm px-8 py-3 flex items-center gap-3">
        <Link href={`/quotes/${quote.id}`}>
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4 mr-1.5" />Back
          </Button>
        </Link>

        {/* Mode toggle */}
        <div className="flex items-center gap-1 border rounded-md overflow-hidden ml-2">
          <button
            type="button"
            onClick={() => setMode("client")}
            className={`px-4 py-1.5 text-sm font-medium flex items-center gap-1.5 transition-colors ${isClient ? "bg-gray-900 text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}
          >
            <Eye className="h-3.5 w-3.5" />
            Client Version
          </button>
          <button
            type="button"
            onClick={() => setMode("internal")}
            className={`px-4 py-1.5 text-sm font-medium flex items-center gap-1.5 transition-colors ${!isClient ? "bg-orange-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}
          >
            <EyeOff className="h-3.5 w-3.5" />
            Internal (Full Detail)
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
          {isClient ? "Export PDF" : "Print Internal Copy"}
        </Button>
      </div>

      {/* A4 Document */}
      <div className="bg-gray-100 min-h-screen print:bg-white py-8 print:py-0">
        <div
          className="bg-white mx-auto shadow-lg print:shadow-none"
          style={{ width: "210mm", minHeight: "297mm", padding: "18mm 20mm" }}
        >
          {/* ── HEADER ── */}
          <div className="flex items-start justify-between mb-7">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-lg flex items-center justify-center text-white font-black text-xl" style={{ backgroundColor: "#ea580c" }}>
                P
              </div>
              <div>
                <div className="text-xl font-bold text-gray-900 leading-tight">ProFactured</div>
                <div className="text-xs text-gray-400 tracking-wide">Construction & Waterproofing Specialists</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-gray-900 tracking-tight">{quote.quoteNumber}</div>
              <div className="text-sm text-gray-500 mt-0.5">Date: {formatDate(String(quote.createdAt))}</div>
              <div
                className="inline-block mt-2 px-3 py-0.5 rounded-full text-xs font-bold text-white tracking-wide"
                style={{ backgroundColor: statusColor[quote.status] ?? "#6b7280" }}
              >
                {statusLabel[quote.status] ?? quote.status.toUpperCase()}
              </div>
            </div>
          </div>

          <div style={{ height: "1px", backgroundColor: "#e5e7eb", marginBottom: "24px" }} />

          {/* ── CLIENT INFO ── */}
          <div className="grid grid-cols-2 gap-10 mb-8">
            <div>
              <div style={{ fontSize: "9px", fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "6px" }}>
                Prepared For
              </div>
              <div style={{ fontSize: "17px", fontWeight: 700, color: "#111827" }}>{quote.clientName}</div>
              <div style={{ fontSize: "13px", color: "#4b5563", marginTop: "4px" }}>{quote.zone} — {areaSqm.toFixed(1)} m²</div>
            </div>
            <div>
              <div style={{ fontSize: "9px", fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "6px" }}>
                Project Details
              </div>
              <div style={{ fontSize: "13px", color: "#4b5563", lineHeight: 1.7 }}>
                <div>Estimated Duration: <strong style={{ color: "#111827" }}>{estimatedDays.toFixed(1)} working days</strong></div>
                {!isClient && (
                  <>
                    <div style={{ color: "#92400e" }}>Difficulty Factor: <strong>×{diffFactor}</strong></div>
                    <div style={{ color: "#92400e" }}>Profit Margin: <strong>{profitMargin}%</strong></div>
                  </>
                )}
                {discountPct > 0 && (
                  <div>Discount Applied: <strong style={{ color: isClient ? "#111827" : "#15803d" }}>{discountPct}%</strong></div>
                )}
              </div>
            </div>
          </div>

          {/* ── SECTION 1: SCOPE OF WORK ── */}
          <div style={{ backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "16px 20px", marginBottom: "24px" }}>
            <div style={{ fontSize: "9px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "10px" }}>
              Section 1 — Scope of Work
            </div>
            {clientScopeLines.length > 0 ? (
              <ul style={{ margin: 0, padding: "0 0 0 16px", listStyleType: "disc" }}>
                {clientScopeLines.map((line, i) => (
                  <li key={i} style={{ fontSize: "13px", color: "#374151", lineHeight: 1.8, marginBottom: "2px" }}>{line}</li>
                ))}
              </ul>
            ) : (
              <p style={{ fontSize: "13px", color: "#374151", lineHeight: 1.7 }}>
                {quote.zone} waterproofing and construction works as per site requirements and client specifications.
              </p>
            )}
            {quote.notes && (
              <p style={{ fontSize: "12px", color: "#6b7280", marginTop: "10px", fontStyle: "italic", borderTop: "1px solid #e5e7eb", paddingTop: "8px" }}>
                Note: {quote.notes}
              </p>
            )}
          </div>

          {/* ── SECTION 2: WORKS INCLUDED ── */}
          {pricedItems.length > 0 && (
            <div style={{ marginBottom: "24px" }}>
              <div style={{ fontSize: "9px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "12px" }}>
                Section 2 — Works Included
              </div>

              {isClient ? (
                /* CLIENT: Simple phase-grouped list, NO prices per item */
                <div>
                  {phaseGroups.length > 0 ? (
                    phaseGroups.map(({ phase, items }) => (
                      <div key={phase} style={{ marginBottom: "14px" }}>
                        <div style={{ fontSize: "11px", fontWeight: 700, color: "#1e40af", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "6px", paddingBottom: "4px", borderBottom: "1px solid #dbeafe" }}>
                          {phase}
                        </div>
                        <ul style={{ margin: 0, padding: "0 0 0 16px", listStyleType: "disc" }}>
                          {items.map(item => (
                            <li key={item.id} style={{ fontSize: "13px", color: "#374151", lineHeight: 1.75 }}>
                              {item.description}
                              {item.unitType === "per_m2" && (
                                <span style={{ fontSize: "11px", color: "#6b7280" }}> ({parseFloat(String(item.quantity)).toFixed(1)} m²)</span>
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
                            <span style={{ fontSize: "11px", color: "#6b7280" }}> ({parseFloat(String(item.quantity)).toFixed(1)} m²)</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  {unphased.length > 0 && phaseGroups.length > 0 && (
                    <div style={{ marginTop: "10px" }}>
                      <ul style={{ margin: 0, padding: "0 0 0 16px", listStyleType: "disc" }}>
                        {unphased.map(item => (
                          <li key={item.id} style={{ fontSize: "13px", color: "#374151", lineHeight: 1.75 }}>
                            {item.description}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {toolItems.length > 0 && (
                    <p style={{ fontSize: "11px", color: "#9ca3af", marginTop: "10px", fontStyle: "italic" }}>
                      All necessary tools and equipment are included in the project cost.
                    </p>
                  )}
                </div>
              ) : (
                /* INTERNAL: Full table with material, labour, phase, duration */
                <div>
                  {[...phaseGroups, ...(unphased.length > 0 ? [{ phase: "Unassigned", items: unphased }] : [])].map(({ phase, items }) => (
                    <div key={phase} style={{ marginBottom: "16px" }}>
                      <div style={{ fontSize: "10px", fontWeight: 700, color: "#92400e", textTransform: "uppercase", letterSpacing: "0.07em", padding: "3px 8px", backgroundColor: "#fef3c7", borderRadius: "4px", display: "inline-block", marginBottom: "6px" }}>
                        Phase: {phase}
                      </div>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
                        <thead>
                          <tr style={{ backgroundColor: "#1f2937", color: "white" }}>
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
                              <td style={{ padding: "6px 8px", color: "#1f2937" }}>{item.description}</td>
                              <td style={{ padding: "6px 8px", textAlign: "center", color: "#6b7280" }}>{item.itemType}</td>
                              <td style={{ padding: "6px 8px", textAlign: "right", color: "#6b7280" }}>
                                {item.unitType === "per_m2" ? `${parseFloat(String(item.quantity)).toFixed(1)}` : "—"}
                              </td>
                              <td style={{ padding: "6px 8px", textAlign: "right", color: "#1d4ed8" }}>{formatCurrency(parseFloat(String(item.materialCost)))}</td>
                              <td style={{ padding: "6px 8px", textAlign: "right", color: "#15803d" }}>{formatCurrency(parseFloat(String(item.laborCost)))}</td>
                              <td style={{ padding: "6px 8px", textAlign: "right", fontWeight: 600 }}>{formatCurrency(parseFloat(String(item.totalCost)))}</td>
                              <td style={{ padding: "6px 8px", textAlign: "right", color: "#6b7280" }}>{parseFloat(String(item.durationDays)).toFixed(1)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
                  {toolItems.length > 0 && (
                    <div style={{ marginTop: "8px", padding: "8px 12px", backgroundColor: "#f3f4f6", borderRadius: "4px" }}>
                      <div style={{ fontSize: "10px", fontWeight: 700, color: "#6b7280", textTransform: "uppercase", marginBottom: "4px" }}>Tools (not priced)</div>
                      {toolItems.map(t => (
                        <div key={t.id} style={{ fontSize: "11px", color: "#9ca3af" }}>• {t.description}</div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── SECTION 3: PRICING SUMMARY ── */}
          <div style={{ marginBottom: "24px" }}>
            <div style={{ fontSize: "9px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "12px" }}>
              Section 3 — Pricing Summary
            </div>
            <div style={{ marginLeft: "auto", maxWidth: "300px" }}>
              <div style={{ border: "1px solid #e5e7eb", borderRadius: "8px", overflow: "hidden" }}>
                {/* Internal cost rows — only in internal mode */}
                {!isClient && (
                  <>
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "9px 16px", fontSize: "12px", backgroundColor: "#fef9f0", borderBottom: "1px solid #fde68a" }}>
                      <span style={{ color: "#92400e" }}>Raw Material Cost</span>
                      <span style={{ color: "#92400e", fontWeight: 600 }}>{formatCurrency(totalMat / diffFactor)}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "9px 16px", fontSize: "12px", backgroundColor: "#fef9f0", borderBottom: "1px solid #fde68a" }}>
                      <span style={{ color: "#92400e" }}>Raw Labour Cost</span>
                      <span style={{ color: "#92400e", fontWeight: 600 }}>{formatCurrency(totalLab / diffFactor)}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "9px 16px", fontSize: "12px", backgroundColor: "#fef9f0", borderBottom: "1px solid #fde68a" }}>
                      <span style={{ color: "#92400e" }}>After Difficulty (×{diffFactor})</span>
                      <span style={{ color: "#92400e", fontWeight: 600 }}>{formatCurrency(costAfterDiff)}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "9px 16px", fontSize: "12px", backgroundColor: "#fef9f0", borderBottom: "1px solid #fde68a" }}>
                      <span style={{ color: "#92400e" }}>After Profit (+{profitMargin}%)</span>
                      <span style={{ color: "#92400e", fontWeight: 600 }}>{formatCurrency(costAfterDiff * (1 + profitMargin / 100))}</span>
                    </div>
                    <div style={{ height: "1px", backgroundColor: "#f59e0b" }} />
                  </>
                )}

                {/* Client-visible rows */}
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 16px", fontSize: "13px", borderBottom: "1px solid #f3f4f6" }}>
                  <span style={{ color: "#374151" }}>Subtotal</span>
                  <span style={{ fontWeight: 600 }}>{formatCurrency(subtotal)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 16px", fontSize: "13px", borderBottom: "1px solid #f3f4f6" }}>
                  <span style={{ color: "#374151" }}>VAT (15%)</span>
                  <span style={{ fontWeight: 600 }}>{formatCurrency(vatAmount)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 16px", fontSize: "15px", fontWeight: 700, backgroundColor: "#1f2937", color: "white" }}>
                  <span>TOTAL DUE</span>
                  <span>{formatCurrency(finalPrice)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* ── TERMS (client version only) ── */}
          {isClient && (
            <div style={{ marginTop: "32px", padding: "14px 18px", backgroundColor: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: "9px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "8px" }}>
                Terms & Conditions
              </div>
              <div style={{ fontSize: "11px", color: "#6b7280", lineHeight: 1.8, display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 24px" }}>
                <div>• This quotation is valid for 30 days from issue date.</div>
                <div>• Prices are inclusive of VAT at 15%.</div>
                <div>• Works subject to site survey confirmation.</div>
                <div>• Payment terms: 50% on start, 50% on completion.</div>
                <div>• Any variation works will be quoted separately.</div>
                <div>• Client to ensure site access during working hours.</div>
              </div>
            </div>
          )}

          {/* ── FOOTER ── */}
          <div style={{ marginTop: "28px", paddingTop: "16px", borderTop: "1px solid #e5e7eb", display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div>
              <div style={{ fontSize: "11px", color: "#6b7280" }}>Authorised Signature</div>
              <div style={{ marginTop: "24px", width: "140px", borderTop: "1px solid #d1d5db" }} />
              <div style={{ fontSize: "10px", color: "#9ca3af", marginTop: "4px" }}>ProFactured Representative</div>
            </div>
            {isClient ? (
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "11px", color: "#6b7280" }}>Client Acceptance</div>
                <div style={{ marginTop: "24px", width: "140px", borderTop: "1px solid #d1d5db" }} />
                <div style={{ fontSize: "10px", color: "#9ca3af", marginTop: "4px" }}>Signature & Date</div>
              </div>
            ) : (
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "10px", color: "#ef4444", fontWeight: 700 }}>INTERNAL COPY — CONFIDENTIAL</div>
                <div style={{ fontSize: "10px", color: "#9ca3af", marginTop: "2px" }}>Not for client distribution</div>
              </div>
            )}
          </div>

          <div style={{ marginTop: "16px", textAlign: "center" }}>
            <p style={{ fontSize: "10px", color: "#d1d5db" }}>Generated by ProFactured · {new Date().toLocaleDateString()}</p>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          @page { size: A4; margin: 0; }
          body { margin: 0; }
          .print\\:hidden { display: none !important; }
          .print\\:shadow-none { box-shadow: none !important; }
          .print\\:bg-white { background-color: white !important; }
          .print\\:py-0 { padding-top: 0 !important; padding-bottom: 0 !important; }
        }
      `}</style>
    </>
  );
}
