import { useState } from "react";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, ChevronDown, ChevronUp, AlertCircle, AlertTriangle } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/format";

const ZONES = ["Bathroom", "Roof", "Kitchen", "Living Room", "Exterior", "Wet Area", "Water Tank", "Other"];

// Smart defaults per zone
const ZONE_DIFFICULTY: Record<string, number> = {
  "Bathroom": 1.1, "Roof": 1.2, "Water Tank": 1.3,
  "Kitchen": 1.1, "Exterior": 1.15, "Wet Area": 1.2,
  "Living Room": 1.0, "Other": 1.0,
};
const ZONE_PROFIT_MARGIN: Record<string, number> = {
  "Bathroom": 20, "Roof": 25, "Water Tank": 30,
  "Kitchen": 20, "Exterior": 22, "Wet Area": 22,
  "Living Room": 18, "Other": 20,
};

interface CalcItem {
  description: string;
  unitType: "per_m2" | "fixed";
  itemType: string;
  phase: string | null;
  quantity: number;
  materialCost: number;
  laborCost: number;
  totalCost: number;
  durationDays: number;
}

function calcItem(item: { description: string; unitType: string; itemType: string; phase?: string | null; materialRate: string | number; laborRate: string | number; productivityRate: string | number }, qty: number): CalcItem {
  const matRate = parseFloat(String(item.materialRate));
  const labRate = parseFloat(String(item.laborRate));
  const prodRate = parseFloat(String(item.productivityRate));
  const unitType = item.unitType as "per_m2" | "fixed";
  const isTool = item.itemType === "Tool";

  let materialCost: number, laborCost: number, durationDays: number;
  if (unitType === "per_m2") {
    materialCost = isTool ? 0 : qty * matRate;
    laborCost = isTool ? 0 : qty * labRate;
    durationDays = prodRate > 0 ? qty / prodRate : 0;
  } else {
    materialCost = isTool ? 0 : matRate;
    laborCost = isTool ? 0 : labRate;
    durationDays = prodRate;
  }
  return { description: item.description, unitType, itemType: item.itemType, phase: item.phase ?? null, quantity: qty, materialCost, laborCost, totalCost: materialCost + laborCost, durationDays };
}

function calcPhaseDuration(items: CalcItem[]): number {
  const phaseMax = new Map<string, number>();
  let noPhaseMax = 0;
  let hasPhase = false;
  for (const item of items) {
    if (item.phase) {
      hasPhase = true;
      phaseMax.set(item.phase, Math.max(phaseMax.get(item.phase) ?? 0, item.durationDays));
    } else {
      noPhaseMax = Math.max(noPhaseMax, item.durationDays);
    }
  }
  if (!hasPhase) return noPhaseMax;
  let total = noPhaseMax;
  for (const d of phaseMax.values()) total += d;
  return total;
}

interface FormErrors { clientName?: string; area?: string; package?: string }

export default function NewQuote() {
  const [, setLocation] = useLocation();
  const { data: packages } = useListPackages();
  const createQuote = useCreateQuote();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [clientName, setClientName] = useState("");
  const [zone, setZone] = useState("Bathroom");
  const [areaSqm, setAreaSqm] = useState("");
  const [packageId, setPackageId] = useState<string>("");
  const [discountPercent, setDiscountPercent] = useState("0");
  const [difficultyFactor, setDifficultyFactor] = useState(String(ZONE_DIFFICULTY["Bathroom"]));
  const [profitMargin, setProfitMargin] = useState(String(ZONE_PROFIT_MARGIN["Bathroom"]));
  const [notes, setNotes] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const selectedPkgId = packageId ? parseInt(packageId, 10) : undefined;
  const { data: pkgDetail } = useGetPackage(selectedPkgId!, {
    query: { enabled: !!selectedPkgId, queryKey: getGetPackageQueryKey(selectedPkgId!) }
  });

  const handleZoneChange = (val: string) => {
    setZone(val);
    // Smart defaults: auto-apply difficulty and profit margin for the zone
    setDifficultyFactor(String(ZONE_DIFFICULTY[val] ?? 1.0));
    setProfitMargin(String(ZONE_PROFIT_MARGIN[val] ?? 20));
  };

  const handlePackageChange = (val: string) => {
    setPackageId(val);
    const pkg = packages?.find(p => String(p.id) === val);
    if (pkg) handleZoneChange(pkg.zone);
    setErrors(e => ({ ...e, package: undefined }));
  };

  const area = parseFloat(areaSqm) || 0;
  const discount = parseFloat(discountPercent) || 0;
  const difficulty = parseFloat(difficultyFactor) || 1;
  const profit = parseFloat(profitMargin) || 0;
  const lowProfit = profit < 10;

  const calcItems: CalcItem[] = pkgDetail?.items?.map(pi => calcItem(pi.item, pi.item.unitType === "per_m2" ? area : 1)) ?? [];
  const pricedItems = calcItems.filter(i => i.itemType !== "Tool");

  const rawMat = pricedItems.reduce((s, i) => s + i.materialCost, 0);
  const rawLab = pricedItems.reduce((s, i) => s + i.laborCost, 0);
  const totalMat = rawMat * difficulty;
  const totalLab = rawLab * difficulty;
  const costAfterDifficulty = totalMat + totalLab;
  const priceBeforeDiscount = costAfterDifficulty * (1 + profit / 100);
  const priceAfterDiscount = priceBeforeDiscount * (1 - discount / 100);
  const vatAmount = priceAfterDiscount * 0.15;
  const finalPrice = priceAfterDiscount + vatAmount;
  const estimatedDays = calcPhaseDuration(calcItems);

  const scopeText = pkgDetail
    ? `This quotation covers ${pkgDetail.name} for a ${area.toFixed(1)} m² ${zone.toLowerCase()} area. Scope includes: ${pricedItems.map(i => i.description.toLowerCase()).join(", ")}.`
    : "";

  const validate = (): boolean => {
    const errs: FormErrors = {};
    if (!clientName.trim()) errs.clientName = "Client name is required";
    if (!areaSqm || parseFloat(areaSqm) <= 0) errs.area = "Area must be greater than 0 m²";
    if (!packageId) errs.package = "Please select a package";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    const result = await createQuote.mutateAsync({
      data: {
        clientName: clientName.trim(),
        zone,
        areaSqm: area,
        packageId: selectedPkgId ?? null,
        discountPercent: discount,
        difficultyFactor: difficulty,
        profitMargin: profit,
        notes: notes || null,
      }
    });
    queryClient.invalidateQueries({ queryKey: getListQuotesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetRecentQuotesQueryKey() });
    toast({ title: `Quote ${result.quoteNumber} created successfully` });
    setLocation(`/quotes/${result.id}`);
  };

  return (
    <AppLayout>
      <div className="flex-1 p-8 pt-6 space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/quotes"><Button variant="outline" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">New Quote</h2>
            <p className="text-muted-foreground mt-0.5">Build a professional quotation in seconds</p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Project Details</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="client-name">Client Name <span className="text-destructive">*</span></Label>
                  <Input
                    id="client-name"
                    placeholder="e.g. Ahmed Al-Rashid"
                    value={clientName}
                    onChange={e => { setClientName(e.target.value); setErrors(er => ({ ...er, clientName: undefined })); }}
                    className={errors.clientName ? "border-destructive" : ""}
                  />
                  {errors.clientName && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.clientName}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="package">Package <span className="text-destructive">*</span></Label>
                  <Select value={packageId} onValueChange={handlePackageChange}>
                    <SelectTrigger id="package" className={errors.package ? "border-destructive" : ""}>
                      <SelectValue placeholder="Select a package..." />
                    </SelectTrigger>
                    <SelectContent>
                      {packages?.map(p => (
                        <SelectItem key={p.id} value={String(p.id)}>
                          <span className="font-mono text-xs mr-2 text-muted-foreground">{p.code}</span>{p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.package && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.package}</p>}
                  {pkgDetail && <p className="text-xs text-muted-foreground">{pkgDetail.items?.length} items · Zone: {pkgDetail.zone}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="zone">Zone <span className="text-xs text-muted-foreground">(auto-sets defaults)</span></Label>
                    <Select value={zone} onValueChange={handleZoneChange}>
                      <SelectTrigger id="zone"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {ZONES.map(z => <SelectItem key={z} value={z}>{z}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="area">Area (m²) <span className="text-destructive">*</span></Label>
                    <Input
                      id="area"
                      type="number"
                      min="0.1"
                      step="0.5"
                      placeholder="0.0"
                      value={areaSqm}
                      onChange={e => { setAreaSqm(e.target.value); setErrors(er => ({ ...er, area: undefined })); }}
                      className={errors.area ? "border-destructive" : ""}
                    />
                    {errors.area && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.area}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="profit">Profit Margin (%)</Label>
                    <Input
                      id="profit"
                      type="number"
                      min="0"
                      max="200"
                      step="1"
                      value={profitMargin}
                      onChange={e => setProfitMargin(e.target.value)}
                      className={lowProfit ? "border-orange-400" : ""}
                    />
                    {lowProfit && profit > 0 && (
                      <p className="text-xs text-orange-600 flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />⚠️ This quote may be below safe profit margin
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="difficulty">Difficulty Factor <span className="text-xs text-muted-foreground">(auto)</span></Label>
                    <Input
                      id="difficulty"
                      type="number"
                      min="0.5"
                      max="3"
                      step="0.05"
                      value={difficultyFactor}
                      onChange={e => setDifficultyFactor(e.target.value)}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mt-1"
                  onClick={() => setShowAdvanced(v => !v)}
                >
                  {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  {showAdvanced ? "Hide advanced options" : "Show advanced options"}
                </button>

                {showAdvanced && (
                  <div className="grid gap-4 pt-2 border-t">
                    <div className="space-y-1.5">
                      <Label htmlFor="discount">Discount (%)</Label>
                      <Input id="discount" type="number" min="0" max="100" step="1" placeholder="0" value={discountPercent} onChange={e => setDiscountPercent(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="notes">Notes (optional)</Label>
                      <Textarea id="notes" placeholder="Internal notes or scope clarification..." value={notes} onChange={e => setNotes(e.target.value)} rows={2} />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {scopeText && (
              <Card className="border-blue-100 bg-blue-50/40">
                <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-blue-800">Auto-Generated Scope</CardTitle></CardHeader>
                <CardContent><p className="text-sm text-blue-700">{scopeText}</p></CardContent>
              </Card>
            )}

            {showAdvanced && calcItems.length > 0 && (
              <Card>
                <CardHeader><CardTitle className="text-base">Item Breakdown</CardTitle></CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b text-muted-foreground text-left">
                          <th className="pb-2 font-medium">Description</th>
                          <th className="pb-2 font-medium text-center">Type</th>
                          <th className="pb-2 font-medium text-center">Phase</th>
                          <th className="pb-2 font-medium text-right">Material</th>
                          <th className="pb-2 font-medium text-right">Labour</th>
                          <th className="pb-2 font-medium text-right">Duration</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {calcItems.map((item, i) => (
                          <tr key={i} className={item.itemType === "Tool" ? "opacity-50" : ""}>
                            <td className="py-2 text-sm">{item.description}</td>
                            <td className="py-2 text-center">
                              <Badge variant="outline" className={
                                item.itemType === "Material" ? "border-blue-200 text-blue-700" :
                                item.itemType === "Labor" ? "border-green-200 text-green-700" :
                                "border-gray-200 text-gray-500"
                              }>{item.itemType}</Badge>
                            </td>
                            <td className="py-2 text-center text-xs text-muted-foreground">{item.phase ?? "—"}</td>
                            <td className="py-2 text-right">{item.itemType === "Tool" ? "—" : formatCurrency(item.materialCost)}</td>
                            <td className="py-2 text-right">{item.itemType === "Tool" ? "—" : formatCurrency(item.laborCost)}</td>
                            <td className="py-2 text-right text-muted-foreground">{item.durationDays.toFixed(1)}d</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}

            {!pkgDetail && (
              <div className="border-2 border-dashed border-muted rounded-lg p-8 text-center text-muted-foreground">
                <p className="text-sm">Select a package above to preview the cost calculation.</p>
              </div>
            )}
          </div>

          {/* Summary Panel */}
          <div>
            <Card className="sticky top-6">
              <CardHeader><CardTitle>Quote Summary</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {lowProfit && profit >= 0 && (
                  <Alert className="border-orange-200 bg-orange-50 py-2">
                    <AlertTriangle className="h-4 w-4 text-orange-600" />
                    <AlertDescription className="text-xs text-orange-700">
                      ⚠️ This quote may be below safe profit margin
                    </AlertDescription>
                  </Alert>
                )}
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Material Cost</span>
                    <span>{formatCurrency(totalMat)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Labour Cost</span>
                    <span>{formatCurrency(totalLab)}</span>
                  </div>
                  {difficulty !== 1 && (
                    <p className="text-xs text-muted-foreground">×{difficulty} difficulty factor applied</p>
                  )}
                  <Separator />
                  {profit > 0 && (
                    <div className="flex justify-between text-orange-600">
                      <span>+ Profit ({profit}%)</span>
                      <span>+{formatCurrency(costAfterDifficulty * (profit / 100))}</span>
                    </div>
                  )}
                  {discount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>− Discount ({discount}%)</span>
                      <span>-{formatCurrency(priceBeforeDiscount * (discount / 100))}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">VAT (15%)</span>
                    <span>{formatCurrency(vatAmount)}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-base font-bold">
                    <span>Final Price</span>
                    <span className="text-primary">{formatCurrency(finalPrice)}</span>
                  </div>
                </div>

                <div className="bg-muted/50 rounded-md p-3 space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Project Duration</span>
                    <span className="font-semibold">{estimatedDays.toFixed(1)} days</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Area</span>
                    <span className="font-medium">{area.toFixed(1)} m²</span>
                  </div>
                  {calcItems.filter(i => i.itemType === "Tool").length > 0 && (
                    <p className="text-xs text-muted-foreground pt-1">
                      {calcItems.filter(i => i.itemType === "Tool").length} tool(s) not priced
                    </p>
                  )}
                </div>

                {Object.keys(errors).length > 0 && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="text-xs">Please fix the errors above before creating the quote.</AlertDescription>
                  </Alert>
                )}

                <Button className="w-full" size="lg" onClick={handleSubmit} disabled={createQuote.isPending}>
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
