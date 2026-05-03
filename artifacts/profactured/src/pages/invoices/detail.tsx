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
import { ArrowLeft, Share2, CheckCircle, Printer, DollarSign, ArrowDownCircle, Clock } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";

interface PaymentRecord {
  id: number;
  amount: number;
  type: "requested" | "received";
  label: string | null;
  createdAt: string;
}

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
  paymentRecords: PaymentRecord[];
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
        paymentAmountRequested: q.paymentAmountRequested != null ? parseFloat(q.paymentAmountRequested) : null,
        paymentRequestedAt: q.paymentRequestedAt,
        dueDate: q.dueDate,
        acceptedAt: q.acceptedAt,
        acceptedByName: q.acceptedByName,
        createdAt: q.createdAt,
        publicLinkId: q.publicLinkId,
        notes: q.notes,
        paymentRecords: (q.paymentRecords ?? []) as PaymentRecord[],
        items: (q.items ?? []).filter((i: any) => i.itemType !== "Tool"),
      }))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [quoteId]);

  const postPayment = async (body: object) => {
    const res = await fetch(`/api/quotes/${quoteId}/payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const updated = await res.json();
    setInvoice(prev => prev ? {
      ...prev,
      paymentStatus: updated.paymentStatus ?? prev.paymentStatus,
      paymentAmountRequested: updated.paymentAmountRequested ?? prev.paymentAmountRequested,
      paymentRequestedAt: updated.paymentRequestedAt ?? prev.paymentRequestedAt,
      paymentRecords: (updated.paymentRecords ?? prev.paymentRecords) as PaymentRecord[],
    } : prev);
  };

  const handlePaymentStatusChange = async (status: string) => {
    setSaving(true);
    try {
      await postPayment({ paymentStatus: status });
      toast({ title: `Payment status updated to ${PAYMENT_STATUS_OPTIONS.find(o => o.value === status)?.label}` });
    } catch { toast({ title: "Failed to update", variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleRequestPayment = async () => {
    if (!invoice) return;
    const amount = paymentType === "full"
      ? invoice.finalPrice
      : invoice.finalPrice * (parseFloat(depositPct) / 100);
    const label = paymentType === "full"
      ? "Full Payment"
      : `${depositPct}% Deposit`;
    setSaving(true);
    try {
      const msg = encodeURIComponent(
        `Hello 👋\n\nYour invoice ${invoice.invoiceNumber} for ${invoice.clientName} is ready.\n\nAmount (${label}): ${formatCurrency(amount)}\n\nPlease arrange payment at your earliest convenience.`
      );
      await postPayment({ paymentStatus: "pending", paymentAmountRequested: amount, label });
      setPaymentOpen(false);
      window.open(`https://wa.me/?text=${msg}`, "_blank");
      toast({ title: "Payment request sent via WhatsApp" });
    } catch { toast({ title: "Failed", variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleMarkReceived = async () => {
    if (!invoice) return;
    // Already partial → next action clears the remaining balance
    if (invoice.paymentStatus === "partial") {
      setSaving(true);
      try {
        const remaining = invoice.finalPrice - totalReceived;
        await postPayment({ paymentStatus: "paid", paymentAmountRequested: remaining > 0 ? remaining : undefined });
        toast({ title: "Invoice marked as fully paid" });
      } catch { toast({ title: "Failed", variant: "destructive" }); }
      finally { setSaving(false); }
      return;
    }
    const isPartial =
      invoice.paymentAmountRequested != null &&
      invoice.paymentAmountRequested < invoice.finalPrice;
    setSaving(true);
    try {
      await postPayment({ paymentStatus: isPartial ? "partial" : "paid" });
      toast({ title: isPartial ? "Partial payment recorded" : "Invoice marked as fully paid" });
    } catch { toast({ title: "Failed", variant: "destructive" }); }
    finally { setSaving(false); }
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

  const totalReceived = invoice.paymentRecords
    .filter(r => r.type === "received")
    .reduce((sum, r) => sum + r.amount, 0);

  const pendingRequest = invoice.paymentRecords.findLast?.(r => r.type === "requested") ?? null;

  const markBtnLabel = invoice.paymentStatus === "partial"
    ? `Mark Remaining ${formatCurrency(invoice.finalPrice - totalReceived)} Paid`
    : invoice.paymentAmountRequested != null && invoice.paymentAmountRequested < invoice.finalPrice
      ? `Mark ${formatCurrency(invoice.paymentAmountRequested)} Received`
      : "Mark as Fully Paid";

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
            {invoice.paymentStatus !== "paid" && invoice.paymentStatus !== "none" && (
              <Button onClick={handleMarkReceived} disabled={saving} className="bg-green-700 hover:bg-green-800">
                <CheckCircle className="h-4 w-4 mr-2" />{markBtnLabel}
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
              <CardHeader>
                <CardTitle>Payment History</CardTitle>
              </CardHeader>
              <CardContent>
                {invoice.paymentRecords.length === 0 ? (
                  <p className="text-muted-foreground text-sm py-4 text-center">No payments recorded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {invoice.paymentRecords.map(record => (
                      <div
                        key={record.id}
                        className={`flex justify-between items-center p-3 rounded-lg border ${
                          record.type === "received"
                            ? "bg-green-50 border-green-200"
                            : "bg-amber-50 border-amber-200"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {record.type === "received"
                            ? <ArrowDownCircle className="h-4 w-4 text-green-600 shrink-0" />
                            : <Clock className="h-4 w-4 text-amber-600 shrink-0" />
                          }
                          <div>
                            <p className={`font-medium text-sm ${record.type === "received" ? "text-green-800" : "text-amber-800"}`}>
                              {record.type === "received" ? "Payment Received" : "Payment Requested"}
                              {record.label ? ` — ${record.label}` : ""}
                            </p>
                            <p className="text-xs text-muted-foreground">{formatDate(record.createdAt)}</p>
                          </div>
                        </div>
                        <p className={`font-bold text-sm ${record.type === "received" ? "text-green-700" : "text-amber-700"}`}>
                          {formatCurrency(record.amount)}
                        </p>
                      </div>
                    ))}

                    {/* Running totals */}
                    {totalReceived > 0 && (
                      <div className="pt-2 border-t space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Received</span>
                          <span className="font-semibold text-green-700">{formatCurrency(totalReceived)}</span>
                        </div>
                        {invoice.paymentStatus !== "paid" && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Remaining Balance</span>
                            <span className="font-semibold text-red-600">{formatCurrency(invoice.finalPrice - totalReceived)}</span>
                          </div>
                        )}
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
                    <span>Total Invoice</span>
                    <span className="text-primary">{formatCurrency(invoice.finalPrice)}</span>
                  </div>
                  {totalReceived > 0 && (
                    <>
                      <div className="flex justify-between text-sm text-green-700">
                        <span>Received</span>
                        <span className="font-semibold">− {formatCurrency(totalReceived)}</span>
                      </div>
                      {invoice.paymentStatus !== "paid" && (
                        <div className="flex justify-between text-sm font-bold text-red-600">
                          <span>Balance Due</span>
                          <span>{formatCurrency(invoice.finalPrice - totalReceived)}</span>
                        </div>
                      )}
                    </>
                  )}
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
            {totalReceived > 0 && (
              <div className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-sm">
                <p className="text-blue-800 font-medium">Partial payment already received</p>
                <p className="text-blue-700 mt-0.5">
                  Received: {formatCurrency(totalReceived)} · Remaining: {formatCurrency(invoice.finalPrice - totalReceived)}
                </p>
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Payment Type</Label>
              <Select value={paymentType} onValueChange={v => setPaymentType(v as "full" | "deposit")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="full">
                    {totalReceived > 0
                      ? `Remaining Balance — ${formatCurrency(invoice.finalPrice - totalReceived)}`
                      : `Full Payment — ${formatCurrency(invoice.finalPrice)}`}
                  </SelectItem>
                  <SelectItem value="deposit">Custom Amount (percentage)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {paymentType === "deposit" && (
              <div className="space-y-1.5">
                <Label>Percentage (%)</Label>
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
