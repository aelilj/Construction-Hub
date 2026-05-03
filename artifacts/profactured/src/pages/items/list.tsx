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
import { useI18n } from "@/lib/i18n";

type ItemType = "Material" | "Labor" | "Tool";
type ItemPhase = "Preparation" | "Waterproofing" | "Finishing";

type ItemForm = {
  code: string;
  description: string;
  unitType: "per_m2" | "fixed";
  itemType: ItemType;
  phase: ItemPhase | "";
  category: string;
  materialRate: string;
  laborRate: string;
  productivityRate: string;
};

const emptyForm: ItemForm = { code: "", description: "", unitType: "per_m2", itemType: "Material", phase: "", category: "", materialRate: "0", laborRate: "0", productivityRate: "1" };

const itemTypeColors: Record<ItemType, string> = {
  Material: "border-blue-200 text-blue-700 bg-blue-50",
  Labor: "border-green-200 text-green-700 bg-green-50",
  Tool: "border-gray-200 text-gray-600 bg-gray-50",
};

const phaseColors: Record<ItemPhase, string> = {
  Preparation: "border-yellow-200 text-yellow-700 bg-yellow-50",
  Waterproofing: "border-blue-200 text-blue-700 bg-blue-50",
  Finishing: "border-purple-200 text-purple-700 bg-purple-50",
};

export default function ItemsList() {
  const { data: items, isLoading } = useListItems();
  const createItem = useCreateItem();
  const updateItem = useUpdateItem();
  const deleteItem = useDeleteItem();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useI18n();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ItemForm>(emptyForm);
  const [filterType, setFilterType] = useState<string>("All");

  const openCreate = () => { setEditingId(null); setForm(emptyForm); setDialogOpen(true); };
  const openEdit = (item: NonNullable<typeof items>[0]) => {
    setEditingId(item.id);
    setForm({
      code: item.code,
      description: item.description,
      unitType: item.unitType as "per_m2" | "fixed",
      itemType: item.itemType as ItemType,
      phase: (item.phase ?? "") as ItemPhase | "",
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
      itemType: form.itemType,
      phase: form.phase || null,
      category: form.category,
      materialRate: parseFloat(form.materialRate),
      laborRate: parseFloat(form.laborRate),
      productivityRate: parseFloat(form.productivityRate),
    };
    if (editingId) {
      await updateItem.mutateAsync({ id: editingId, data: payload });
      toast({ title: t("items_updated") });
    } else {
      await createItem.mutateAsync({ data: payload });
      toast({ title: t("items_created") });
    }
    queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
    setDialogOpen(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm(t("items_delete_confirm"))) return;
    await deleteItem.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
    toast({ title: t("items_deleted") });
  };

  const filteredItems = items?.filter(i => filterType === "All" || i.itemType === filterType) ?? [];
  const categories = [...new Set(filteredItems.map(i => i.category))].sort();

  return (
    <AppLayout>
      <div className="flex-1 p-8 pt-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">{t("items_title")}</h2>
            <p className="text-muted-foreground mt-1">{t("items_subtitle")}</p>
          </div>
          <Button onClick={openCreate} data-testid="button-new-item">
            <Plus className="h-4 w-4 me-2" />
            {t("items_new")}
          </Button>
        </div>

        <div className="flex gap-2 flex-wrap">
          {["All", "Material", "Labor", "Tool"].map(tp => (
            <Button
              key={tp}
              variant={filterType === tp ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterType(tp)}
            >
              {tp === "All" ? t("items_filter_all") : tp}
              {tp !== "All" && items && (
                <span className="ms-1.5 text-xs opacity-70">
                  ({items.filter(i => i.itemType === tp).length})
                </span>
              )}
            </Button>
          ))}
        </div>

        {categories.map(cat => (
          <Card key={cat}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{cat}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground text-start">
                      <th className="pb-2 font-medium text-start">{t("item_code")}</th>
                      <th className="pb-2 font-medium text-start">{t("item_description")}</th>
                      <th className="pb-2 font-medium text-center">{t("item_type")}</th>
                      <th className="pb-2 font-medium text-center">{t("item_phase")}</th>
                      <th className="pb-2 font-medium text-center">{t("item_unit_type")}</th>
                      <th className="pb-2 font-medium text-end">{t("item_mat_rate")}</th>
                      <th className="pb-2 font-medium text-end">{t("item_lab_rate")}</th>
                      <th className="pb-2 font-medium text-end">m²/day</th>
                      <th className="pb-2 font-medium"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {isLoading ? [...Array(3)].map((_, i) => (
                      <tr key={i}><td colSpan={9}><Skeleton className="h-10 w-full my-1" /></td></tr>
                    )) : filteredItems.filter(i => i.category === cat).map(item => (
                      <tr key={item.id} data-testid={`row-item-${item.id}`} className="hover:bg-muted/30">
                        <td className="py-2 font-mono text-xs text-primary">{item.code}</td>
                        <td className="py-2">{item.description}</td>
                        <td className="py-2 text-center">
                          <Badge variant="outline" className={itemTypeColors[item.itemType as ItemType] ?? ""}>
                            {item.itemType}
                          </Badge>
                        </td>
                        <td className="py-2 text-center">
                          {item.phase ? (
                            <Badge variant="outline" className={phaseColors[item.phase as ItemPhase] ?? ""}>
                              {item.phase}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="py-2 text-center">
                          <Badge variant="outline" className={item.unitType === "per_m2" ? "border-indigo-200 text-indigo-700" : "border-purple-200 text-purple-700"}>
                            {item.unitType === "per_m2" ? "/m²" : "Fixed"}
                          </Badge>
                        </td>
                        <td className="py-2 text-end">
                          {item.itemType === "Tool" ? <span className="text-muted-foreground">—</span> : formatCurrency(parseFloat(String(item.materialRate)))}
                        </td>
                        <td className="py-2 text-end">
                          {item.itemType === "Tool" ? <span className="text-muted-foreground">—</span> : formatCurrency(parseFloat(String(item.laborRate)))}
                        </td>
                        <td className="py-2 text-end text-muted-foreground">
                          {item.unitType === "per_m2" ? `${parseFloat(String(item.productivityRate))} m²/day` : `${parseFloat(String(item.productivityRate))} day(s)`}
                        </td>
                        <td className="py-2">
                          <div className="flex gap-1 justify-end">
                            <Button size="icon" variant="ghost" onClick={() => openEdit(item)}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="icon" variant="ghost" className="text-destructive" onClick={() => handleDelete(item.id)}>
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

        {!isLoading && filteredItems.length === 0 && (
          <Card>
            <CardContent className="text-center py-12">
              <p className="text-muted-foreground">{t("items_no_found")}</p>
              <Button className="mt-4" onClick={openCreate}><Plus className="h-4 w-4 me-2" />{t("items_add")}</Button>
            </CardContent>
          </Card>
        )}

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingId ? t("items_edit_title") : t("items_new_title")}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="item-code">{t("item_code")}</Label>
                  <Input id="item-code" placeholder="WP-CEM-01" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="item-category">{t("item_category")}</Label>
                  <Input id="item-category" placeholder="Waterproofing" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="item-description">{t("item_description")}</Label>
                <Input id="item-description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label>{t("item_type")}</Label>
                  <Select value={form.itemType} onValueChange={v => setForm(f => ({ ...f, itemType: v as ItemType }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Material">Material</SelectItem>
                      <SelectItem value="Labor">Labor</SelectItem>
                      <SelectItem value="Tool">Tool</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>{t("item_unit_type")}</Label>
                  <Select value={form.unitType} onValueChange={v => setForm(f => ({ ...f, unitType: v as "per_m2" | "fixed" }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="per_m2">Per m²</SelectItem>
                      <SelectItem value="fixed">Fixed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>{t("item_phase")}</Label>
                  <Select value={form.phase || "none"} onValueChange={v => setForm(f => ({ ...f, phase: v === "none" ? "" : v as ItemPhase }))}>
                    <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">—</SelectItem>
                      <SelectItem value="Preparation">Preparation</SelectItem>
                      <SelectItem value="Waterproofing">Waterproofing</SelectItem>
                      <SelectItem value="Finishing">Finishing</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {form.itemType !== "Tool" && (
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="item-mat">{t("item_mat_rate")}</Label>
                    <Input id="item-mat" type="number" min="0" step="0.01" value={form.materialRate} onChange={e => setForm(f => ({ ...f, materialRate: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="item-lab">{t("item_lab_rate")}</Label>
                    <Input id="item-lab" type="number" min="0" step="0.01" value={form.laborRate} onChange={e => setForm(f => ({ ...f, laborRate: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="item-prod">{form.unitType === "per_m2" ? "m²/day" : "Days"}</Label>
                    <Input id="item-prod" type="number" min="0" step="0.01" value={form.productivityRate} onChange={e => setForm(f => ({ ...f, productivityRate: e.target.value }))} />
                  </div>
                </div>
              )}
              {form.itemType === "Tool" && (
                <p className="text-xs text-muted-foreground bg-muted/50 rounded p-2">{t("item_tool_note")}</p>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>{t("btn_cancel")}</Button>
              <Button onClick={handleSave} disabled={createItem.isPending || updateItem.isPending}>
                {editingId ? t("item_update_btn") : t("item_create_btn")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
