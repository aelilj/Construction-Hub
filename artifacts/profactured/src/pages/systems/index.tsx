import { useState } from "react";
import { useListPackages, useGetPackage, getGetPackageQueryKey } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronDown, ChevronRight, Layers, Tag } from "lucide-react";

const itemTypeColors: Record<string, string> = {
  Material: "border-blue-200 text-blue-700 bg-blue-50",
  Labor: "border-green-200 text-green-700 bg-green-50",
  Tool: "border-gray-200 text-gray-600 bg-gray-50",
};

const phaseColors: Record<string, string> = {
  Preparation: "border-yellow-200 text-yellow-700 bg-yellow-50",
  Waterproofing: "border-blue-200 text-blue-700 bg-blue-50",
  Finishing: "border-purple-200 text-purple-700 bg-purple-50",
};

function SystemCard({ pkg }: { pkg: { id: number; code: string; name: string; zone: string; description?: string | null } }) {
  const [expanded, setExpanded] = useState(false);
  const { data: detail, isLoading } = useGetPackage(pkg.id, {
    query: { enabled: expanded, queryKey: getGetPackageQueryKey(pkg.id) }
  });

  const phases = ["Preparation", "Waterproofing", "Finishing"];

  const itemsByPhase = (detail?.items ?? []).reduce<Record<string, NonNullable<typeof detail>["items"]>>((acc, pi) => {
    const phase = pi.item.phase ?? "Unassigned";
    if (!acc[phase]) acc[phase] = [];
    acc[phase].push(pi);
    return acc;
  }, {});

  return (
    <Card className="overflow-hidden">
      <button
        type="button"
        className="w-full text-left px-6 py-4 hover:bg-muted/40 transition-colors"
        onClick={() => setExpanded(v => !v)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary/10 rounded-md flex items-center justify-center">
              <Layers className="h-4 w-4 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground">{pkg.name}</span>
                <Badge variant="outline" className="font-mono text-xs">{pkg.code}</Badge>
                <Badge variant="outline" className="text-xs">{pkg.zone}</Badge>
              </div>
              {pkg.description && (
                <p className="text-sm text-muted-foreground mt-0.5">{pkg.description}</p>
              )}
            </div>
          </div>
          {expanded ? (
            <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
          ) : (
            <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t">
          {isLoading ? (
            <div className="px-6 py-4 space-y-2">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}
            </div>
          ) : detail?.items && detail.items.length > 0 ? (
            <div className="px-6 py-4 space-y-5">
              {/* Phase-grouped display */}
              {[...phases, "Unassigned"].map(phase => {
                const phaseItems = itemsByPhase[phase];
                if (!phaseItems?.length) return null;
                return (
                  <div key={phase}>
                    <div className="flex items-center gap-2 mb-2">
                      <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {phase === "Unassigned" ? "No Phase Assigned" : phase}
                      </span>
                      {phase !== "Unassigned" && (
                        <Badge variant="outline" className={`text-xs ${phaseColors[phase] ?? ""}`}>
                          Phase
                        </Badge>
                      )}
                    </div>
                    <div className="rounded-lg border overflow-hidden">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-muted/50 text-muted-foreground text-xs">
                            <th className="text-left px-3 py-2 font-medium">Code</th>
                            <th className="text-left px-3 py-2 font-medium">Description</th>
                            <th className="text-center px-3 py-2 font-medium">Type</th>
                            <th className="text-center px-3 py-2 font-medium">Unit</th>
                            <th className="text-right px-3 py-2 font-medium">Mat. Rate</th>
                            <th className="text-right px-3 py-2 font-medium">Lab. Rate</th>
                            <th className="text-right px-3 py-2 font-medium">Productivity</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {phaseItems.map(pi => (
                            <tr key={pi.id} className="hover:bg-muted/20">
                              <td className="px-3 py-2 font-mono text-xs text-primary">{pi.item.code}</td>
                              <td className="px-3 py-2">{pi.item.description}</td>
                              <td className="px-3 py-2 text-center">
                                <Badge variant="outline" className={`text-xs ${itemTypeColors[pi.item.itemType] ?? ""}`}>
                                  {pi.item.itemType}
                                </Badge>
                              </td>
                              <td className="px-3 py-2 text-center">
                                <Badge variant="outline" className="text-xs">
                                  {pi.item.unitType === "per_m2" ? "/m²" : "Fixed"}
                                </Badge>
                              </td>
                              <td className="px-3 py-2 text-right text-muted-foreground">
                                {pi.item.itemType === "Tool" ? "—" : `$${parseFloat(String(pi.item.materialRate)).toFixed(2)}`}
                              </td>
                              <td className="px-3 py-2 text-right text-muted-foreground">
                                {pi.item.itemType === "Tool" ? "—" : `$${parseFloat(String(pi.item.laborRate)).toFixed(2)}`}
                              </td>
                              <td className="px-3 py-2 text-right text-muted-foreground">
                                {pi.item.unitType === "per_m2"
                                  ? `${parseFloat(String(pi.item.productivityRate))} m²/day`
                                  : `${parseFloat(String(pi.item.productivityRate))} day(s)`}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="px-6 py-6 text-center text-muted-foreground text-sm">
              No items in this system yet. Add items via the Packages page.
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

export default function SystemsPage() {
  const { data: packages, isLoading } = useListPackages();

  return (
    <AppLayout>
      <div className="flex-1 p-8 pt-6 space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Systems</h2>
          <p className="text-muted-foreground mt-1">
            Read-only reference of all waterproofing and construction systems. Click a system to view its workflow and items by phase.
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}
          </div>
        ) : packages?.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Layers className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No systems defined yet.</p>
              <p className="text-sm text-muted-foreground mt-1">Create packages in the Packages page to define systems.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {packages?.map(pkg => (
              <SystemCard key={pkg.id} pkg={pkg} />
            ))}
          </div>
        )}

        <Card className="border-dashed border-muted-foreground/30 bg-muted/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">How phases affect duration</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-1">
            <p><strong className="text-foreground">Preparation → Waterproofing → Finishing</strong> — each phase runs sequentially.</p>
            <p>Within each phase, items can run in parallel, so we take the <strong className="text-foreground">MAX</strong> duration per phase.</p>
            <p>Total project duration = <strong className="text-foreground">sum of MAX durations across phases</strong>.</p>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
