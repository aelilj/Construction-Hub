import { useState } from "react";
import { useListPackages, useCreatePackage, useUpdatePackage, useDeletePackage, getListPackagesQueryKey } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Pencil, Trash2, ChevronRight } from "lucide-react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/format";
import { useI18n } from "@/lib/i18n";

const ZONES = ["Bathroom", "Roof", "Kitchen", "Living Room", "Exterior", "Other"];

type PkgForm = { code: string; name: string; zone: string; description: string };
const emptyForm: PkgForm = { code: "", name: "", zone: "Bathroom", description: "" };

export default function PackagesList() {
  const { data: packages, isLoading } = useListPackages();
  const createPackage = useCreatePackage();
  const updatePackage = useUpdatePackage();
  const deletePackage = useDeletePackage();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useI18n();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<PkgForm>(emptyForm);

  const openCreate = () => { setEditingId(null); setForm(emptyForm); setDialogOpen(true); };
  const openEdit = (pkg: NonNullable<typeof packages>[0]) => {
    setEditingId(pkg.id);
    setForm({ code: pkg.code, name: pkg.name, zone: pkg.zone, description: pkg.description ?? "" });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const payload = { code: form.code, name: form.name, zone: form.zone, description: form.description || null };
    if (editingId) {
      await updatePackage.mutateAsync({ id: editingId, data: payload });
      toast({ title: t("packages_updated") });
    } else {
      await createPackage.mutateAsync({ data: payload });
      toast({ title: t("packages_created") });
    }
    queryClient.invalidateQueries({ queryKey: getListPackagesQueryKey() });
    setDialogOpen(false);
  };

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm(t("packages_delete_confirm"))) return;
    await deletePackage.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListPackagesQueryKey() });
    toast({ title: t("packages_deleted") });
  };

  return (
    <AppLayout>
      <div className="flex-1 p-8 pt-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">{t("nav_packages")}</h2>
            <p className="text-muted-foreground mt-1">{t("packages_subtitle")}</p>
          </div>
          <Button onClick={openCreate} data-testid="button-new-package">
            <Plus className="h-4 w-4 me-2" />
            {t("packages_new")}
          </Button>
        </div>

        <Card>
          <CardHeader><CardTitle>{t("packages_all")}</CardTitle></CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
            ) : packages?.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">{t("packages_no_yet")}</p>
                <Button className="mt-4" onClick={openCreate}><Plus className="h-4 w-4 me-2" />{t("packages_create_first")}</Button>
              </div>
            ) : (
              <div className="divide-y">
                {packages?.map(pkg => (
                  <div key={pkg.id} data-testid={`row-package-${pkg.id}`} className="flex items-center justify-between py-4 hover:bg-muted/30 px-2 rounded transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm text-primary font-medium">{pkg.code}</span>
                        <span className="font-semibold">{pkg.name}</span>
                        <span className="text-xs border rounded px-1.5 py-0.5 text-muted-foreground">{pkg.zone}</span>
                      </div>
                      {pkg.description && <p className="text-sm text-muted-foreground mt-0.5 truncate">{pkg.description}</p>}
                      <p className="text-xs text-muted-foreground mt-0.5">{formatDate(String(pkg.createdAt))}</p>
                    </div>
                    <div className="flex items-center gap-2 ms-4">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(pkg)} data-testid={`button-edit-pkg-${pkg.id}`}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" className="text-destructive" onClick={(e) => handleDelete(pkg.id, e)} data-testid={`button-delete-pkg-${pkg.id}`}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <Link href={`/packages/${pkg.id}`}>
                        <Button size="icon" variant="outline" data-testid={`button-manage-pkg-${pkg.id}`}>
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingId ? t("pkg_edit_title") : t("pkg_new_title")}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="pkg-code">{t("pkg_code")}</Label>
                  <Input id="pkg-code" data-testid="input-pkg-code" placeholder="PK-BATH-FULL" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pkg-zone">{t("pkg_zone")}</Label>
                  <Select value={form.zone} onValueChange={v => setForm(f => ({ ...f, zone: v }))}>
                    <SelectTrigger id="pkg-zone" data-testid="select-pkg-zone"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ZONES.map(z => <SelectItem key={z} value={z}>{z}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pkg-name">{t("pkg_name")}</Label>
                <Input id="pkg-name" data-testid="input-pkg-name" placeholder="Full Bathroom Waterproofing" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pkg-desc">{t("pkg_description")}</Label>
                <Textarea id="pkg-desc" data-testid="input-pkg-description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>{t("btn_cancel")}</Button>
              <Button onClick={handleSave} disabled={createPackage.isPending || updatePackage.isPending} data-testid="button-save-package">
                {editingId ? t("pkg_update_btn") : t("pkg_create_btn")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
