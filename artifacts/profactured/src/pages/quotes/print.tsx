import { useGetQuote, getGetQuoteQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Printer, ArrowLeft } from "lucide-react";
import { useParams, Link } from "wouter";
import { formatCurrency, formatDate } from "@/lib/format";

const statusLabel: Record<string, string> = {
  draft: "DRAFT",
  sent: "SENT",
  accepted: "ACCEPTED",
  rejected: "REJECTED",
};

const statusColor: Record<string, string> = {
  draft: "#6b7280",
  sent: "#2563eb",
  accepted: "#16a34a",
  rejected: "#dc2626",
};

export default function QuotePrint() {
  const { id } = useParams<{ id: string }>();
  const quoteId = parseInt(id, 10);
  const { data: quote, isLoading } = useGetQuote(quoteId, {
    query: { enabled: !!quoteId, queryKey: getGetQuoteQueryKey(quoteId) }
  });

  const handlePrint = () => window.print();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-muted-foreground">Loading quote...</div>
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Quote not found.</p>
          <Link href="/quotes"><Button className="mt-4">Back to Quotes</Button></Link>
        </div>
      </div>
    );
  }

  const pricedItems = quote.items?.filter(i => i.itemType !== "Tool") ?? [];
  const toolItems = quote.items?.filter(i => i.itemType === "Tool") ?? [];

  const scopeText = quote.items && quote.items.length > 0
    ? `This quotation covers works for a ${parseFloat(String(quote.areaSqm)).toFixed(1)} m² ${quote.zone.toLowerCase()} area. Scope includes: ${pricedItems.map(i => i.description.toLowerCase()).join(", ")}.`
    : `This quotation covers ${quote.zone} waterproofing and construction works as per the client's requirements and site conditions.`;

  return (
    <>
      {/* Print controls - hidden on actual print */}
      <div className="print:hidden sticky top-0 z-10 bg-white border-b shadow-sm px-8 py-3 flex items-center gap-3">
        <Link href={`/quotes/${quote.id}`}>
          <Button variant="outline" size="sm"><ArrowLeft className="h-4 w-4 mr-1.5" />Back</Button>
        </Link>
        <div className="flex-1" />
        <Button onClick={handlePrint} size="sm">
          <Printer className="h-4 w-4 mr-1.5" />
          Export PDF / Print
        </Button>
      </div>

      {/* A4 document */}
      <div className="bg-gray-100 min-h-screen print:bg-white py-8 print:py-0">
        <div
          id="quote-document"
          className="bg-white mx-auto shadow-lg print:shadow-none"
          style={{ width: "210mm", minHeight: "297mm", padding: "20mm" }}
        >
          {/* Header */}
          <div className="flex items-start justify-between mb-8">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-orange-500 rounded flex items-center justify-center text-white font-black text-lg">P</div>
                <div>
                  <div className="text-xl font-bold text-gray-900">ProFactured</div>
                  <div className="text-xs text-gray-500">Construction Quotation System</div>
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-gray-900">{quote.quoteNumber}</div>
              <div className="text-sm text-gray-500 mt-1">Date: {formatDate(String(quote.createdAt))}</div>
              <div
                className="inline-block mt-2 px-3 py-0.5 rounded text-xs font-bold text-white"
                style={{ backgroundColor: statusColor[quote.status] ?? "#6b7280" }}
              >
                {statusLabel[quote.status] ?? quote.status.toUpperCase()}
              </div>
            </div>
          </div>

          <Separator className="mb-6" />

          {/* Client Info */}
          <div className="grid grid-cols-2 gap-8 mb-8">
            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Prepared For</div>
              <div className="text-lg font-bold text-gray-900">{quote.clientName}</div>
              <div className="text-sm text-gray-600 mt-1">Zone: {quote.zone}</div>
              <div className="text-sm text-gray-600">Area: {parseFloat(String(quote.areaSqm)).toFixed(1)} m²</div>
            </div>
            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Project Summary</div>
              <div className="text-sm text-gray-600 space-y-0.5">
                <div>Duration: <span className="font-medium">{parseFloat(String(quote.estimatedDays)).toFixed(1)} days</span></div>
                {parseFloat(String(quote.discountPercent)) > 0 && (
                  <div>Discount: <span className="font-medium">{parseFloat(String(quote.discountPercent))}%</span></div>
                )}
                {parseFloat(String(quote.difficultyFactor)) !== 1 && (
                  <div>Difficulty: <span className="font-medium">×{parseFloat(String(quote.difficultyFactor))}</span></div>
                )}
              </div>
            </div>
          </div>

          {/* Scope of Work */}
          <div className="mb-8 p-4 bg-gray-50 rounded-lg border border-gray-100">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Scope of Work</div>
            <p className="text-sm text-gray-700 leading-relaxed">{scopeText}</p>
            {quote.notes && (
              <p className="text-sm text-gray-500 mt-2 italic">{quote.notes}</p>
            )}
          </div>

          {/* Item Breakdown */}
          {pricedItems.length > 0 && (
            <div className="mb-8">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Item Breakdown</div>
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-gray-800 text-white">
                    <th className="text-left px-3 py-2 text-xs font-medium">#</th>
                    <th className="text-left px-3 py-2 text-xs font-medium">Description</th>
                    <th className="text-center px-3 py-2 text-xs font-medium">Unit</th>
                    <th className="text-right px-3 py-2 text-xs font-medium">Qty</th>
                    <th className="text-right px-3 py-2 text-xs font-medium">Material</th>
                    <th className="text-right px-3 py-2 text-xs font-medium">Labour</th>
                    <th className="text-right px-3 py-2 text-xs font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {pricedItems.map((item, i) => (
                    <tr key={item.id} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                      <td className="px-3 py-2 text-gray-500">{i + 1}</td>
                      <td className="px-3 py-2 text-gray-800">{item.description}</td>
                      <td className="px-3 py-2 text-center text-gray-500">{item.unitType === "per_m2" ? "/m²" : "Fixed"}</td>
                      <td className="px-3 py-2 text-right text-gray-600">{item.unitType === "per_m2" ? parseFloat(String(item.quantity)).toFixed(1) : "—"}</td>
                      <td className="px-3 py-2 text-right">{formatCurrency(parseFloat(String(item.materialCost)))}</td>
                      <td className="px-3 py-2 text-right">{formatCurrency(parseFloat(String(item.laborCost)))}</td>
                      <td className="px-3 py-2 text-right font-medium">{formatCurrency(parseFloat(String(item.totalCost)))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {toolItems.length > 0 && (
                <p className="text-xs text-gray-400 mt-2 italic">* {toolItems.length} tool item(s) are internal-use only and not priced in this quote.</p>
              )}
            </div>
          )}

          {/* Pricing Summary */}
          <div className="ml-auto" style={{ maxWidth: "280px" }}>
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="bg-gray-50 px-4 py-2">
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Price Breakdown</div>
              </div>
              <div className="divide-y divide-gray-100">
                <div className="flex justify-between px-4 py-2 text-sm">
                  <span className="text-gray-600">Material Cost</span>
                  <span>{formatCurrency(parseFloat(String(quote.totalMaterialCost)))}</span>
                </div>
                <div className="flex justify-between px-4 py-2 text-sm">
                  <span className="text-gray-600">Labour Cost</span>
                  <span>{formatCurrency(parseFloat(String(quote.totalLaborCost)))}</span>
                </div>
                {parseFloat(String(quote.discountPercent)) > 0 && (
                  <div className="flex justify-between px-4 py-2 text-sm text-green-700">
                    <span>Discount ({parseFloat(String(quote.discountPercent))}%)</span>
                    <span>— applied</span>
                  </div>
                )}
                <div className="flex justify-between px-4 py-2 text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span>{formatCurrency(parseFloat(String(quote.subtotal)))}</span>
                </div>
                <div className="flex justify-between px-4 py-2 text-sm">
                  <span className="text-gray-600">VAT (15%)</span>
                  <span>{formatCurrency(parseFloat(String(quote.vatAmount)))}</span>
                </div>
                <div className="flex justify-between px-4 py-4 font-bold text-base bg-gray-800 text-white">
                  <span>TOTAL</span>
                  <span>{formatCurrency(parseFloat(String(quote.finalPrice)))}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-12 pt-6 border-t border-gray-200 text-center">
            <p className="text-xs text-gray-400">This quotation is valid for 30 days from the date of issue. Prices are subject to VAT at 15%.</p>
            <p className="text-xs text-gray-400 mt-1">Generated by ProFactured · Construction Quotation System</p>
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
