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

function SignaturePad({ onSign, disabled }: { onSign: (data: string) => void; disabled: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const [hasSig, setHasSig] = useState(false);

  const getPos = (e: MouseEvent | TouchEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if ("touches" in e) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDraw = (e: MouseEvent | TouchEvent) => {
    if (disabled) return;
    e.preventDefault();
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const pos = getPos(e, canvas);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    isDrawing.current = true;
  };

  const draw = (e: MouseEvent | TouchEvent) => {
    if (!isDrawing.current || disabled) return;
    e.preventDefault();
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const pos = getPos(e, canvas);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = "#1e3a5f";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    setHasSig(true);
  };

  const endDraw = () => { isDrawing.current = false; };

  const clear = () => {
    const canvas = canvasRef.current!;
    canvas.getContext("2d")!.clearRect(0, 0, canvas.width, canvas.height);
    setHasSig(false);
  };

  const submit = () => {
    const canvas = canvasRef.current!;
    onSign(canvas.toDataURL("image/png"));
  };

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
      <div className="border-2 border-dashed border-gray-300 rounded-lg overflow-hidden bg-white" style={{ cursor: disabled ? "default" : "crosshair" }}>
        <canvas ref={canvasRef} width={600} height={180} className="w-full h-40 touch-none" />
      </div>
      <p className="text-xs text-gray-500 text-center">Draw your signature above using mouse or touch</p>
      <div className="flex gap-2">
        <button
          onClick={clear}
          disabled={disabled || !hasSig}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          Clear
        </button>
        <button
          onClick={submit}
          disabled={disabled || !hasSig}
          className="flex-1 px-4 py-2 bg-green-700 text-white rounded-md text-sm font-semibold hover:bg-green-800 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          Sign & Accept Quote
        </button>
      </div>
    </div>
  );
}

export default function PublicQuotePage() {
  const { publicLinkId } = useParams<{ publicLinkId: string }>();
  const [data, setData] = useState<{ quote: PublicQuote; company: Company } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [signerName, setSignerName] = useState("");
  const [nameError, setNameError] = useState("");
  const [sigSectionOpen, setSigSectionOpen] = useState(false);

  useEffect(() => {
    if (!publicLinkId) return;
    fetch(`/api/public/quotes/${publicLinkId}`)
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => {
        setData(d);
        if (d.quote.acceptedAt) setAccepted(true);
        fetch(`/api/public/quotes/${publicLinkId}/view`, { method: "POST" }).catch(() => {});
      })
      .catch(() => setError("This quote link is invalid or has expired."))
      .finally(() => setLoading(false));
  }, [publicLinkId]);

  const handleSign = async (signatureData: string) => {
    if (!signerName.trim()) { setNameError("Please enter your full name to accept."); return; }
    setNameError("");
    setAccepting(true);
    try {
      const r = await fetch(`/api/public/quotes/${publicLinkId}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acceptedByName: signerName.trim(), signatureData }),
      });
      if (r.ok) {
        setAccepted(true);
        setSigSectionOpen(false);
        setData(prev => prev ? {
          ...prev,
          quote: { ...prev.quote, status: "accepted", acceptedAt: new Date().toISOString(), acceptedByName: signerName.trim() }
        } : prev);
      } else {
        alert("Failed to accept the quote. Please try again.");
      }
    } finally {
      setAccepting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500 text-sm">Loading quote...</div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="text-4xl mb-4">🔒</div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">Quote Not Found</h1>
          <p className="text-gray-500 text-sm">{error ?? "This quote link is invalid or has expired."}</p>
        </div>
      </div>
    );
  }

  const { quote, company } = data;
  const isInvoice = !!quote.invoiceNumber;
  const docTitle = isInvoice ? "Invoice" : "Quotation";
  const docNumber = isInvoice ? quote.invoiceNumber! : quote.quoteNumber;

  const statusBg: Record<string, string> = {
    draft: "bg-gray-100 text-gray-700",
    sent: "bg-blue-100 text-blue-700",
    accepted: "bg-green-100 text-green-700",
    rejected: "bg-red-100 text-red-700",
  };

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-4">

        {/* Header Card */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-orange-600 to-orange-500 px-8 py-6 text-white">
            <div className="flex items-start justify-between gap-4">
              <div>
                {company.logoUrl && (
                  <img src={company.logoUrl} alt={company.companyName} className="h-10 w-auto mb-3 brightness-0 invert" />
                )}
                <h1 className="text-2xl font-black">{company.companyName}</h1>
                {company.tagline && <p className="text-orange-100 text-sm mt-0.5">{company.tagline}</p>}
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs text-orange-200 uppercase tracking-wider">{docTitle}</div>
                <div className="text-xl font-mono font-bold mt-0.5">{docNumber}</div>
                <div className={`mt-2 inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${statusBg[quote.status] ?? "bg-gray-100 text-gray-700"}`}>
                  {quote.status.toUpperCase()}
                </div>
              </div>
            </div>
          </div>

          <div className="px-8 py-5 border-b border-gray-100">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Prepared For</p>
                <p className="font-semibold text-gray-800 text-base">{quote.clientName}</p>
                <p className="text-gray-500 mt-0.5">{quote.zone} · {parseFloat(String(quote.areaSqm)).toFixed(1)} m²</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Date</p>
                <p className="font-medium text-gray-700">{formatDate(quote.createdAt)}</p>
                {isInvoice && quote.dueDate && (
                  <p className="text-xs text-red-600 mt-1">Due: {formatDate(quote.dueDate)}</p>
                )}
                {!isInvoice && (
                  <p className="text-xs text-gray-500 mt-1">Valid for {company.quoteValidityDays} days</p>
                )}
              </div>
            </div>
            {company.phone || company.email ? (
              <div className="flex gap-4 mt-3 text-xs text-gray-500">
                {company.phone && <span>📞 {company.phone}</span>}
                {company.email && <span>✉️ {company.email}</span>}
                {company.address && <span>📍 {company.address}</span>}
              </div>
            ) : null}
          </div>
        </div>

        {/* Cost Summary */}
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="font-bold text-gray-800 text-lg mb-4">Price Summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between py-1">
              <span className="text-gray-600">Subtotal (before VAT)</span>
              <span className="font-medium">{formatCurrency(parseFloat(String(quote.subtotal)))}</span>
            </div>
            {parseFloat(String(quote.discountPercent)) > 0 && (
              <div className="flex justify-between py-1 text-green-700">
                <span>Discount ({parseFloat(String(quote.discountPercent))}%)</span>
                <span>Applied</span>
              </div>
            )}
            <div className="flex justify-between py-1">
              <span className="text-gray-600">VAT (15%)</span>
              <span className="font-medium">{formatCurrency(parseFloat(String(quote.vatAmount)))}</span>
            </div>
            <div className="flex justify-between py-3 border-t-2 border-orange-600 text-lg font-bold text-orange-700">
              <span>Total {isInvoice ? "Due" : "Price"}</span>
              <span>{formatCurrency(parseFloat(String(quote.finalPrice)))}</span>
            </div>
            <p className="text-xs text-gray-400 text-right">All prices in Saudi Riyals (﷼ SAR) including VAT</p>
          </div>
          {quote.estimatedDays > 0 && (
            <div className="mt-4 bg-blue-50 rounded-lg p-3 text-sm">
              <span className="text-blue-700 font-medium">⏱ Estimated Duration:</span>
              <span className="text-blue-600 ml-2">{parseFloat(String(quote.estimatedDays)).toFixed(0)} working days</span>
            </div>
          )}
        </div>

        {/* Scope of Work */}
        {quote.items.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm p-6">
            <h2 className="font-bold text-gray-800 text-lg mb-4">Scope of Work</h2>
            <div className="space-y-2">
              {quote.items.filter(i => i.itemType !== "Tool").map((item, idx) => (
                <div key={item.id} className="flex items-start gap-3 py-2 border-b border-gray-50 last:border-0">
                  <span className="text-xs text-gray-400 font-mono mt-0.5 w-5 shrink-0">{idx + 1}.</span>
                  <div className="flex-1">
                    <p className="text-sm text-gray-700">{item.description}</p>
                    {item.phase && <span className="text-xs text-blue-600 mt-0.5">{item.phase}</span>}
                  </div>
                  {item.unitType === "per_m2" && (
                    <span className="text-xs text-gray-400 shrink-0">{parseFloat(String(item.quantity)).toFixed(1)} m²</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Notes */}
        {quote.notes && (
          <div className="bg-white rounded-2xl shadow-sm p-6">
            <h2 className="font-bold text-gray-800 text-lg mb-3">Notes</h2>
            <p className="text-sm text-gray-600 whitespace-pre-line">{quote.notes}</p>
          </div>
        )}

        {/* Terms */}
        {company.paymentTerms && (
          <div className="bg-white rounded-2xl shadow-sm p-6">
            <h2 className="font-bold text-gray-800 text-lg mb-3">Payment Terms</h2>
            <p className="text-sm text-gray-600 whitespace-pre-line">{company.paymentTerms}</p>
          </div>
        )}
        {company.termsAndConditions && (
          <div className="bg-white rounded-2xl shadow-sm p-6">
            <h2 className="font-bold text-gray-800 text-lg mb-3">Terms & Conditions</h2>
            <p className="text-sm text-gray-600 whitespace-pre-line">{company.termsAndConditions}</p>
          </div>
        )}

        {/* Acceptance Section */}
        {!isInvoice && (
          <div className="bg-white rounded-2xl shadow-sm p-6">
            {accepted ? (
              <div className="text-center py-4">
                <div className="text-5xl mb-3">✅</div>
                <h3 className="text-xl font-bold text-green-700">Quote Accepted</h3>
                {quote.acceptedByName && (
                  <p className="text-gray-600 text-sm mt-2">Signed by <strong>{quote.acceptedByName}</strong></p>
                )}
                {quote.acceptedAt && (
                  <p className="text-gray-500 text-xs mt-1">{formatDate(quote.acceptedAt)}</p>
                )}
                <p className="text-gray-500 text-sm mt-4">
                  Thank you! Our team will be in touch to schedule the work.
                </p>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-bold text-gray-800 text-lg">Accept This Quote</h2>
                  {!sigSectionOpen && (
                    <button
                      onClick={() => setSigSectionOpen(true)}
                      className="px-5 py-2 bg-green-700 text-white rounded-lg text-sm font-semibold hover:bg-green-800 transition"
                    >
                      ✍️ Sign & Accept
                    </button>
                  )}
                </div>
                {sigSectionOpen && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={signerName}
                        onChange={e => { setSignerName(e.target.value); setNameError(""); }}
                        placeholder="Enter your full name"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                      {nameError && <p className="text-red-500 text-xs mt-1">{nameError}</p>}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Signature</label>
                      <SignaturePad onSign={handleSign} disabled={accepting} />
                    </div>
                  </div>
                )}
                {!sigSectionOpen && (
                  <p className="text-sm text-gray-500">
                    By accepting this quote you agree to the terms and conditions above.
                    Your digital signature will serve as confirmation of acceptance.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* VAT Number */}
        {company.vatNumber && (
          <div className="text-center text-xs text-gray-400 pb-4">
            VAT Registration No: {company.vatNumber}
          </div>
        )}
      </div>
    </div>
  );
}
