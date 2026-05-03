import { useGetPackage, useListItems, useAddPackageItem, useRemovePackageItem, getGetPackageQueryKey } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { Link, useParams } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { formatCurrency } from "@/lib/format";

export default function PackageDetail() {
  const { id } = useParams<{ id: string }>();
  const pkgId = parseInt(id, 10);
  const { data: pkg, isLoading } = useGetPackage(pkgId, { query: { enabled: !!pkgId, queryKey: getGetPackageQueryKey(pkgId) } });
  const { data: allItems } = useListItems();
  const addItem = useAddPackageItem();
  const removeItem = useRemovePackageItem();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [selectedItemId, setSelectedItemId] = useState<string>("");

  const existingItemIds = new Set(pkg?.items?.map(i => i.itemId) ?? []);
  const availableItems = allItems?.filter(i => !existingItemIds.has(i.id)) ?? [];

  const handleAdd = async () => {
    if (!selectedItemId) return;
    await addItem.mutateAsync({ packageId: pkgId, data: { itemId: parseInt(selectedItemId, 10) } });
    queryClient.invalidateQueries({ queryKey: getGetPackageQueryKey(pkgId) });
    setSelectedItemId("");
    toast({ title: "Item added to package" });
  };

  const handleRemove = async (itemId: number) => {
    if (!confirm("Remove this item from the package?")) return;
    await removeItem.mutateAsync({ packageId: pkgId, itemId });
    queryClient.invalidateQueries({ queryKey: getGetPackageQueryKey(pkgId) });
    toast({ title: "Item removed" });
  };

  return (
    <AppLayout>
      <div className="flex-1 p-8 pt-6 space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/packages">
            <Button variant="outline" size="icon" data-testid="button-back"><ArrowLeft className="h-4 w-4" /></Button>
          </Link>
          <div>
            {isLoading ? <Skeleton className="h-8 w-48" /> : (
              <>
                <h2 className="text-3xl font-bold tracking-tight">{pkg?.name}</h2>
                <p className="text-muted-foreground font-mono text-sm">{pkg?.code} &middot; {pkg?.zone}</p>
              </>
            )}
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Add Item to Package</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Select value={selectedItemId} onValueChange={setSelectedItemId}>
                <SelectTrigger className="flex-1" data-testid="select-add-item">
                  <SelectValue placeholder="Select a catalogue item to add..." />
                </SelectTrigger>
                <SelectContent>
                  {availableItems.map(item => (
                    <SelectItem key={item.id} value={String(item.id)}>
                      {item.code} — {item.description}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button onClick={handleAdd} disabled={!selectedItemId || addItem.isPending} data-testid="button-add-item">
                <Plus className="h-4 w-4 mr-2" />
                Add Item
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Package Items ({pkg?.items?.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : pkg?.items?.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No items in this package yet. Add items above.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground text-left">
                      <th className="pb-2 font-medium">Code</th>
                      <th className="pb-2 font-medium">Description</th>
                      <th className="pb-2 font-medium">Unit</th>
                      <th className="pb-2 font-medium text-right">Mat. Rate</th>
                      <th className="pb-2 font-medium text-right">Lab. Rate</th>
                      <th className="pb-2 font-medium text-right">Productivity</th>
                      <th className="pb-2 font-medium"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {pkg?.items?.map((pi, idx) => (
                      <tr key={pi.id} data-testid={`row-pkg-item-${pi.id}`} className="hover:bg-muted/30">
                        <td className="py-2 font-mono text-xs text-primary">{pi.item.code}</td>
                        <td className="py-2">{pi.item.description}</td>
                        <td className="py-2">
                          <Badge variant="outline" className={pi.item.unitType === "per_m2" ? "border-blue-200 text-blue-700" : "border-purple-200 text-purple-700"}>
                            {pi.item.unitType === "per_m2" ? "/m²" : "Fixed"}
                          </Badge>
                        </td>
                        <td className="py-2 text-right">{formatCurrency(parseFloat(String(pi.item.materialRate)))}</td>
                        <td className="py-2 text-right">{formatCurrency(parseFloat(String(pi.item.laborRate)))}</td>
                        <td className="py-2 text-right text-muted-foreground">
                          {pi.item.unitType === "per_m2" ? `${parseFloat(String(pi.item.productivityRate))} m²/day` : `${parseFloat(String(pi.item.productivityRate))} day(s)`}
                        </td>
                        <td className="py-2">
                          <Button size="icon" variant="ghost" className="text-destructive" data-testid={`button-remove-pkg-item-${pi.id}`} onClick={() => handleRemove(pi.itemId)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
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
