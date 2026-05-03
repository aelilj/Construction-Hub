import { useListQuotes, useDeleteQuote, useDuplicateQuote, getListQuotesQueryKey, getGetDashboardStatsQueryKey, getGetRecentQuotesQueryKey } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatDate } from "@/lib/format";
import { Plus, Copy, Trash2, Eye } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700 border-gray-200",
  sent: "bg-blue-50 text-blue-700 border-blue-200",
  accepted: "bg-green-50 text-green-700 border-green-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
};

export default function QuotesList() {
  const { data: quotes, isLoading } = useListQuotes();
  const deleteQuote = useDeleteQuote();
  const duplicateQuote = useDuplicateQuote();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm("Delete this quote?")) return;
    await deleteQuote.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListQuotesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetRecentQuotesQueryKey() });
    toast({ title: "Quote deleted" });
  };

  const handleDuplicate = async (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const result = await duplicateQuote.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListQuotesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetRecentQuotesQueryKey() });
    toast({ title: "Quote duplicated" });
    setLocation(`/quotes/${result.id}`);
  };

  return (
    <AppLayout>
      <div className="flex-1 p-8 pt-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Quotes</h2>
            <p className="text-muted-foreground mt-1">Manage all client quotations</p>
          </div>
          <Link href="/quotes/new">
            <Button data-testid="button-new-quote">
              <Plus className="h-4 w-4 mr-2" />
              New Quote
            </Button>
          </Link>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Quotes</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : quotes?.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground text-lg">No quotes yet.</p>
                <Link href="/quotes/new">
                  <Button className="mt-4">
                    <Plus className="h-4 w-4 mr-2" />
                    Create your first quote
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground text-left">
                      <th className="pb-3 font-medium">Quote #</th>
                      <th className="pb-3 font-medium">Client</th>
                      <th className="pb-3 font-medium">Zone</th>
                      <th className="pb-3 font-medium">Area</th>
                      <th className="pb-3 font-medium">Final Price</th>
                      <th className="pb-3 font-medium">Status</th>
                      <th className="pb-3 font-medium">Date</th>
                      <th className="pb-3 font-medium">Actions</th>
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
                            {quote.status.toUpperCase()}
                          </Badge>
                        </td>
                        <td className="py-3 text-muted-foreground">{formatDate(String(quote.createdAt))}</td>
                        <td className="py-3">
                          <div className="flex gap-1">
                            <Button size="icon" variant="ghost" data-testid={`button-view-${quote.id}`} onClick={(e) => { e.stopPropagation(); setLocation(`/quotes/${quote.id}`); }}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" data-testid={`button-duplicate-${quote.id}`} onClick={(e) => handleDuplicate(quote.id, e)} disabled={duplicateQuote.isPending}>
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
    </AppLayout>
  );
}
