import { useState } from "react";
import { useGetQuote, useUpdateQuote, useDeleteQuote, useAddQuoteItem, useDeleteQuoteItem, useDuplicateQuote, useListItems, getGetQuoteQueryKey, getListQuotesQueryKey, getGetDashboardStatsQueryKey, getGetRecentQuotesQueryKey } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Copy, Trash2, Plus, Printer } from "lucide-react";
import { Link, useParams, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency, formatDate } from "@/lib/format";

const STATUS_OPTIONS = ["draft", "sent", "accepted", "rejected"] as const;
const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700 border-gray-200",
  sent: "bg-blue-50 text-blue-700 border-blue-200",
  accepted: "bg-green-50 text-green-700 border-green-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
};

const itemTypeColors: Record<string, string> = {
  Material: "border-blue-200 text-blue-700",
  Labor: "border-green-200 text-green-700",
  Tool: "border-gray-200 text-gray-500",
};

export default function QuoteDetail() {
  const { id } = useParams<{ id: string }>();
  const quoteId = parseInt(id, 10);
  const [, setLocation] = useLocation();
  const { data: quote, isLoading } = useGetQuote(quoteId, { query: { enabled: !!quoteId, queryKey: getGetQuoteQueryKey(quoteId) } });
  const { data: allItems } = useListItems();
  const updateQuote = useUpdateQuote();
  const deleteQuote = useDeleteQuote();
  const duplicateQuote = useDuplicateQuote();
  const addQuoteItem = useAddQuoteItem();
  const deleteQuoteItem = useDeleteQuoteItem();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [addItemId, setAddItemId] = useState<string>("");
  const [addQty, setAddQty] = useState("1");

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getGetQuoteQueryKey(quoteId) });
    queryClient.invalidateQueries({ queryKey: getListQuotesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetRecentQuotesQueryKey() });
  };

  const handleStatusChange = async (status: string) => {
    await updateQuote.mutateAsync({ id: quoteId, data: { status: status as typeof STATUS_OPTIONS[number] } });
    invalidate();
    toast({ title: `Status updated to ${status}` });
  };

  const handleDelete = async () => {
    if (!confirm("Delete this quote permanently?")) return;
    await deleteQuote.mutateAsync({ id: quoteId });
    queryClient.invalidateQueries({ queryKey: getListQuotesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
    toast({ title: "Quote deleted" });
    setLocation("/quotes");
  };

  const handleDuplicate = async () => {
    const result = await duplicateQuote.mutateAsync({ id: quoteId });
    invalidate();
    toast({ title: `Quote duplicated as ${result.quoteNumber}` });
    setLocation(`/quotes/${result.id}`);
  };

  const handleAddItem = async () => {
    if (!addItemId) return;
    await addQuoteItem.mutateAsync({ quoteId, data: { itemId: parseInt(addItemId, 10), quantity: parseFloat(addQty) || 1 } });
    invalidate();
    setAddItemId("");
    setAddQty("1");
    toast({ title: "Item added to quote" });
  };

  const handleRemoveItem = async (quoteItemId: number) => {
    if (!confirm("Remove this item from the quote?")) return;
    await deleteQuoteItem.mutateAsync({ quoteId, quoteItemId });
    invalidate();
    toast({ title: "Item removed" });
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex-1 p-8 pt-6 space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-64 w-full" />
        </div>
      </AppLayout>
    );
  }

  if (!quote) {
    return (
      <AppLayout>
        <div className="flex-1 p-8 text-center">
          <p className="text-muted-foreground">Quote not found.</p>
          <Link href="/quotes"><Button className="mt-4">Back to Quotes</Button></Link>
        </div>
      </AppLayout>
    );
  }

  const existingItemIds = new Set(quote.items?.map((i) => i.itemId) ?? []);
  const availableItems = allItems?.filter(i => !existingItemIds.has(i.id)) ?? [];
  const toolCount = quote.items?.filter(i => i.itemType === "Tool").length ?? 0;
  const profitMargin = parseFloat(String(quote.profitMargin ?? 0));
  const discountPct = parseFloat(String(quote.discountPercent));
  const diffFactor = parseFloat(String(quote.difficultyFactor));
  const totalCostBase = parseFloat(String(quote.totalMaterialCost)) + parseFloat(String(quote.totalLaborCost));

  return (
    <AppLayout>
      <div className="flex-1 p-8 pt-6 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <Link href="/quotes">
              <Button variant="outline" size="icon" data-testid="button-back"><ArrowLeft className="h-4 w-4" /></Button>
            </Link>
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-3xl font-bold tracking-tight">{quote.clientName}</h2>
                <Badge variant="outline" className={statusColors[quote.status]}>{quote.status.toUpperCase()}</Badge>
              </div>
              <p className="text-muted-foreground font-mono text-sm mt-0.5">{quote.quoteNumber} · {quote.zone} · {parseFloat(String(quote.areaSqm)).toFixed(1)} m²</p>
              <p className="text-xs text-muted-foreground">Created {formatDate(String(quote.createdAt))}</p>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Link href={`/quotes/${quoteId}/print`}>
              <Button variant="outline" data-testid="button-print">
                <Printer className="h-4 w-4 mr-2" />
                Export PDF
              </Button>
            </Link>
            <Select value={quote.status} onValueChange={handleStatusChange}>
              <SelectTrigger className="w-36" data-testid="select-status"><SelectValue /></SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map(s => <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={handleDuplicate} disabled={duplicateQuote.isPending} data-testid="button-duplicate">
              <Copy className="h-4 w-4 mr-2" />
              Duplicate
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteQuote.isPending} data-testid="button-delete-quote">
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            {/* Add Item */}
            <Card>
              <CardHeader><CardTitle className="text-base">Add Item</CardTitle></CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Select value={addItemId} onValueChange={setAddItemId}>
                    <SelectTrigger className="flex-1" data-testid="select-add-item"><SelectValue placeholder="Select catalogue item..." /></SelectTrigger>
                    <SelectContent>
                      {availableItems.map(i => (
                        <SelectItem key={i.id} value={String(i.id)}>
                          <span className="font-mono text-xs text-muted-foreground mr-1">{i.code}</span>
                          {i.description}
                          <span className="ml-1.5 text-xs text-muted-foreground">({i.itemType})</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {allItems?.find(i => String(i.id) === addItemId)?.unitType === "per_m2" && (
                    <Input type="number" min="0" step="0.5" placeholder="Qty m²" value={addQty} onChange={e => setAddQty(e.target.value)} className="w-28" data-testid="input-add-qty" />
                  )}
                  <Button onClick={handleAddItem} disabled={!addItemId || addQuoteItem.isPending} data-testid="button-add-quote-item">
                    <Plus className="h-4 w-4 mr-1" />
                    Add
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Breakdown */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Item Breakdown ({quote.items?.length ?? 0} items)</CardTitle>
                  {toolCount > 0 && (
                    <Badge variant="outline" className="border-gray-200 text-gray-500 text-xs">
                      {toolCount} tool(s) — not priced
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {quote.items?.length === 0 ? (
                  <p className="text-center text-muted-foreground py-6">No items yet. Add items above.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b text-muted-foreground text-left">
                          <th className="pb-2 font-medium">Description</th>
                          <th className="pb-2 font-medium text-center">Type</th>
                          <th className="pb-2 font-medium text-center">Unit</th>
                          <th className="pb-2 font-medium text-right">Qty</th>
                          <th className="pb-2 font-medium text-right">Material</th>
                          <th className="pb-2 font-medium text-right">Labour</th>
                          <th className="pb-2 font-medium text-right">Total</th>
                          <th className="pb-2 font-medium text-right">Days</th>
                          <th className="pb-2 font-medium"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {quote.items?.map((item) => {
                          const isTool = item.itemType === "Tool";
                          return (
                            <tr key={item.id} data-testid={`row-quote-item-${item.id}`} className={`hover:bg-muted/20 ${isTool ? "opacity-60" : ""}`}>
                              <td className="py-2 text-sm">{item.description}</td>
                              <td className="py-2 text-center">
                                <Badge variant="outline" className={itemTypeColors[item.itemType] ?? ""}>
                                  {item.itemType}
                                </Badge>
                              </td>
                              <td className="py-2 text-center">
                                <Badge variant="outline" className={item.unitType === "per_m2" ? "text-indigo-700 border-indigo-200" : "text-purple-700 border-purple-200"}>
                                  {item.unitType === "per_m2" ? "/m²" : "Fixed"}
                                </Badge>
                              </td>
                              <td className="py-2 text-right text-muted-foreground">{item.unitType === "per_m2" ? parseFloat(String(item.quantity)).toFixed(1) : "—"}</td>
                              <td className="py-2 text-right">{isTool ? <span className="text-muted-foreground">—</span> : formatCurrency(parseFloat(String(item.materialCost)))}</td>
                              <td className="py-2 text-right">{isTool ? <span className="text-muted-foreground">—</span> : formatCurrency(parseFloat(String(item.laborCost)))}</td>
                              <td className="py-2 text-right font-medium">{isTool ? <span className="text-muted-foreground">—</span> : formatCurrency(parseFloat(String(item.totalCost)))}</td>
                              <td className="py-2 text-right text-muted-foreground">{parseFloat(String(item.durationDays)).toFixed(1)}</td>
                              <td className="py-2">
                                <Button size="icon" variant="ghost" className="text-destructive" data-testid={`button-remove-qi-${item.id}`} onClick={() => handleRemoveItem(item.id)}>
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            {quote.notes && (
              <Card>
                <CardHeader><CardTitle className="text-base">Notes</CardTitle></CardHeader>
                <CardContent><p className="text-sm text-muted-foreground">{quote.notes}</p></CardContent>
              </Card>
            )}
          </div>

          {/* Summary */}
          <div>
            <Card className="sticky top-6">
              <CardHeader><CardTitle>Quote Summary</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Material</span>
                    <span className="font-medium">{formatCurrency(parseFloat(String(quote.totalMaterialCost)))}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Labour</span>
                    <span className="font-medium">{formatCurrency(parseFloat(String(quote.totalLaborCost)))}</span>
                  </div>
                  {diffFactor !== 1 && (
                    <p className="text-xs text-muted-foreground">×{diffFactor} difficulty factor applied</p>
                  )}
                  <Separator />
                  {discountPct > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Discount ({discountPct}%)</span>
                      <span>-{formatCurrency(totalCostBase * (discountPct / 100))}</span>
                    </div>
                  )}
                  {profitMargin > 0 && (
                    <div className="flex justify-between text-orange-600">
                      <span>Profit Margin ({profitMargin}%)</span>
                      <span>+{formatCurrency(totalCostBase * (1 - discountPct / 100) * (profitMargin / 100))}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium">{formatCurrency(parseFloat(String(quote.subtotal)))}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">VAT (15%)</span>
                    <span className="font-medium">{formatCurrency(parseFloat(String(quote.vatAmount)))}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-base font-bold">
                    <span>Final Price</span>
                    <span className="text-primary">{formatCurrency(parseFloat(String(quote.finalPrice)))}</span>
                  </div>
                </div>
                <div className="bg-muted/60 rounded-md p-3 text-sm space-y-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Duration (MAX)</span>
                    <span className="font-semibold">{parseFloat(String(quote.estimatedDays)).toFixed(1)} days</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Area</span>
                    <span className="font-medium">{parseFloat(String(quote.areaSqm)).toFixed(1)} m²</span>
                  </div>
                  {toolCount > 0 && (
                    <p className="text-xs text-muted-foreground pt-1">{toolCount} tool(s) excluded from price</p>
                  )}
                </div>
                <Link href={`/quotes/${quoteId}/print`}>
                  <Button variant="outline" className="w-full" size="sm">
                    <Printer className="h-4 w-4 mr-2" />
                    Export PDF / Print
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
