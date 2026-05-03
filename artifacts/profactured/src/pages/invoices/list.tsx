import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { FileText, Search, Share2, CheckCircle, Clock, AlertCircle } from "lucide-react";
import { Link } from "wouter";
import { formatCurrency, formatDate } from "@/lib/format";

interface Invoice {
  id: number;
  quoteNumber: string;
  invoiceNumber: string;
  clientName: string;
  zone: string;
  finalPrice: number;
  paymentStatus: string;
  paymentAmountRequested: number | null;
  dueDate: string | null;
  acceptedAt: string | null;
  createdAt: string;
  publicLinkId: string | null;
}

const PAYMENT_STATUS_CONFIG: Record<string, { label: string; color: string; icon: typeof CheckCircle }> = {
  none:    { label: "Unpaid",   color: "border-red-200 text-red-700 bg-red-50",      icon: AlertCircle },
  pending: { label: "Pending",  color: "border-amber-200 text-amber-700 bg-amber-50",icon: Clock },
  partial: { label: "Partial",  color: "border-blue-200 text-blue-700 bg-blue-50",   icon: Clock },
  paid:    { label: "Paid",     color: "border-green-200 text-green-700 bg-green-50", icon: CheckCircle },
};

export default function InvoicesList() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/quotes")
      .then(r => r.json())
      .then((quotes: any[]) => {
        const inv = quotes
          .filter(q => q.invoiceNumber)
          .map(q => ({
            id: q.id,
            quoteNumber: q.quoteNumber,
            invoiceNumber: q.invoiceNumber,
            clientName: q.clientName,
            zone: q.zone,
            finalPrice: parseFloat(q.finalPrice),
            paymentStatus: q.paymentStatus ?? "none",
            paymentAmountRequested: q.paymentAmountRequested ? parseFloat(q.paymentAmountRequested) : null,
            dueDate: q.dueDate,
            acceptedAt: q.acceptedAt,
            createdAt: q.createdAt,
            publicLinkId: q.publicLinkId,
          }));
        setInvoices(inv);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = invoices.filter(
    inv => inv.clientName.toLowerCase().includes(search.toLowerCase()) ||
           inv.invoiceNumber.toLowerCase().includes(search.toLowerCase())
  );

  const totalUnpaid = invoices.filter(i => i.paymentStatus !== "paid").reduce((s, i) => s + i.finalPrice, 0);
  const totalPaid   = invoices.filter(i => i.paymentStatus === "paid").reduce((s, i) => s + i.finalPrice, 0);

  return (
    <AppLayout>
      <div className="flex-1 p-8 pt-6 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <FileText className="h-7 w-7 text-purple-600" />Invoices
            </h2>
            <p className="text-muted-foreground mt-1">All converted invoices from accepted quotes.</p>
          </div>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Total Invoices</p>
              <p className="text-2xl font-bold">{invoices.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Pending / Unpaid</p>
              <p className="text-2xl font-bold text-red-600">{formatCurrency(totalUnpaid)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Total Collected</p>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(totalPaid)}</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3 flex-wrap">
              <CardTitle>All Invoices</CardTitle>
              <div className="relative flex-1 max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Search invoices..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-3 opacity-20" />
                <p>{invoices.length === 0 ? "No invoices yet. Convert accepted quotes to invoices." : "No invoices match your search."}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filtered.map(inv => {
                  const pConfig = PAYMENT_STATUS_CONFIG[inv.paymentStatus] ?? PAYMENT_STATUS_CONFIG.none;
                  const PIcon = pConfig.icon;
                  const isOverdue = inv.dueDate && new Date(inv.dueDate) < new Date() && inv.paymentStatus !== "paid";
                  return (
                    <Link key={inv.id} href={`/invoices/${inv.id}`}>
                      <div className="flex items-center justify-between p-4 border rounded-xl hover:bg-muted/30 transition-colors cursor-pointer">
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${pConfig.color}`}>
                            <PIcon className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-sm">{inv.clientName}</p>
                              {isOverdue && (
                                <Badge variant="outline" className="text-xs border-red-200 text-red-700 bg-red-50">OVERDUE</Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground font-mono">
                              {inv.invoiceNumber} · {inv.zone}
                              {inv.dueDate && <span className="ml-1">· Due {formatDate(inv.dueDate)}</span>}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="font-bold">{formatCurrency(inv.finalPrice)}</p>
                            <p className="text-xs text-muted-foreground">{formatDate(inv.createdAt)}</p>
                          </div>
                          <Badge variant="outline" className={`text-xs ${pConfig.color}`}>
                            {pConfig.label}
                          </Badge>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
