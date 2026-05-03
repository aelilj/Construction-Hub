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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { ArrowLeft, Copy, Trash2, Plus, Printer, AlertTriangle, Palette } from "lucide-react";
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
const phaseColors: Record<string, string> = {
  Preparation: "border-yellow-200 text-yellow-700",
  Waterproofing: "border-blue-200 text-blue-700",
  Finishing: "border-purple-200 text-purple-700",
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

  // Quick Duplicate modal state
  const [dupOpen, setDupOpen] = useState(false);
  const [dupClientName, setDupClientName] = useState("");
  const [dupArea, setDupArea] = useState("");
  const [dupDiscount, setDupDiscount] = useState("");

  const openDup = () => {
    if (!quote) return;
    setDupClientName(quote.clientName + " (Copy)");
    setDupArea(String(parseFloat(String(quote.areaSqm))));
    setDupDiscount(String(parseFloat(String(quote.discountPercent))));
    setDupOpen(true);
  };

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

  const handleDuplicateConfirm = async () => {
    if (!quote) return;
    const result = await (duplicateQuote.mutateAsync as Function)({
      id: quoteId,
      data: {
        clientName: dupClientName.trim() || undefined,
        areaSqm: parseFloat(dupArea) || undefined,
        discountPercent: parseFloat(dupDiscount) !== parseFloat(String(quote.discountPercent)) ? parseFloat(dupDiscount) : undefined,
      },
    });
    invalidate();
    toast({ title: `Quote duplicated as ${result.quoteNumber}` });
    setDupOpen(false);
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
  const totalMat = parseFloat(String(quote.totalMaterialCost));
  const totalLab = parseFloat(String(quote.totalLaborCost));
  const costAfterDiff = totalMat + totalLab;
  const lowProfit = profitMargin < 10;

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
                {lowProfit && (
                  <Badge variant="outline" className="border-orange-200 text-orange-700 bg-orange-50 gap-1">
                    <AlertTriangle className="h-3 w-3" />Low Margin
                  </Badge>
                )}
              </div>
              <p className="text-muted-foreground font-mono text-sm mt-0.5">{quote.quoteNumber} · {quote.zone} · {parseFloat(String(quote.areaSqm)).toFixed(1)} m²</p>
              <p className="text-xs text-muted-foreground">Created {formatDate(String(quote.createdAt))}</p>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Link href={`/quotes/${quoteId}/design`}>
              <Button variant="outline" data-testid="button-design">
                <Palette className="h-4 w-4 mr-2" />
                Customize Design
              </Button>
            </Link>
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
            <Button variant="outline" onClick={openDup} data-testid="button-duplicate">
              <Copy className="h-4 w-4 mr-2" />
              Duplicate
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteQuote.isPending} data-testid="button-delete-quote">
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
          </div>
        </div>

        {lowProfit && (
          <Alert className="border-orange-200 bg-orange-50">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-700">
              ⚠️ This quote may be below safe profit margin — current margin is {profitMargin}%.
            </AlertDescription>
          </Alert>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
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
                    <Plus className="h-4 w-4 mr-1" />Add
                  </Button>
                </div>
              </CardContent>
            </Card>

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
                          <th className="pb-2 font-medium text-center">Phase</th>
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
                                <Badge variant="outline" className={`text-xs ${itemTypeColors[item.itemType] ?? ""}`}>{item.itemType}</Badge>
                              </td>
                              <td className="py-2 text-center">
                                {item.phase ? (
                                  <Badge variant="outline" className={`text-xs ${phaseColors[item.phase] ?? ""}`}>{item.phase}</Badge>
                                ) : <span className="text-xs text-muted-foreground">—</span>}
                              </td>
                              <td className="py-2 text-center">
                                <Badge variant="outline" className={`text-xs ${item.unitType === "per_m2" ? "text-indigo-700 border-indigo-200" : "text-purple-700 border-purple-200"}`}>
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
                {lowProfit && (
                  <Alert className="border-orange-200 bg-orange-50 py-2">
                    <AlertTriangle className="h-4 w-4 text-orange-600" />
                    <AlertDescription className="text-xs text-orange-700">
                      ⚠️ Below safe profit margin ({profitMargin}%)
                    </AlertDescription>
                  </Alert>
                )}
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Material Cost</span>
                    <span className="font-medium">{formatCurrency(totalMat)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Labour Cost</span>
                    <span className="font-medium">{formatCurrency(totalLab)}</span>
                  </div>
                  {diffFactor !== 1 && (
                    <p className="text-xs text-muted-foreground">×{diffFactor} difficulty applied</p>
                  )}
                  <Separator />
                  {profitMargin > 0 && (
                    <div className="flex justify-between text-orange-600">
                      <span>+ Profit ({profitMargin}%)</span>
                      <span>+{formatCurrency(costAfterDiff * (profitMargin / 100))}</span>
                    </div>
                  )}
                  {discountPct > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>− Discount ({discountPct}%)</span>
                      <span>-{formatCurrency(costAfterDiff * (1 + profitMargin / 100) * (discountPct / 100))}</span>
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
                    <span className="text-muted-foreground">Duration (phase-based)</span>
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
                <Link href={`/quotes/${quoteId}/design`}>
                  <Button variant="outline" className="w-full" size="sm">
                    <Palette className="h-4 w-4 mr-2" />Customize Design
                  </Button>
                </Link>
                <Link href={`/quotes/${quoteId}/print`}>
                  <Button variant="outline" className="w-full" size="sm">
                    <Printer className="h-4 w-4 mr-2" />Export PDF / Print
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Quick Duplicate & Edit Dialog */}
      <Dialog open={dupOpen} onOpenChange={setDupOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Quick Duplicate & Edit</DialogTitle>
            <DialogDescription>Adjust details before duplicating. All items and pricing are copied from the original.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="dup-client">Client Name</Label>
              <Input id="dup-client" value={dupClientName} onChange={e => setDupClientName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dup-area">Area (m²)</Label>
              <Input id="dup-area" type="number" min="0.1" step="0.5" value={dupArea} onChange={e => setDupArea(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dup-discount">Discount (%)</Label>
              <Input id="dup-discount" type="number" min="0" max="100" step="1" value={dupDiscount} onChange={e => setDupDiscount(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDupOpen(false)}>Cancel</Button>
            <Button onClick={handleDuplicateConfirm} disabled={duplicateQuote.isPending}>
              {duplicateQuote.isPending ? "Duplicating..." : "Duplicate Quote"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
