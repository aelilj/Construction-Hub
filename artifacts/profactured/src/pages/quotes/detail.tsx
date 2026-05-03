import { useState } from "react";
import {
  useGetQuote, useUpdateQuote, useDeleteQuote, useAddQuoteItem, useDeleteQuoteItem,
  useDuplicateQuote, useListItems, useShareQuote, useConvertToInvoice,
  getGetQuoteQueryKey, getListQuotesQueryKey, getGetDashboardStatsQueryKey, getGetRecentQuotesQueryKey,
} from "@workspace/api-client-react";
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
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Copy, Trash2, Plus, Printer, AlertTriangle, Palette, Share2, FileText, Wand2, CheckCircle, ClipboardList, MessageCircle, Flame, Clock, Eye, Zap, DollarSign } from "lucide-react";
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

const SCOPE_SENTENCES: Record<string, string[]> = {
  "Preparation": [
    "Surface preparation and complete substrate cleaning",
    "Removal of existing damaged waterproofing materials",
    "Concrete crack repair and surface leveling",
    "Application of primer coat to substrate",
    "Protection of surrounding areas and fixtures",
  ],
  "Waterproofing": [
    "Application of waterproofing membrane — first coat",
    "Application of waterproofing membrane — second coat",
    "Installation of fiberglass reinforcement mesh",
    "Sealing of all pipe penetrations and joints",
    "Edge detailing and upstand treatment",
    "Application of crystalline waterproofing to wet areas",
  ],
  "Protection": [
    "Application of protective screed layer (50mm)",
    "Installation of drainage board and filter fabric",
    "Surface leveling and slope-to-drain finishing",
  ],
  "Testing": [
    "Flood test — 24-hour water retention test",
    "Inspection and defect identification walkthrough",
    "Punch list completion and final sign-off",
  ],
  "Warranty & Terms": [
    "5-year material warranty included",
    "2-year workmanship warranty included",
    "Work area to be cleared by client prior to commencement",
    "Access to water and electricity to be provided by client",
    "Payment schedule: 50% advance, 50% upon completion",
  ],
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
  const shareQuote = useShareQuote();
  const convertToInvoice = useConvertToInvoice();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [addItemId, setAddItemId] = useState<string>("");
  const [addQty, setAddQty] = useState("1");

  // Duplicate modal
  const [dupOpen, setDupOpen] = useState(false);
  const [dupClientName, setDupClientName] = useState("");
  const [dupArea, setDupArea] = useState("");
  const [dupDiscount, setDupDiscount] = useState("");

  // Notes editing
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesValue, setNotesValue] = useState("");

  // Scope Builder
  const [scopeOpen, setScopeOpen] = useState(false);
  const [scopeText, setScopeText] = useState("");

  // WhatsApp share state
  const [shareLoading, setShareLoading] = useState(false);

  // Convert to Invoice modal
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [dueDate, setDueDate] = useState("");

  // WhatsApp Follow-Up state
  const [followUpLoading, setFollowUpLoading] = useState(false);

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

  const handleSaveNotes = async () => {
    await updateQuote.mutateAsync({ id: quoteId, data: { notes: notesValue || null } as never });
    invalidate();
    setEditingNotes(false);
    toast({ title: "Notes saved" });
  };

  const handleScopeConfirm = async () => {
    const combined = [quote?.notes, scopeText].filter(Boolean).join("\n");
    await updateQuote.mutateAsync({ id: quoteId, data: { notes: combined || null } as never });
    invalidate();
    setScopeOpen(false);
    setScopeText("");
    toast({ title: "Scope of work saved to notes" });
  };

  const addScopeSentence = (sentence: string) => {
    setScopeText(prev => prev ? prev + "\n• " + sentence : "• " + sentence);
  };

  const handleWhatsAppShare = async () => {
    if (!quote) return;
    setShareLoading(true);
    try {
      const result = await (shareQuote.mutateAsync as Function)({ id: quoteId });
      invalidate();
      const message = encodeURIComponent(
        `Hello 👋\n\nPlease find your quotation below:\n${result.shareUrl}\n\nLet me know if you have any questions or need any adjustments.`
      );
      window.open(`https://wa.me/?text=${message}`, "_blank");
      toast({ title: "Share link generated — WhatsApp opening..." });
    } catch {
      toast({ title: "Failed to generate share link", variant: "destructive" });
    } finally {
      setShareLoading(false);
    }
  };

  const handleFollowUp = async (messageType: "24h" | "3day" | "final") => {
    if (!quote) return;
    setFollowUpLoading(true);
    try {
      const r = await fetch(`/api/quotes/${quoteId}/follow-up`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageType }),
      });
      const data = await r.json();
      const msg = encodeURIComponent(data.message);
      window.open(`https://wa.me/?text=${msg}`, "_blank");
      invalidate();
      toast({ title: `Follow-up message sent via WhatsApp` });
    } catch {
      toast({ title: "Failed to send follow-up", variant: "destructive" });
    } finally {
      setFollowUpLoading(false);
    }
  };

  const handleRequestPayment = async () => {
    if (!quote) return;
    const amount = parseFloat(String(quote.finalPrice));
    try {
      await fetch(`/api/quotes/${quoteId}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus: "pending", paymentAmountRequested: amount }),
      });
      invalidate();
      const msg = encodeURIComponent(
        `Hello 👋\n\nYour quote ${quote.quoteNumber} for ${quote.clientName} has been accepted.\n\nTo proceed, we kindly request the advance payment of: ﷼${amount.toLocaleString("en-SA", { minimumFractionDigits: 2 })}\n\nThank you!`
      );
      window.open(`https://wa.me/?text=${msg}`, "_blank");
      toast({ title: "Payment request sent via WhatsApp" });
    } catch {
      toast({ title: "Failed to request payment", variant: "destructive" });
    }
  };

  const handleConvertToInvoice = async () => {
    try {
      await (convertToInvoice.mutateAsync as Function)({
        id: quoteId,
        data: dueDate ? { dueDate } : {},
      });
      invalidate();
      setInvoiceOpen(false);
      toast({ title: "Converted to invoice successfully" });
    } catch {
      toast({ title: "Failed to convert to invoice", variant: "destructive" });
    }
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
  const isInvoice = !!(quote as any).invoiceNumber;
  const isAccepted = quote.status === "accepted";
  const publicLinkId = (quote as any).publicLinkId as string | null;
  const acceptedByName = (quote as any).acceptedByName as string | null;
  const signatureData = (quote as any).signatureData as string | null;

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
                {isInvoice && (
                  <Badge variant="outline" className="border-purple-200 text-purple-700 bg-purple-50 gap-1">
                    <FileText className="h-3 w-3" />INVOICE
                  </Badge>
                )}
                {lowProfit && !isInvoice && (
                  <Badge variant="outline" className="border-orange-200 text-orange-700 bg-orange-50 gap-1">
                    <AlertTriangle className="h-3 w-3" />Low Margin
                  </Badge>
                )}
              </div>
              <p className="text-muted-foreground font-mono text-sm mt-0.5">
                {isInvoice ? (quote as any).invoiceNumber : quote.quoteNumber} · {quote.zone} · {parseFloat(String(quote.areaSqm)).toFixed(1)} m²
              </p>
              <p className="text-xs text-muted-foreground">Created {formatDate(String(quote.createdAt))}</p>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button
              variant="outline"
              data-testid="button-whatsapp-share"
              onClick={handleWhatsAppShare}
              disabled={shareLoading}
              className="text-green-700 border-green-200 hover:bg-green-50"
            >
              <Share2 className="h-4 w-4 mr-2" />
              {shareLoading ? "Generating..." : "Send via WhatsApp"}
            </Button>
            {isAccepted && !isInvoice && (
              <Button
                variant="outline"
                data-testid="button-convert-invoice"
                onClick={() => setInvoiceOpen(true)}
                className="text-purple-700 border-purple-200 hover:bg-purple-50"
              >
                <FileText className="h-4 w-4 mr-2" />
                Convert to Invoice
              </Button>
            )}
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

        {/* Share link banner */}
        {publicLinkId && (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-700 flex items-center justify-between flex-wrap gap-2">
              <span>
                Sent to client · Public link active
                {(quote as any).viewedAt && <span className="ml-2 text-xs opacity-70">· Viewed {formatDate(String((quote as any).viewedAt))}</span>}
                {(quote as any).acceptedAt && <span className="ml-2 text-xs opacity-70">· Accepted {formatDate(String((quote as any).acceptedAt))}</span>}
              </span>
              <button
                className="text-xs underline text-green-700"
                onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/q/${publicLinkId}`); toast({ title: "Link copied!" }); }}
              >
                Copy link
              </button>
            </AlertDescription>
          </Alert>
        )}

        {lowProfit && !isInvoice && (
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

            {/* Notes */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Notes & Scope</CardTitle>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => { setScopeText(""); setScopeOpen(true); }}>
                      <Wand2 className="h-3.5 w-3.5 mr-1.5" />Scope Builder
                    </Button>
                    {!editingNotes && (
                      <Button size="sm" variant="outline" onClick={() => { setNotesValue(quote.notes ?? ""); setEditingNotes(true); }}>
                        Edit Notes
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {editingNotes ? (
                  <div className="space-y-3">
                    <Textarea
                      value={notesValue}
                      onChange={e => setNotesValue(e.target.value)}
                      rows={6}
                      placeholder="Enter notes, scope of work, special conditions..."
                      className="text-sm"
                    />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={handleSaveNotes} disabled={updateQuote.isPending}>Save</Button>
                      <Button size="sm" variant="outline" onClick={() => setEditingNotes(false)}>Cancel</Button>
                    </div>
                  </div>
                ) : quote.notes ? (
                  <p className="text-sm text-muted-foreground whitespace-pre-line">{quote.notes}</p>
                ) : (
                  <p className="text-sm text-muted-foreground italic">No notes yet. Use Scope Builder to add pre-written descriptions.</p>
                )}
              </CardContent>
            </Card>

            {/* WhatsApp Follow-Up Panel */}
            {publicLinkId && (
              (() => {
                const sentAt = (quote as any).sentAt as string | null;
                const viewedAt = (quote as any).viewedAt as string | null;
                const acceptedAt = (quote as any).acceptedAt as string | null;
                const followUpSentAt = (quote as any).followUpSentAt as string | null;
                const lastMessageType = (quote as any).lastMessageType as string | null;
                const daysSinceSent = sentAt ? Math.floor((Date.now() - new Date(sentAt).getTime()) / 86400000) : null;
                const isViewed = !!viewedAt;

                let leadLabel = "Cold";
                let leadColor = "text-blue-600 bg-blue-50 border-blue-200";
                let LeadIcon = Clock;
                if (isAccepted) { leadLabel = "Accepted"; leadColor = "text-green-600 bg-green-50 border-green-200"; LeadIcon = CheckCircle; }
                else if (isViewed && daysSinceSent !== null && daysSinceSent <= 1) { leadLabel = "Hot"; leadColor = "text-red-600 bg-red-50 border-red-200"; LeadIcon = Flame; }
                else if (isViewed) { leadLabel = "Engaged"; leadColor = "text-amber-600 bg-amber-50 border-amber-200"; LeadIcon = Eye; }
                else if (daysSinceSent !== null && daysSinceSent <= 1) { leadLabel = "New"; leadColor = "text-purple-600 bg-purple-50 border-purple-200"; LeadIcon = Zap; }

                return (
                  <Card className="border-green-200">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base flex items-center gap-2">
                          <MessageCircle className="h-4 w-4 text-green-600" />WhatsApp Follow-Up Panel
                        </CardTitle>
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${leadColor}`}>
                          <LeadIcon className="h-3 w-3" />{leadLabel}
                        </span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Timeline */}
                      <div className="space-y-1.5 text-xs text-muted-foreground">
                        {sentAt && <p className="flex items-center gap-2"><CheckCircle className="h-3 w-3 text-green-500 shrink-0" />Sent to client · {formatDate(sentAt)}</p>}
                        {viewedAt && <p className="flex items-center gap-2"><Eye className="h-3 w-3 text-blue-500 shrink-0" />Quote viewed · {formatDate(viewedAt)}</p>}
                        {followUpSentAt && <p className="flex items-center gap-2"><MessageCircle className="h-3 w-3 text-amber-500 shrink-0" />Follow-up sent ({lastMessageType}) · {formatDate(followUpSentAt)}</p>}
                        {acceptedAt && <p className="flex items-center gap-2"><CheckCircle className="h-3 w-3 text-emerald-600 shrink-0" />Accepted by client · {formatDate(acceptedAt)}</p>}
                        {!sentAt && !viewedAt && !acceptedAt && <p className="italic">No activity tracked yet.</p>}
                      </div>

                      {/* Follow-up buttons */}
                      {!isAccepted && (
                        <div className="space-y-2">
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Send Follow-Up Message</p>
                          <div className="grid grid-cols-3 gap-2">
                            {([
                              { type: "24h" as const, label: "24h Follow-Up", icon: Zap },
                              { type: "3day" as const, label: "3-Day Nudge", icon: Clock },
                              { type: "final" as const, label: "Final Reminder", icon: Flame },
                            ] as const).map(({ type, label, icon: Icon }) => (
                              <button
                                key={type}
                                onClick={() => handleFollowUp(type)}
                                disabled={followUpLoading}
                                className="flex flex-col items-center gap-1.5 p-2.5 text-xs rounded-lg border border-green-200 hover:bg-green-50 text-green-700 transition disabled:opacity-50"
                              >
                                <Icon className="h-4 w-4" />
                                <span className="text-center leading-tight">{label}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Request First Payment — shown on accepted, non-invoice quotes */}
                      {isAccepted && !isInvoice && (
                        <div className="space-y-2 pt-1">
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Request Advance Payment</p>
                          <button
                            onClick={handleRequestPayment}
                            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-green-700 hover:bg-green-800 text-white text-sm font-medium transition"
                          >
                            <DollarSign className="h-4 w-4" />Request First Payment via WhatsApp
                          </button>
                          <p className="text-xs text-muted-foreground text-center">
                            Sends a WhatsApp message requesting {formatCurrency(parseFloat(String(quote.finalPrice)))} advance
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })()
            )}

            {/* E-Signature display */}
            {isAccepted && acceptedByName && (
              <Card className="border-green-200 bg-green-50">
                <CardHeader><CardTitle className="text-base text-green-700">Client Acceptance</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                  <p className="text-sm"><span className="text-muted-foreground">Signed by:</span> <strong>{acceptedByName}</strong></p>
                  {(quote as any).acceptedAt && (
                    <p className="text-sm"><span className="text-muted-foreground">Date:</span> {formatDate(String((quote as any).acceptedAt))}</p>
                  )}
                  {signatureData && (
                    <div className="mt-2">
                      <p className="text-xs text-muted-foreground mb-1">Digital Signature:</p>
                      <img src={signatureData} alt="Client signature" className="border rounded bg-white max-w-xs h-20 object-contain" />
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Summary */}
          <div>
            <Card className="sticky top-6">
              <CardHeader><CardTitle>{isInvoice ? "Invoice Summary" : "Quote Summary"}</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {lowProfit && !isInvoice && (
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
                    <span>{isInvoice ? "Amount Due" : "Final Price"}</span>
                    <span className="text-primary">{formatCurrency(parseFloat(String(quote.finalPrice)))}</span>
                  </div>
                  {isInvoice && (quote as any).dueDate && (
                    <p className="text-xs text-red-600">Due: {formatDate(String((quote as any).dueDate))}</p>
                  )}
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
                {publicLinkId && (
                  <div className="text-xs text-muted-foreground space-y-1">
                    <p className="flex items-center gap-1.5"><CheckCircle className="h-3 w-3 text-green-500" />Link sent to client</p>
                    {(quote as any).viewedAt && <p>Viewed: {formatDate(String((quote as any).viewedAt))}</p>}
                  </div>
                )}
                <Button
                  className="w-full text-green-700 border-green-200 hover:bg-green-50"
                  variant="outline"
                  size="sm"
                  onClick={handleWhatsAppShare}
                  disabled={shareLoading}
                >
                  <Share2 className="h-4 w-4 mr-2" />Send via WhatsApp
                </Button>
                {isAccepted && !isInvoice && (
                  <Button
                    variant="outline"
                    className="w-full text-purple-700 border-purple-200 hover:bg-purple-50"
                    size="sm"
                    onClick={() => setInvoiceOpen(true)}
                  >
                    <FileText className="h-4 w-4 mr-2" />Convert to Invoice
                  </Button>
                )}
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

      {/* Scope Builder Dialog */}
      <Dialog open={scopeOpen} onOpenChange={setScopeOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wand2 className="h-5 w-5 text-orange-500" />Smart Scope Builder
            </DialogTitle>
            <DialogDescription>Click sentences to add them to your scope. They will be appended to the Notes field.</DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto space-y-4 py-2">
            {Object.entries(SCOPE_SENTENCES).map(([category, sentences]) => (
              <div key={category}>
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">{category}</h4>
                <div className="space-y-1.5">
                  {sentences.map(s => (
                    <button
                      key={s}
                      onClick={() => addScopeSentence(s)}
                      disabled={scopeText.includes(s)}
                      className={`w-full text-left text-sm px-3 py-2 rounded-md border transition ${
                        scopeText.includes(s)
                          ? "bg-green-50 border-green-200 text-green-700 cursor-default"
                          : "border-gray-200 hover:border-orange-300 hover:bg-orange-50 text-gray-700"
                      }`}
                    >
                      {scopeText.includes(s) ? "✓ " : "+ "}{s}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {scopeText && (
              <div>
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Preview</h4>
                <Textarea
                  value={scopeText}
                  onChange={e => setScopeText(e.target.value)}
                  rows={5}
                  className="text-sm font-mono"
                />
              </div>
            )}
          </div>
          <DialogFooter className="mt-2">
            <Button variant="outline" onClick={() => setScopeOpen(false)}>Cancel</Button>
            <Button onClick={handleScopeConfirm} disabled={!scopeText || updateQuote.isPending}>
              <ClipboardList className="h-4 w-4 mr-2" />
              Save to Notes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Convert to Invoice Dialog */}
      <Dialog open={invoiceOpen} onOpenChange={setInvoiceOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-purple-600" />Convert to Invoice
            </DialogTitle>
            <DialogDescription>
              This will generate an invoice number (INV-XXXX) from this accepted quote.
              The original quote data is preserved.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5 py-2">
            <Label htmlFor="due-date">Payment Due Date (optional)</Label>
            <Input
              id="due-date"
              type="date"
              value={dueDate}
              onChange={e => setDueDate(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInvoiceOpen(false)}>Cancel</Button>
            <Button
              onClick={handleConvertToInvoice}
              disabled={convertToInvoice.isPending}
              className="bg-purple-700 hover:bg-purple-800"
            >
              {convertToInvoice.isPending ? "Converting..." : "Convert to Invoice"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
