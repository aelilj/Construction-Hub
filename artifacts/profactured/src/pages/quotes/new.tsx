import { useState, useEffect } from "react";
import { useListPackages, useGetPackage, useCreateQuote, getListQuotesQueryKey, getGetDashboardStatsQueryKey, getGetRecentQuotesQueryKey, getGetPackageQueryKey } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Calculator } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/format";

const ZONES = ["Bathroom", "Roof", "Kitchen", "Living Room", "Exterior", "Other"];

interface CalcItem {
  description: string;
  unitType: "per_m2" | "fixed";
  quantity: number;
  materialRate: number;
  laborRate: number;
  productivityRate: number;
  materialCost: number;
  laborCost: number;
  totalCost: number;
  durationDays: number;
}

function calcItem(item: { description: string; unitType: string; materialRate: string | number; laborRate: string | number; productivityRate: string | number }, qty: number): CalcItem {
  const matRate = parseFloat(String(item.materialRate));
  const labRate = parseFloat(String(item.laborRate));
  const prodRate = parseFloat(String(item.productivityRate));
  const unitType = item.unitType as "per_m2" | "fixed";

  let materialCost: number, laborCost: number, durationDays: number;
  if (unitType === "per_m2") {
    materialCost = qty * matRate;
    laborCost = qty * labRate;
    durationDays = prodRate > 0 ? qty / prodRate : 0;
  } else {
    materialCost = matRate;
    laborCost = labRate;
    durationDays = prodRate;
  }

  return {
    description: item.description,
    unitType,
    quantity: qty,
    materialRate: matRate,
    laborRate: labRate,
    productivityRate: prodRate,
    materialCost,
    laborCost,
    totalCost: materialCost + laborCost,
    durationDays,
  };
}

export default function NewQuote() {
  const [, setLocation] = useLocation();
  const { data: packages } = useListPackages();
  const createQuote = useCreateQuote();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [clientName, setClientName] = useState("");
  const [zone, setZone] = useState("Bathroom");
  const [areaSqm, setAreaSqm] = useState("0");
  const [packageId, setPackageId] = useState<string>("");
  const [discountPercent, setDiscountPercent] = useState("0");
  const [difficultyFactor, setDifficultyFactor] = useState("1");
  const [notes, setNotes] = useState("");

  const selectedPkgId = packageId ? parseInt(packageId, 10) : undefined;
  const { data: pkgDetail } = useGetPackage(selectedPkgId!, {
    query: { enabled: !!selectedPkgId, queryKey: getGetPackageQueryKey(selectedPkgId!) }
  });

  const area = parseFloat(areaSqm) || 0;
  const discount = parseFloat(discountPercent) || 0;
  const difficulty = parseFloat(difficultyFactor) || 1;

  const calcItems: CalcItem[] = pkgDetail?.items?.map(pi => calcItem(pi.item, pi.item.unitType === "per_m2" ? area : 1)) ?? [];

  const totalMat = calcItems.reduce((s, i) => s + i.materialCost, 0) * difficulty;
  const totalLab = calcItems.reduce((s, i) => s + i.laborCost, 0) * difficulty;
  const subtotalBeforeDiscount = totalMat + totalLab;
  const subtotal = subtotalBeforeDiscount * (1 - discount / 100);
  const vatAmount = subtotal * 0.15;
  const finalPrice = subtotal + vatAmount;
  const estimatedDays = calcItems.reduce((s, i) => s + i.durationDays, 0);

  const handleSubmit = async () => {
    if (!clientName.trim()) { toast({ title: "Client name required", variant: "destructive" }); return; }
    if (area <= 0) { toast({ title: "Area must be greater than 0", variant: "destructive" }); return; }

    const result = await createQuote.mutateAsync({
      data: {
        clientName: clientName.trim(),
        zone,
        areaSqm: area,
        packageId: selectedPkgId ?? null,
        discountPercent: discount,
        difficultyFactor: difficulty,
        notes: notes || null,
      }
    });
    queryClient.invalidateQueries({ queryKey: getListQuotesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetRecentQuotesQueryKey() });
    toast({ title: `Quote ${result.quoteNumber} created` });
    setLocation(`/quotes/${result.id}`);
  };

  return (
    <AppLayout>
      <div className="flex-1 p-8 pt-6 space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/quotes">
            <Button variant="outline" size="icon" data-testid="button-back"><ArrowLeft className="h-4 w-4" /></Button>
          </Link>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">New Quote</h2>
            <p className="text-muted-foreground mt-0.5">Build a professional quotation in seconds</p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            {/* Client & Project Info */}
            <Card>
              <CardHeader><CardTitle>Project Details</CardTitle></CardHeader>
              <CardContent className="grid gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="client-name">Client Name</Label>
                  <Input id="client-name" data-testid="input-client-name" placeholder="e.g. Ahmed Al-Rashid" value={clientName} onChange={e => setClientName(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="zone">Zone / Area Type</Label>
                    <Select value={zone} onValueChange={setZone}>
                      <SelectTrigger id="zone" data-testid="select-zone"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {ZONES.map(z => <SelectItem key={z} value={z}>{z}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="area">Area (m²)</Label>
                    <Input id="area" data-testid="input-area" type="number" min="0" step="0.5" placeholder="0" value={areaSqm} onChange={e => setAreaSqm(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="package">Package</Label>
                  <Select value={packageId} onValueChange={setPackageId}>
                    <SelectTrigger id="package" data-testid="select-package"><SelectValue placeholder="Select a package (optional)" /></SelectTrigger>
                    <SelectContent>
                      {packages?.map(p => (
                        <SelectItem key={p.id} value={String(p.id)}>{p.code} — {p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {pkgDetail && <p className="text-xs text-muted-foreground">{pkgDetail.items?.length} items will be auto-loaded</p>}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="discount">Discount (%)</Label>
                    <Input id="discount" data-testid="input-discount" type="number" min="0" max="100" step="1" placeholder="0" value={discountPercent} onChange={e => setDiscountPercent(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="difficulty">Difficulty Factor</Label>
                    <Input id="difficulty" data-testid="input-difficulty" type="number" min="0.5" max="3" step="0.05" placeholder="1.0" value={difficultyFactor} onChange={e => setDifficultyFactor(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="notes">Notes (optional)</Label>
                  <Textarea id="notes" data-testid="input-notes" placeholder="Additional notes for this quote..." value={notes} onChange={e => setNotes(e.target.value)} rows={2} />
                </div>
              </CardContent>
            </Card>

            {/* Breakdown Table */}
            {calcItems.length > 0 && (
              <Card>
                <CardHeader><CardTitle>Item Breakdown</CardTitle></CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b text-muted-foreground text-left">
                          <th className="pb-2 font-medium">Description</th>
                          <th className="pb-2 font-medium text-center">Unit</th>
                          <th className="pb-2 font-medium text-right">Qty</th>
                          <th className="pb-2 font-medium text-right">Material</th>
                          <th className="pb-2 font-medium text-right">Labour</th>
                          <th className="pb-2 font-medium text-right">Total</th>
                          <th className="pb-2 font-medium text-right">Days</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {calcItems.map((item, i) => (
                          <tr key={i} data-testid={`row-calc-item-${i}`} className="hover:bg-muted/20">
                            <td className="py-2 text-sm">{item.description}</td>
                            <td className="py-2 text-center">
                              <Badge variant="outline" className={item.unitType === "per_m2" ? "text-blue-700 border-blue-200" : "text-purple-700 border-purple-200"}>
                                {item.unitType === "per_m2" ? "/m²" : "Fixed"}
                              </Badge>
                            </td>
                            <td className="py-2 text-right text-muted-foreground">{item.unitType === "per_m2" ? item.quantity.toFixed(1) : "—"}</td>
                            <td className="py-2 text-right">{formatCurrency(item.materialCost)}</td>
                            <td className="py-2 text-right">{formatCurrency(item.laborCost)}</td>
                            <td className="py-2 text-right font-medium">{formatCurrency(item.totalCost)}</td>
                            <td className="py-2 text-right text-muted-foreground">{item.durationDays.toFixed(1)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}

            {!pkgDetail && (
              <Card className="border-dashed">
                <CardContent className="py-8 text-center text-muted-foreground">
                  <Calculator className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  <p>Select a package above to see the item breakdown and cost calculation.</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Summary Panel */}
          <div className="space-y-4">
            <Card className="sticky top-6">
              <CardHeader><CardTitle>Quote Summary</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Material</span>
                    <span className="font-medium">{formatCurrency(totalMat)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Labour</span>
                    <span className="font-medium">{formatCurrency(totalLab)}</span>
                  </div>
                  {difficulty !== 1 && (
                    <p className="text-xs text-muted-foreground">Includes ×{difficulty} difficulty factor</p>
                  )}
                  <Separator />
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium">{formatCurrency(subtotalBeforeDiscount)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Discount ({discount}%)</span>
                      <span>-{formatCurrency(subtotalBeforeDiscount - subtotal)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">VAT (15%)</span>
                    <span className="font-medium">{formatCurrency(vatAmount)}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-base font-bold">
                    <span>Final Price</span>
                    <span className="text-primary">{formatCurrency(finalPrice)}</span>
                  </div>
                </div>

                <div className="bg-muted/60 rounded-md p-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Estimated Duration</span>
                    <span className="font-semibold">{estimatedDays.toFixed(1)} days</span>
                  </div>
                  <div className="flex justify-between mt-1">
                    <span className="text-muted-foreground">Area</span>
                    <span className="font-medium">{area.toFixed(1)} m²</span>
                  </div>
                </div>

                <Button
                  className="w-full"
                  size="lg"
                  data-testid="button-create-quote"
                  onClick={handleSubmit}
                  disabled={createQuote.isPending}
                >
                  {createQuote.isPending ? "Creating..." : "Create Quote"}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
