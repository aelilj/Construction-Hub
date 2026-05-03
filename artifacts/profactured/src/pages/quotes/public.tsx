import { useEffect, useRef, useState } from "react";
import { useParams } from "wouter";
import { formatCurrency, formatDate } from "@/lib/format";

interface QuoteItem {
  id: number;
  description: string;
  unitType: string;
  itemType: string;
  phase: string | null;
  quantity: number;
  materialCost: number;
  laborCost: number;
  totalCost: number;
}

interface PublicQuote {
  id: number;
  quoteNumber: string;
  clientName: string;
  zone: string;
  areaSqm: number;
  status: string;
  notes: string | null;
  subtotal: number;
  vatAmount: number;
  finalPrice: number;
  estimatedDays: number;
  discountPercent: number;
  profitMargin: number;
  publicLinkId: string | null;
  acceptedAt: string | null;
  acceptedByName: string | null;
  signatureData: string | null;
  invoiceNumber: string | null;
  dueDate: string | null;
  createdAt: string;
  items: QuoteItem[];
}

interface Company {
  companyName: string;
  tagline: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  vatNumber: string | null;
  logoUrl: string | null;
  quoteValidityDays: number;
  paymentTerms: string;
  termsAndConditions: string;
}

type Tier = "basic" | "standard" | "premium";

const ADD_ONS = [
  { id: "extra-layer", label: "Extra waterproof protective layer", price: 500, description: "Additional membrane coat for maximum protection" },
  { id: "epoxy-finish", label: "Premium epoxy finish coating", price: 800, description: "High-gloss epoxy for superior surface durability" },
  { id: "crack-repair", label: "Crack repair & sealing treatment", price: 350, description: "Structural crack injection and surface sealing" },
];

function SignaturePad({ onSign, disabled }: { onSign: (data: string) => void; disabled: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const [hasSig, setHasSig] = useState(false);

  const getPos = (e: MouseEvent | TouchEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if ("touches" in e) {
      return { x: (e.touches[0].clientX - rect.left) * scaleX, y: (e.touches[0].clientY - rect.top) * scaleY };
    }
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  };

  const startDraw = (e: MouseEvent | TouchEvent) => {
    if (disabled) return;
    e.preventDefault();
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const pos = getPos(e, canvas);
    ctx.beginPath(); ctx.moveTo(pos.x, pos.y);
    isDrawing.current = true;
  };

  const draw = (e: MouseEvent | TouchEvent) => {
    if (!isDrawing.current || disabled) return;
    e.preventDefault();
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const pos = getPos(e, canvas);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = "#1e3a5f"; ctx.lineWidth = 2.5; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.stroke();
    setHasSig(true);
  };

  const endDraw = () => { isDrawing.current = false; };

  const clear = () => {
    canvasRef.current!.getContext("2d")!.clearRect(0, 0, 600, 180);
    setHasSig(false);
  };

  const submit = () => onSign(canvasRef.current!.toDataURL("image/png"));

  useEffect(() => {
    const canvas = canvasRef.current!;
    canvas.addEventListener("mousedown", startDraw);
    canvas.addEventListener("mousemove", draw);
    canvas.addEventListener("mouseup", endDraw);
    canvas.addEventListener("touchstart", startDraw, { passive: false });
    canvas.addEventListener("touchmove", draw, { passive: false });
    canvas.addEventListener("touchend", endDraw);
    return () => {
      canvas.removeEventListener("mousedown", startDraw);
      canvas.removeEventListener("mousemove", draw);
      canvas.removeEventListener("mouseup", endDraw);
      canvas.removeEventListener("touchstart", startDraw);
      canvas.removeEventListener("touchmove", draw);
      canvas.removeEventListener("touchend", endDraw);
    };
  }, [disabled]);

  return (
    <div className="space-y-3">
      <div className="border-2 border-dashed border-gray-300 rounded-xl overflow-hidden bg-white" style={{ cursor: disabled ? "default" : "crosshair" }}>
        <canvas ref={canvasRef} width={600} height={180} className="w-full h-36 touch-none" />
      </div>
      <p className="text-xs text-gray-400 text-center">Draw your signature above</p>
      <div className="flex gap-2">
        <button onClick={clear} disabled={disabled || !hasSig} className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-40 transition">Clear</button>
        <button onClick={submit} disabled={disabled || !hasSig} className="flex-1 py-2.5 bg-green-700 text-white rounded-lg text-sm font-bold hover:bg-green-800 disabled:opacity-40 transition shadow-md">✍️ Sign & Confirm</button>
      </div>
    </div>
  );
}

function TierCard({
  tier, label, tagline, features, price, recommended, selected, onSelect, disabled
}: {
  tier: Tier; label: string; tagline: string; features: string[]; price: number;
  recommended?: boolean; selected: boolean; onSelect: () => void; disabled: boolean;
}) {
  const colors: Record<Tier, { border: string; badge: string; button: string; bg: string }> = {
    basic:    { border: "border-gray-200", badge: "bg-gray-100 text-gray-600", button: "bg-gray-700 hover:bg-gray-800", bg: "bg-gray-50" },
    standard: { border: "border-orange-400", badge: "bg-orange-500 text-white", button: "bg-orange-600 hover:bg-orange-700", bg: "bg-orange-50" },
    premium:  { border: "border-yellow-500", badge: "bg-gradient-to-r from-yellow-500 to-amber-500 text-white", button: "bg-gradient-to-r from-yellow-600 to-amber-600 hover:from-yellow-700 hover:to-amber-700", bg: "bg-amber-50" },
  };
  const c = colors[tier];
  return (
    <div
      onClick={() => !disabled && onSelect()}
      className={`relative rounded-2xl border-2 p-5 cursor-pointer transition-all ${c.bg} ${selected ? `${c.border} shadow-lg ring-2 ring-offset-1 ${tier === "premium" ? "ring-yellow-400" : tier === "standard" ? "ring-orange-400" : "ring-gray-400"}` : "border-gray-200 hover:border-gray-300"} ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
    >
      {recommended && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <span className="bg-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow">⭐ RECOMMENDED</span>
        </div>
      )}
      <div className="flex items-start justify-between mb-3 mt-1">
        <div>
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${c.badge}`}>{label}</span>
          <p className="text-xs text-gray-500 mt-2">{tagline}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-black text-gray-800">{formatCurrency(price)}</p>
          <p className="text-xs text-gray-400">incl. VAT</p>
        </div>
      </div>
      <ul className="space-y-1.5 mb-4">
        {features.map(f => (
          <li key={f} className="flex items-center gap-2 text-xs text-gray-600">
            <span className={tier === "premium" ? "text-yellow-600" : tier === "standard" ? "text-orange-500" : "text-gray-400"}>✓</span>
            {f}
          </li>
        ))}
      </ul>
      <button
        onClick={e => { e.stopPropagation(); !disabled && onSelect(); }}
        disabled={disabled}
        className={`w-full py-2.5 rounded-xl text-white text-sm font-bold transition shadow ${c.button} ${selected ? "opacity-100" : "opacity-80"}`}
      >
        {selected ? "✓ Selected" : "Select"}
      </button>
    </div>
  );
}

export default function PublicQuotePage() {
  const { publicLinkId } = useParams<{ publicLinkId: string }>();
  const [data, setData] = useState<{ quote: PublicQuote; company: Company } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [selectedTier, setSelectedTier] = useState<Tier>("standard");
  const [selectedAddOns, setSelectedAddOns] = useState<Set<string>>(new Set());
  const [agreed, setAgreed] = useState(false);
  const [signerName, setSignerName] = useState("");
  const [nameError, setNameError] = useState("");
  const [sigSectionOpen, setSigSectionOpen] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [acceptedName, setAcceptedName] = useState("");

  useEffect(() => {
    if (!publicLinkId) return;
    fetch(`/api/public/quotes/${publicLinkId}`)
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => {
        setData(d);
        if (d.quote.acceptedAt) { setAccepted(true); setAcceptedName(d.quote.acceptedByName ?? ""); }
        fetch(`/api/public/quotes/${publicLinkId}/view`, { method: "POST" }).catch(() => {});
      })
      .catch(() => setError("This quote link is invalid or has expired."))
      .finally(() => setLoading(false));
  }, [publicLinkId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-500 text-sm">Loading your quotation...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="text-5xl mb-4">🔒</div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">Quote Not Available</h1>
          <p className="text-gray-500 text-sm">{error ?? "This quote link is invalid or has expired."}</p>
        </div>
      </div>
    );
  }

  const { quote, company } = data;
  const isInvoice = !!quote.invoiceNumber;

  const basePrice = parseFloat(String(quote.finalPrice));
  const tierPrices: Record<Tier, number> = {
    basic:    Math.round(basePrice * 0.82 / 10) * 10,
    standard: basePrice,
    premium:  Math.round(basePrice * 1.28 / 10) * 10,
  };

  const addOnTotal = [...selectedAddOns].reduce((s, id) => s + (ADD_ONS.find(a => a.id === id)?.price ?? 0), 0);
  const currentTierPrice = tierPrices[selectedTier];
  const grandTotal = currentTierPrice + addOnTotal;

  const phaseGroups: Record<string, QuoteItem[]> = {};
  quote.items.filter(i => i.itemType !== "Tool").forEach(item => {
    const ph = item.phase ?? "General";
    if (!phaseGroups[ph]) phaseGroups[ph] = [];
    phaseGroups[ph].push(item);
  });

  const phaseIcons: Record<string, string> = {
    Preparation: "🔧",
    Waterproofing: "💧",
    Protection: "🛡️",
    Finishing: "✨",
    General: "📋",
  };

  const toggleAddOn = (id: string) => {
    setSelectedAddOns(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleSign = async (signatureData: string) => {
    if (!signerName.trim()) { setNameError("Please enter your full name."); return; }
    if (!agreed) { setNameError("Please agree to the terms first."); return; }
    setNameError("");
    setAccepting(true);
    try {
      const r = await fetch(`/api/public/quotes/${publicLinkId}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          acceptedByName: signerName.trim(),
          signatureData,
          selectedTier,
          selectedTierPrice: currentTierPrice,
          finalAcceptedAmount: grandTotal,
        }),
      });
      if (r.ok) {
        setAccepted(true);
        setAcceptedName(signerName.trim());
        setSigSectionOpen(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        alert("Failed to accept the quote. Please try again.");
      }
    } finally {
      setAccepting(false);
    }
  };

  const whatsAppContact = () => {
    const num = company.phone?.replace(/\D/g, "");
    if (num) window.open(`https://wa.me/${num}?text=${encodeURIComponent("Hello, I have a question about my quotation " + quote.quoteNumber)}`, "_blank");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 to-gray-200 py-6 px-3">
      <div className="max-w-xl mx-auto space-y-4">

        {/* ── HEADER ── */}
        <div className="bg-white rounded-3xl overflow-hidden shadow-xl">
          <div className="bg-gradient-to-br from-orange-600 via-orange-500 to-amber-500 px-7 py-7 text-white relative overflow-hidden">
            <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(circle at 80% 20%, white 0%, transparent 60%)" }} />
            <div className="relative">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  {company.logoUrl ? (
                    <img src={company.logoUrl} alt={company.companyName} className="h-10 w-auto mb-3 brightness-0 invert object-contain" />
                  ) : (
                    <div className="font-black text-2xl tracking-tight">{company.companyName}</div>
                  )}
                  <p className="text-orange-100 text-sm mt-1 leading-relaxed">
                    {company.tagline || "Professional Construction & Waterproofing Solutions"}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs text-orange-200 uppercase tracking-widest font-medium">
                    {isInvoice ? "Invoice" : "Quotation"}
                  </div>
                  <div className="text-xl font-mono font-black mt-0.5">
                    {isInvoice ? quote.invoiceNumber : quote.quoteNumber}
                  </div>
                </div>
              </div>

              {/* Client & date row */}
              <div className="mt-5 grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-orange-200 uppercase tracking-wider">Prepared for</p>
                  <p className="font-bold text-lg mt-0.5">{quote.clientName}</p>
                  <p className="text-orange-100 text-sm">{quote.zone} · {parseFloat(String(quote.areaSqm)).toFixed(1)} m²</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-orange-200 uppercase tracking-wider">Date</p>
                  <p className="font-medium mt-0.5">{formatDate(quote.createdAt)}</p>
                  {!isInvoice && (
                    <p className="text-orange-100 text-xs mt-0.5">Valid for {company.quoteValidityDays} days</p>
                  )}
                  {isInvoice && quote.dueDate && (
                    <p className="text-red-200 text-xs mt-0.5 font-medium">Due: {formatDate(quote.dueDate)}</p>
                  )}
                </div>
              </div>

              {/* Contact row */}
              {(company.phone || company.email || company.address) && (
                <div className="mt-4 flex flex-wrap gap-3 text-xs text-orange-100">
                  {company.phone && <span>📞 {company.phone}</span>}
                  {company.email && <span>✉️ {company.email}</span>}
                  {company.address && <span>📍 {company.address}</span>}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── ACCEPTED BANNER ── */}
        {accepted && (
          <div className="bg-green-600 rounded-2xl shadow-lg text-white p-6 text-center">
            <div className="text-4xl mb-2">🎉</div>
            <h3 className="text-xl font-black">Quote Accepted!</h3>
            <p className="text-green-100 text-sm mt-1">Signed by <strong>{acceptedName}</strong></p>
            <p className="text-green-100 text-sm mt-3">Our team will contact you shortly to schedule the work. Thank you for choosing us!</p>
          </div>
        )}

        {/* ── URGENCY BANNER ── */}
        {!accepted && !isInvoice && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl px-5 py-3 flex items-center gap-3">
            <span className="text-xl">⏳</span>
            <p className="text-sm text-amber-800 font-medium">
              This quotation is valid for a limited time. Prices and availability may change after expiration.
            </p>
          </div>
        )}

        {/* ── PRICE EMPHASIS (DOMINANT) ── */}
        <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-3xl shadow-xl overflow-hidden">
          <div className="px-7 py-6 text-center">
            <p className="text-gray-400 text-xs uppercase tracking-widest font-medium mb-1">TOTAL AMOUNT</p>
            <div className="text-5xl font-black text-white my-3" style={{ fontVariantNumeric: "tabular-nums" }}>
              {formatCurrency(grandTotal)}
            </div>
            <div className="flex items-center justify-center gap-2 text-gray-400 text-xs">
              <span className="bg-green-800 text-green-300 px-2 py-0.5 rounded-full font-medium">VAT 15% Included</span>
              <span>·</span>
              <span>Saudi Riyals (﷼ SAR)</span>
            </div>
            {addOnTotal > 0 && (
              <p className="text-amber-400 text-xs mt-2 font-medium">Includes {formatCurrency(addOnTotal)} in selected upgrades</p>
            )}
          </div>
          <div className="grid grid-cols-3 divide-x divide-gray-700 border-t border-gray-700 text-center text-sm">
            <div className="py-3">
              <p className="text-gray-400 text-xs">Subtotal</p>
              <p className="text-white font-semibold">{formatCurrency(parseFloat(String(quote.subtotal)))}</p>
            </div>
            <div className="py-3">
              <p className="text-gray-400 text-xs">VAT (15%)</p>
              <p className="text-white font-semibold">{formatCurrency(parseFloat(String(quote.vatAmount)))}</p>
            </div>
            <div className="py-3">
              <p className="text-gray-400 text-xs">Duration</p>
              <p className="text-white font-semibold">{parseFloat(String(quote.estimatedDays)).toFixed(0)} days</p>
            </div>
          </div>
        </div>

        {/* ── 3-TIER PRICING ── */}
        {!isInvoice && (
          <div className="bg-white rounded-3xl shadow-md p-6">
            <h2 className="font-black text-gray-800 text-xl mb-1">Choose Your Package</h2>
            <p className="text-sm text-gray-500 mb-5">Select the level of service that best fits your project needs.</p>
            <div className="space-y-4">
              <TierCard
                tier="basic"
                label="🟢 BASIC"
                tagline="Cost-effective solution for standard requirements"
                price={tierPrices.basic}
                selected={selectedTier === "basic"}
                onSelect={() => setSelectedTier("basic")}
                disabled={accepted}
                features={[
                  "Basic surface preparation",
                  "Standard waterproofing application",
                  "Standard warranty coverage",
                  "Site cleanup included",
                ]}
              />
              <TierCard
                tier="standard"
                label="🟡 STANDARD"
                tagline="Best balance of quality and durability"
                price={tierPrices.standard}
                recommended
                selected={selectedTier === "standard"}
                onSelect={() => setSelectedTier("standard")}
                disabled={accepted}
                features={[
                  "Full surface preparation & priming",
                  "High-quality waterproofing membrane",
                  "Protective coating layer",
                  "Standard warranty included",
                  "Progress photo documentation",
                ]}
              />
              <TierCard
                tier="premium"
                label="🔴 PREMIUM"
                tagline="Maximum durability and long-term protection"
                price={tierPrices.premium}
                selected={selectedTier === "premium"}
                onSelect={() => setSelectedTier("premium")}
                disabled={accepted}
                features={[
                  "Deep surface preparation & sealing",
                  "Premium-grade waterproofing materials",
                  "Double protective layer application",
                  "Premium finishing coat",
                  "Extended warranty coverage",
                  "Full before & after documentation",
                ]}
              />
            </div>
          </div>
        )}

        {/* ── ADD-ONS / UPSELL ── */}
        {!isInvoice && !accepted && (
          <div className="bg-white rounded-3xl shadow-md p-6">
            <h2 className="font-black text-gray-800 text-xl mb-1">Optional Upgrades</h2>
            <p className="text-sm text-gray-500 mb-4">Enhance your project with these popular add-ons.</p>
            <div className="space-y-3">
              {ADD_ONS.map(addon => {
                const checked = selectedAddOns.has(addon.id);
                return (
                  <label
                    key={addon.id}
                    className={`flex items-start gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all ${checked ? "border-orange-400 bg-orange-50" : "border-gray-100 bg-gray-50 hover:border-gray-200"}`}
                  >
                    <input type="checkbox" className="mt-0.5 accent-orange-600 w-4 h-4 shrink-0" checked={checked} onChange={() => toggleAddOn(addon.id)} />
                    <div className="flex-1">
                      <p className="font-semibold text-sm text-gray-800">{addon.label}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{addon.description}</p>
                    </div>
                    <span className={`text-sm font-bold shrink-0 ${checked ? "text-orange-600" : "text-gray-600"}`}>+{formatCurrency(addon.price)}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* ── WHY CHOOSE US ── */}
        <div className="bg-white rounded-3xl shadow-md p-6">
          <h2 className="font-black text-gray-800 text-xl mb-4">Why Choose Us</h2>
          <div className="space-y-3">
            {[
              ["🏆", "Professional execution with high-quality materials", "We use only certified, tested products from trusted suppliers."],
              ["👷", "Experienced waterproofing & epoxy specialists", "Our team has completed 500+ projects across Saudi Arabia."],
              ["🛡️", "Warranty provided on all major works", "We stand behind our work with written warranty coverage."],
              ["⏱️", "Clean and timely delivery", "We respect your schedule and keep the site clean throughout."],
              ["📋", "Transparent pricing with no hidden costs", "The price you see is exactly what you pay — nothing more."],
            ].map(([icon, title, desc]) => (
              <div key={title} className="flex gap-3">
                <span className="text-xl w-8 shrink-0 text-center">{icon}</span>
                <div>
                  <p className="font-semibold text-sm text-gray-800">{title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── SCOPE OF WORK ── */}
        {Object.keys(phaseGroups).length > 0 && (
          <div className="bg-white rounded-3xl shadow-md p-6">
            <h2 className="font-black text-gray-800 text-xl mb-4">Scope of Work</h2>
            <div className="space-y-5">
              {Object.entries(phaseGroups).map(([phase, items]) => (
                <div key={phase}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-base">{phaseIcons[phase] ?? "📌"}</span>
                    <h3 className="font-bold text-sm text-gray-700 uppercase tracking-wide">{phase}</h3>
                  </div>
                  <ul className="space-y-1.5 pl-7">
                    {items.map(item => (
                      <li key={item.id} className="flex items-start gap-2 text-sm text-gray-600">
                        <span className="text-orange-400 mt-0.5 shrink-0">•</span>
                        <span>
                          {item.description}
                          {item.unitType === "per_m2" && (
                            <span className="text-xs text-gray-400 ml-1.5">({parseFloat(String(item.quantity)).toFixed(1)} m²)</span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Notes */}
        {quote.notes && (
          <div className="bg-white rounded-3xl shadow-md p-6">
            <h2 className="font-black text-gray-800 text-lg mb-3">Additional Notes</h2>
            <p className="text-sm text-gray-600 whitespace-pre-line leading-relaxed">{quote.notes}</p>
          </div>
        )}

        {/* Terms */}
        {company.paymentTerms && (
          <div className="bg-white rounded-3xl shadow-md p-6">
            <h2 className="font-black text-gray-800 text-lg mb-3">Payment Terms</h2>
            <p className="text-sm text-gray-600 whitespace-pre-line">{company.paymentTerms}</p>
          </div>
        )}

        {/* ── ACCEPTANCE SECTION ── */}
        {!isInvoice && (
          <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
            {accepted ? (
              <div className="p-8 text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-3xl">✅</span>
                </div>
                <h3 className="text-xl font-black text-green-700">Quotation Accepted</h3>
                <p className="text-gray-500 text-sm mt-2">Signed by <strong>{acceptedName}</strong></p>
                <p className="text-gray-400 text-sm mt-4 leading-relaxed">
                  Thank you! Our project team will reach out within 24 hours to confirm the schedule.
                </p>
              </div>
            ) : (
              <div>
                {/* CTA Header */}
                <div className="bg-gradient-to-r from-green-700 to-green-600 px-7 py-5 text-white">
                  <h2 className="font-black text-xl">Accept This Quotation</h2>
                  <p className="text-green-100 text-sm mt-1">
                    You've selected: <strong>{selectedTier === "basic" ? "🟢 Basic" : selectedTier === "premium" ? "🔴 Premium" : "🟡 Standard"}</strong> package — <strong>{formatCurrency(grandTotal)}</strong>
                  </p>
                </div>

                <div className="p-6 space-y-4">
                  {!sigSectionOpen ? (
                    <div className="space-y-4">
                      <p className="text-sm text-gray-600">
                        By accepting this quotation, you confirm that you have reviewed the scope of work, pricing, and terms above.
                      </p>
                      <button
                        onClick={() => setSigSectionOpen(true)}
                        className="w-full py-4 bg-green-700 text-white rounded-2xl font-black text-base hover:bg-green-800 transition shadow-lg active:scale-95"
                      >
                        ✍️ Accept Quotation — {formatCurrency(grandTotal)}
                      </button>
                      <p className="text-xs text-gray-400 text-center">Your digital signature will serve as legal confirmation</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5">
                          Full Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={signerName}
                          onChange={e => { setSignerName(e.target.value); setNameError(""); }}
                          placeholder="Enter your full name"
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        />
                        {nameError && <p className="text-red-500 text-xs mt-1.5">{nameError}</p>}
                      </div>

                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5">Signature</label>
                        <SignaturePad onSign={handleSign} disabled={accepting || !agreed} />
                      </div>

                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={agreed}
                          onChange={e => setAgreed(e.target.checked)}
                          className="mt-0.5 accent-green-600 w-4 h-4 shrink-0"
                        />
                        <span className="text-xs text-gray-600">
                          I have reviewed the scope of work and pricing. I agree to the terms and conditions and accept this quotation for{" "}
                          <strong>{formatCurrency(grandTotal)}</strong> ({selectedTier} package).
                        </span>
                      </label>

                      <button
                        onClick={() => setSigSectionOpen(false)}
                        className="w-full py-2.5 border border-gray-200 rounded-xl text-sm text-gray-500 hover:bg-gray-50 transition"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── WHATSAPP SUPPORT ── */}
        {company.phone && (
          <div className="bg-green-700 rounded-3xl shadow-lg p-5 flex items-center justify-between gap-4">
            <div>
              <p className="font-bold text-white text-sm">Need changes or have questions?</p>
              <p className="text-green-200 text-xs mt-0.5">Contact us instantly via WhatsApp</p>
            </div>
            <button
              onClick={whatsAppContact}
              className="shrink-0 bg-white text-green-700 font-bold text-sm px-5 py-2.5 rounded-2xl hover:bg-green-50 transition shadow active:scale-95"
            >
              💬 Chat Now
            </button>
          </div>
        )}

        {/* Footer */}
        <div className="text-center text-xs text-gray-400 pb-4 space-y-1">
          {company.vatNumber && <p>VAT Registration No: {company.vatNumber}</p>}
          <p>{company.companyName} · Powered by ProFactured</p>
        </div>
      </div>
    </div>
  );
}
