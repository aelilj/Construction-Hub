import { useState } from "react";
import { useListItems, useCreateItem, useUpdateItem, useDeleteItem, getListItemsQueryKey } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/format";

type ItemForm = {
  code: string;
  description: string;
  unitType: "per_m2" | "fixed";
  category: string;
  materialRate: string;
  laborRate: string;
  productivityRate: string;
};

const emptyForm: ItemForm = { code: "", description: "", unitType: "per_m2", category: "", materialRate: "0", laborRate: "0", productivityRate: "1" };

export default function ItemsList() {
  const { data: items, isLoading } = useListItems();
  const createItem = useCreateItem();
  const updateItem = useUpdateItem();
  const deleteItem = useDeleteItem();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ItemForm>(emptyForm);

  const openCreate = () => { setEditingId(null); setForm(emptyForm); setDialogOpen(true); };
  const openEdit = (item: NonNullable<typeof items>[0]) => {
    setEditingId(item.id);
    setForm({
      code: item.code,
      description: item.description,
      unitType: item.unitType as "per_m2" | "fixed",
      category: item.category,
      materialRate: String(item.materialRate),
      laborRate: String(item.laborRate),
      productivityRate: String(item.productivityRate),
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const payload = {
      code: form.code,
      description: form.description,
      unitType: form.unitType,
      category: form.category,
      materialRate: parseFloat(form.materialRate),
      laborRate: parseFloat(form.laborRate),
      productivityRate: parseFloat(form.productivityRate),
    };
    if (editingId) {
      await updateItem.mutateAsync({ id: editingId, data: payload });
      toast({ title: "Item updated" });
    } else {
      await createItem.mutateAsync({ data: payload });
      toast({ title: "Item created" });
    }
    queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
    setDialogOpen(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this item?")) return;
    await deleteItem.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
    toast({ title: "Item deleted" });
  };

  const categories = [...new Set(items?.map(i => i.category) ?? [])].sort();

  return (
    <AppLayout>
      <div className="flex-1 p-8 pt-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Catalogue Items</h2>
            <p className="text-muted-foreground mt-1">Manage base materials and labour units</p>
          </div>
          <Button onClick={openCreate} data-testid="button-new-item">
            <Plus className="h-4 w-4 mr-2" />
            New Item
          </Button>
        </div>

        {categories.map(cat => (
          <Card key={cat}>
            <CardHeader>
              <CardTitle className="text-base">{cat}</CardTitle>
            </CardHeader>
            <CardContent>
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
                    {isLoading ? [...Array(3)].map((_, i) => (
                      <tr key={i}><td colSpan={7}><Skeleton className="h-10 w-full my-1" /></td></tr>
                    )) : items?.filter(i => i.category === cat).map(item => (
                      <tr key={item.id} data-testid={`row-item-${item.id}`} className="hover:bg-muted/30">
                        <td className="py-2 font-mono text-xs text-primary">{item.code}</td>
                        <td className="py-2">{item.description}</td>
                        <td className="py-2">
                          <Badge variant="outline" className={item.unitType === "per_m2" ? "border-blue-200 text-blue-700" : "border-purple-200 text-purple-700"}>
                            {item.unitType === "per_m2" ? "/m²" : "Fixed"}
                          </Badge>
                        </td>
                        <td className="py-2 text-right">{formatCurrency(parseFloat(String(item.materialRate)))}</td>
                        <td className="py-2 text-right">{formatCurrency(parseFloat(String(item.laborRate)))}</td>
                        <td className="py-2 text-right text-muted-foreground">
                          {item.unitType === "per_m2" ? `${parseFloat(String(item.productivityRate))} m²/day` : `${parseFloat(String(item.productivityRate))} day(s)`}
                        </td>
                        <td className="py-2">
                          <div className="flex gap-1 justify-end">
                            <Button size="icon" variant="ghost" onClick={() => openEdit(item)} data-testid={`button-edit-item-${item.id}`}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="icon" variant="ghost" className="text-destructive" onClick={() => handleDelete(item.id)} data-testid={`button-delete-item-${item.id}`}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        ))}

        {!isLoading && items?.length === 0 && (
          <Card>
            <CardContent className="text-center py-12">
              <p className="text-muted-foreground">No items in catalogue yet.</p>
              <Button className="mt-4" onClick={openCreate}><Plus className="h-4 w-4 mr-2" />Add First Item</Button>
            </CardContent>
          </Card>
        )}

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Item" : "New Catalogue Item"}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="item-code">Item Code</Label>
                  <Input id="item-code" data-testid="input-item-code" placeholder="WP-CEM-01" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="item-category">Category</Label>
                  <Input id="item-category" data-testid="input-item-category" placeholder="Waterproofing" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="item-description">Description</Label>
                <Input id="item-description" data-testid="input-item-description" placeholder="Cementitious waterproofing membrane" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="item-unit">Unit Type</Label>
                <Select value={form.unitType} onValueChange={v => setForm(f => ({ ...f, unitType: v as "per_m2" | "fixed" }))}>
                  <SelectTrigger id="item-unit" data-testid="select-item-unit">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="per_m2">Per m²</SelectItem>
                    <SelectItem value="fixed">Fixed (lump sum)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="item-mat">Material Rate</Label>
                  <Input id="item-mat" data-testid="input-item-material-rate" type="number" min="0" step="0.01" value={form.materialRate} onChange={e => setForm(f => ({ ...f, materialRate: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="item-lab">Labour Rate</Label>
                  <Input id="item-lab" data-testid="input-item-labor-rate" type="number" min="0" step="0.01" value={form.laborRate} onChange={e => setForm(f => ({ ...f, laborRate: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="item-prod">{form.unitType === "per_m2" ? "m²/day" : "Days"}</Label>
                  <Input id="item-prod" data-testid="input-item-productivity" type="number" min="0" step="0.01" value={form.productivityRate} onChange={e => setForm(f => ({ ...f, productivityRate: e.target.value }))} />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={createItem.isPending || updateItem.isPending} data-testid="button-save-item">
                {editingId ? "Update" : "Create"} Item
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
