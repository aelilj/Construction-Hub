import { useState } from "react";
import { useListQuotes, useDeleteQuote, useDuplicateQuote, getListQuotesQueryKey, getGetDashboardStatsQueryKey, getGetRecentQuotesQueryKey } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { formatCurrency, formatDate } from "@/lib/format";
import { Plus, Copy, Trash2, Eye } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700 border-gray-200",
  sent: "bg-blue-50 text-blue-700 border-blue-200",
  accepted: "bg-green-50 text-green-700 border-green-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
};

interface DuplicateTarget { id: number; clientName: string; areaSqm: number; discountPercent: number }

export default function QuotesList() {
  const { data: quotes, isLoading } = useListQuotes();
  const deleteQuote = useDeleteQuote();
  const duplicateQuote = useDuplicateQuote();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const { t } = useI18n();

  const [dupTarget, setDupTarget] = useState<DuplicateTarget | null>(null);
  const [dupClientName, setDupClientName] = useState("");
  const [dupArea, setDupArea] = useState("");
  const [dupDiscount, setDupDiscount] = useState("");

  const statusLabel = (status: string) => {
    const map: Record<string, "status_draft" | "status_sent" | "status_accepted" | "status_rejected"> = {
      draft: "status_draft", sent: "status_sent", accepted: "status_accepted", rejected: "status_rejected",
    };
    return map[status] ? t(map[status]) : status.toUpperCase();
  };

  const openDuplicate = (q: DuplicateTarget, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDupTarget(q);
    setDupClientName(q.clientName + " (Copy)");
    setDupArea(String(q.areaSqm));
    setDupDiscount(String(q.discountPercent));
  };

  const handleDuplicateConfirm = async () => {
    if (!dupTarget) return;
    const result = await (duplicateQuote.mutateAsync as Function)({
      id: dupTarget.id,
      data: {
        clientName: dupClientName.trim() || undefined,
        areaSqm: parseFloat(dupArea) || undefined,
        discountPercent: parseFloat(dupDiscount) !== dupTarget.discountPercent ? parseFloat(dupDiscount) : undefined,
      },
    });
    queryClient.invalidateQueries({ queryKey: getListQuotesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetRecentQuotesQueryKey() });
    toast({ title: t("quotes_duplicated") + ": " + result.quoteNumber });
    setDupTarget(null);
    setLocation(`/quotes/${result.id}`);
  };

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm(t("quotes_delete_confirm"))) return;
    await deleteQuote.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListQuotesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetRecentQuotesQueryKey() });
    toast({ title: t("quotes_deleted") });
  };

  return (
    <AppLayout>
      <div className="flex-1 p-8 pt-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">{t("nav_quotes")}</h2>
            <p className="text-muted-foreground mt-1">{t("quotes_subtitle")}</p>
          </div>
          <Link href="/quotes/new">
            <Button data-testid="button-new-quote">
              <Plus className="h-4 w-4 me-2" />
              {t("quotes_new_quote")}
            </Button>
          </Link>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{t("quotes_all")}</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : quotes?.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground text-lg">{t("quotes_no_yet")}</p>
                <Link href="/quotes/new">
                  <Button className="mt-4">
                    <Plus className="h-4 w-4 me-2" />
                    {t("quotes_create_first")}
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground text-start">
                      <th className="pb-3 font-medium text-start">{t("col_quote_num")}</th>
                      <th className="pb-3 font-medium text-start">{t("col_client")}</th>
                      <th className="pb-3 font-medium text-start">{t("col_zone")}</th>
                      <th className="pb-3 font-medium text-start">{t("col_area")}</th>
                      <th className="pb-3 font-medium text-start">{t("col_price")}</th>
                      <th className="pb-3 font-medium text-start">{t("col_status")}</th>
                      <th className="pb-3 font-medium text-start">{t("col_date")}</th>
                      <th className="pb-3 font-medium text-start">{t("col_actions")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {quotes?.map(quote => (
                      <tr
                        key={quote.id}
                        data-testid={`row-quote-${quote.id}`}
                        className="hover:bg-muted/40 cursor-pointer transition-colors"
                        onClick={() => setLocation(`/quotes/${quote.id}`)}
                      >
                        <td className="py-3 font-mono font-medium text-primary">{quote.quoteNumber}</td>
                        <td className="py-3 font-medium">{quote.clientName}</td>
                        <td className="py-3 text-muted-foreground">{quote.zone}</td>
                        <td className="py-3 text-muted-foreground">{parseFloat(String(quote.areaSqm)).toFixed(1)} m²</td>
                        <td className="py-3 font-bold">{formatCurrency(parseFloat(String(quote.finalPrice)))}</td>
                        <td className="py-3">
                          <Badge variant="outline" className={statusColors[quote.status]}>
                            {statusLabel(quote.status)}
                          </Badge>
                        </td>
                        <td className="py-3 text-muted-foreground">{formatDate(String(quote.createdAt))}</td>
                        <td className="py-3">
                          <div className="flex gap-1">
                            <Button size="icon" variant="ghost" data-testid={`button-view-${quote.id}`} onClick={(e) => { e.stopPropagation(); setLocation(`/quotes/${quote.id}`); }}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              data-testid={`button-duplicate-${quote.id}`}
                              title={t("quotes_duplicate_title")}
                              onClick={(e) => openDuplicate({
                                id: quote.id,
                                clientName: quote.clientName,
                                areaSqm: parseFloat(String(quote.areaSqm)),
                                discountPercent: parseFloat(String(quote.discountPercent)),
                              }, e)}
                              disabled={duplicateQuote.isPending}
                            >
                              <Copy className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="text-destructive" data-testid={`button-delete-${quote.id}`} onClick={(e) => handleDelete(quote.id, e)} disabled={deleteQuote.isPending}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!dupTarget} onOpenChange={open => !open && setDupTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("quotes_duplicate_title")}</DialogTitle>
            <DialogDescription>{t("quotes_duplicate_desc")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="dup-client">{t("label_client_name")}</Label>
              <Input id="dup-client" value={dupClientName} onChange={e => setDupClientName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dup-area">{t("label_area")}</Label>
              <Input id="dup-area" type="number" min="0.1" step="0.5" value={dupArea} onChange={e => setDupArea(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dup-discount">{t("label_discount")}</Label>
              <Input id="dup-discount" type="number" min="0" max="100" step="1" value={dupDiscount} onChange={e => setDupDiscount(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDupTarget(null)}>{t("btn_cancel")}</Button>
            <Button onClick={handleDuplicateConfirm} disabled={duplicateQuote.isPending}>
              {duplicateQuote.isPending ? t("quotes_duplicating") : t("quotes_duplicate_btn")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
