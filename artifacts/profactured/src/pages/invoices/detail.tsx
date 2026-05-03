import { useEffect, useState } from "react";
import { useParams, Link } from "wouter";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Share2, CheckCircle, FileText, Printer, DollarSign } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";

interface InvoiceDetail {
  id: number;
  quoteNumber: string;
  invoiceNumber: string;
  clientName: string;
  zone: string;
  areaSqm: number;
  finalPrice: number;
  subtotal: number;
  vatAmount: number;
  totalMaterialCost: number;
  totalLaborCost: number;
  paymentStatus: string;
  paymentAmountRequested: number | null;
  paymentRequestedAt: string | null;
  dueDate: string | null;
  acceptedAt: string | null;
  acceptedByName: string | null;
  createdAt: string;
  publicLinkId: string | null;
  notes: string | null;
  items: Array<{
    id: number;
    description: string;
    itemType: string;
    phase: string | null;
    unitType: string;
    quantity: number;
    totalCost: number;
  }>;
}

const PAYMENT_STATUS_OPTIONS = [
  { value: "none",    label: "Unpaid" },
  { value: "pending", label: "Payment Requested" },
  { value: "partial", label: "Partially Paid" },
  { value: "paid",    label: "Fully Paid" },
];

export default function InvoiceDetail() {
  const { id } = useParams<{ id: string }>();
  const quoteId = parseInt(id, 10);
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentType, setPaymentType] = useState<"full" | "deposit">("full");
  const [depositPct, setDepositPct] = useState("30");
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const load = () => {
    fetch(`/api/quotes/${quoteId}`)
      .then(r => r.json())
      .then(q => setInvoice({
        id: q.id,
        quoteNumber: q.quoteNumber,
        invoiceNumber: q.invoiceNumber,
        clientName: q.clientName,
        zone: q.zone,
        areaSqm: parseFloat(q.areaSqm),
        finalPrice: parseFloat(q.finalPrice),
        subtotal: parseFloat(q.subtotal),
        vatAmount: parseFloat(q.vatAmount),
        totalMaterialCost: parseFloat(q.totalMaterialCost),
        totalLaborCost: parseFloat(q.totalLaborCost),
        paymentStatus: q.paymentStatus ?? "none",
        paymentAmountRequested: q.paymentAmountRequested ? parseFloat(q.paymentAmountRequested) : null,
        paymentRequestedAt: q.paymentRequestedAt,
        dueDate: q.dueDate,
        acceptedAt: q.acceptedAt,
        acceptedByName: q.acceptedByName,
        createdAt: q.createdAt,
        publicLinkId: q.publicLinkId,
        notes: q.notes,
        items: (q.items ?? []).filter((i: any) => i.itemType !== "Tool"),
      }))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [quoteId]);

  const handlePaymentStatusChange = async (status: string) => {
    setSaving(true);
    try {
      await fetch(`/api/quotes/${quoteId}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus: status }),
      });
      setInvoice(prev => prev ? { ...prev, paymentStatus: status } : prev);
      toast({ title: `Payment status updated to ${PAYMENT_STATUS_OPTIONS.find(o => o.value === status)?.label}` });
    } catch { toast({ title: "Failed to update", variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleRequestPayment = async () => {
    if (!invoice) return;
    const amount = paymentType === "full" ? invoice.finalPrice : invoice.finalPrice * (parseFloat(depositPct) / 100);
    setSaving(true);
    try {
      const msg = encodeURIComponent(
        `Hello 👋\n\nYour invoice ${invoice.invoiceNumber} for ${invoice.clientName} is ready.\n\nAmount ${paymentType === "deposit" ? `(${depositPct}% deposit)` : "(full payment)"}: ${formatCurrency(amount)}\n\nPlease arrange payment at your earliest convenience.`
      );
      await fetch(`/api/quotes/${quoteId}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus: "pending", paymentAmountRequested: amount }),
      });
      setInvoice(prev => prev ? { ...prev, paymentStatus: "pending", paymentAmountRequested: amount } : prev);
      setPaymentOpen(false);
      window.open(`https://wa.me/?text=${msg}`, "_blank");
      toast({ title: "Payment request sent via WhatsApp" });
    } catch { toast({ title: "Failed", variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleMarkPaid = async () => {
    if (!invoice) return;
    // Already partial → next click means full balance received
    if (invoice.paymentStatus === "partial") {
      await handlePaymentStatusChange("paid");
      return;
    }
    // If a specific partial amount was requested, mark as partial; otherwise fully paid
    const isPartial =
      invoice.paymentAmountRequested != null &&
      invoice.paymentAmountRequested < invoice.finalPrice;
    await handlePaymentStatusChange(isPartial ? "partial" : "paid");
  };

  const handleWhatsApp = () => {
    if (!invoice?.publicLinkId) return;
    const msg = encodeURIComponent(`Hello 👋\n\nPlease find your invoice:\n${window.location.origin}/q/${invoice.publicLinkId}`);
    window.open(`https://wa.me/?text=${msg}`, "_blank");
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex-1 p-8 pt-6 space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-64 w-full" />
        </div>
      </AppLayout>
    );
  }

  if (!invoice?.invoiceNumber) {
    return (
      <AppLayout>
        <div className="flex-1 p-8 text-center">
          <p className="text-muted-foreground">Invoice not found.</p>
          <Link href="/invoices"><Button className="mt-4">Back to Invoices</Button></Link>
        </div>
      </AppLayout>
    );
  }

  const pConfig = {
    none:    { label: "Unpaid",   color: "border-red-200 text-red-700 bg-red-50" },
    pending: { label: "Pending",  color: "border-amber-200 text-amber-700 bg-amber-50" },
    partial: { label: "Partial",  color: "border-blue-200 text-blue-700 bg-blue-50" },
    paid:    { label: "Paid",     color: "border-green-200 text-green-700 bg-green-50" },
  }[invoice.paymentStatus] ?? { label: "Unpaid", color: "border-red-200 text-red-700 bg-red-50" };

  const isOverdue = invoice.dueDate && new Date(invoice.dueDate) < new Date() && invoice.paymentStatus !== "paid";
  const requestedAmount = invoice.paymentAmountRequested ?? invoice.finalPrice;

  return (
    <AppLayout>
      <div className="flex-1 p-8 pt-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <Link href="/invoices">
              <Button variant="outline" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
            </Link>
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-3xl font-bold">{invoice.clientName}</h2>
                <Badge variant="outline" className={pConfig.color}>{pConfig.label}</Badge>
                {isOverdue && <Badge variant="outline" className="border-red-300 text-red-700 bg-red-100">OVERDUE</Badge>}
              </div>
              <p className="text-muted-foreground font-mono text-sm mt-0.5">
                {invoice.invoiceNumber} · {invoice.quoteNumber} · {invoice.zone}
              </p>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" className="text-green-700 border-green-200 hover:bg-green-50" onClick={handleWhatsApp}>
              <Share2 className="h-4 w-4 mr-2" />Send via WhatsApp
            </Button>
            <Button variant="outline" onClick={() => setPaymentOpen(true)}>
              <DollarSign className="h-4 w-4 mr-2" />Request Payment
            </Button>
            {invoice.paymentStatus !== "paid" && (
              <Button onClick={handleMarkPaid} disabled={saving} className="bg-green-700 hover:bg-green-800">
                <CheckCircle className="h-4 w-4 mr-2" />
                {invoice.paymentStatus === "partial"
                  ? "Mark Remaining Balance Paid"
                  : invoice.paymentAmountRequested != null && invoice.paymentAmountRequested < invoice.finalPrice
                    ? `Mark ${formatCurrency(invoice.paymentAmountRequested)} Received`
                    : "Mark as Fully Paid"}
              </Button>
            )}
            <Link href={`/quotes/${quoteId}/print`}>
              <Button variant="outline"><Printer className="h-4 w-4 mr-2" />Export PDF</Button>
            </Link>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            {/* Line items */}
            <Card>
              <CardHeader><CardTitle>Invoice Line Items</CardTitle></CardHeader>
              <CardContent>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground text-left">
                      <th className="pb-2 font-medium">Description</th>
                      <th className="pb-2 font-medium text-center">Phase</th>
                      <th className="pb-2 font-medium text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {invoice.items.map(item => (
                      <tr key={item.id} className="hover:bg-muted/20">
                        <td className="py-2.5 text-sm">{item.description}</td>
                        <td className="py-2.5 text-center">
                          {item.phase ? <Badge variant="outline" className="text-xs">{item.phase}</Badge> : <span className="text-muted-foreground">—</span>}
                        </td>
                        <td className="py-2.5 text-right font-medium">{formatCurrency(parseFloat(String(item.totalCost)))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            {/* Payment History */}
            <Card>
              <CardHeader><CardTitle>Payment History</CardTitle></CardHeader>
              <CardContent>
                {invoice.paymentStatus === "none" ? (
                  <p className="text-muted-foreground text-sm py-4 text-center">No payments recorded yet.</p>
                ) : (
                  <div className="space-y-3">
                    {invoice.paymentAmountRequested && (
                      <div className="flex justify-between items-center p-3 bg-amber-50 border border-amber-200 rounded-lg">
                        <div>
                          <p className="font-medium text-sm">Payment Requested</p>
                          {invoice.paymentRequestedAt && <p className="text-xs text-muted-foreground">{formatDate(invoice.paymentRequestedAt)}</p>}
                        </div>
                        <p className="font-bold text-amber-700">{formatCurrency(requestedAmount)}</p>
                      </div>
                    )}
                    {invoice.paymentStatus === "paid" && (
                      <div className="flex justify-between items-center p-3 bg-green-50 border border-green-200 rounded-lg">
                        <div>
                          <p className="font-medium text-sm">Payment Received</p>
                          <p className="text-xs text-muted-foreground">Marked as paid</p>
                        </div>
                        <p className="font-bold text-green-700">{formatCurrency(requestedAmount)}</p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Summary */}
          <div>
            <Card className="sticky top-6">
              <CardHeader><CardTitle>Invoice Summary</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Client</span>
                    <span className="font-medium">{invoice.clientName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Zone</span>
                    <span className="font-medium">{invoice.zone} · {invoice.areaSqm.toFixed(1)} m²</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Accepted by</span>
                    <span className="font-medium">{invoice.acceptedByName ?? "—"}</span>
                  </div>
                  {invoice.acceptedAt && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Accepted on</span>
                      <span className="font-medium">{formatDate(invoice.acceptedAt)}</span>
                    </div>
                  )}
                  <Separator />
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatCurrency(invoice.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">VAT (15%)</span>
                    <span>{formatCurrency(invoice.vatAmount)}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-base font-bold">
                    <span>Amount Due</span>
                    <span className="text-primary">{formatCurrency(invoice.finalPrice)}</span>
                  </div>
                  {invoice.dueDate && (
                    <p className={`text-xs ${isOverdue ? "text-red-600 font-semibold" : "text-muted-foreground"}`}>
                      Due: {formatDate(invoice.dueDate)}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Payment Status</Label>
                  <Select value={invoice.paymentStatus} onValueChange={handlePaymentStatusChange} disabled={saving}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {PAYMENT_STATUS_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <Button className="w-full" onClick={() => setPaymentOpen(true)}>
                  <DollarSign className="h-4 w-4 mr-2" />Request Payment via WhatsApp
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Request Payment Dialog */}
      <Dialog open={paymentOpen} onOpenChange={setPaymentOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Request Payment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Payment Type</Label>
              <Select value={paymentType} onValueChange={v => setPaymentType(v as "full" | "deposit")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="full">Full Payment — {formatCurrency(invoice.finalPrice)}</SelectItem>
                  <SelectItem value="deposit">Deposit (percentage)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {paymentType === "deposit" && (
              <div className="space-y-1.5">
                <Label>Deposit Percentage (%)</Label>
                <Input type="number" min="1" max="100" value={depositPct} onChange={e => setDepositPct(e.target.value)} />
                <p className="text-xs text-muted-foreground">
                  Amount: {formatCurrency(invoice.finalPrice * (parseFloat(depositPct) / 100))}
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPaymentOpen(false)}>Cancel</Button>
            <Button onClick={handleRequestPayment} disabled={saving} className="bg-green-700 hover:bg-green-800">
              <Share2 className="h-4 w-4 mr-2" />Send via WhatsApp
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
