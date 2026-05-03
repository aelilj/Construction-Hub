import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Building2, Plus } from "lucide-react";
import { Link } from "wouter";
import { formatCurrency, formatDate } from "@/lib/format";

interface Project {
  id: number;
  quoteId: number | null;
  quoteNumber: string | null;
  clientName: string;
  zone: string | null;
  contractValue: number | null;
  amountPaid: number;
  status: string;
  progressPercent: number;
  notes: string | null;
  createdAt: string;
  milestones: Array<{ id: number; name: string; completed: boolean }>;
}

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  not_started: { label: "Not Started",  color: "border-gray-200 text-gray-600 bg-gray-50" },
  in_progress:  { label: "In Progress",  color: "border-blue-200 text-blue-700 bg-blue-50" },
  on_hold:      { label: "On Hold",      color: "border-amber-200 text-amber-700 bg-amber-50" },
  completed:    { label: "Completed",    color: "border-green-200 text-green-700 bg-green-50" },
};

export default function ProjectsList() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/projects")
      .then(r => r.json())
      .then(data => setProjects(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const activeCount = projects.filter(p => p.status === "in_progress").length;
  const totalContractValue = projects.reduce((s, p) => s + (p.contractValue ?? 0), 0);
  const totalPaid = projects.reduce((s, p) => s + p.amountPaid, 0);

  return (
    <AppLayout>
      <div className="flex-1 p-8 pt-6 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <Building2 className="h-7 w-7 text-blue-600" />Projects
            </h2>
            <p className="text-muted-foreground mt-1">Track active projects, milestones, and payments.</p>
          </div>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Total Projects</p>
              <p className="text-2xl font-bold">{projects.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Active</p>
              <p className="text-2xl font-bold text-blue-600">{activeCount}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Contract Value</p>
              <p className="text-2xl font-bold">{formatCurrency(totalContractValue)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Amount Collected</p>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(totalPaid)}</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Projects</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}
              </div>
            ) : projects.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Building2 className="h-12 w-12 mx-auto mb-3 opacity-20" />
                <p>No projects yet. Projects are auto-created when you convert a quote to an invoice.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {projects.map(p => {
                  const sc = STATUS_CONFIG[p.status] ?? STATUS_CONFIG.not_started;
                  const remaining = (p.contractValue ?? 0) - p.amountPaid;
                  const completedMilestones = p.milestones.filter(m => m.completed).length;
                  return (
                    <Link key={p.id} href={`/projects/${p.id}`}>
                      <div className="p-4 border rounded-xl hover:bg-muted/30 transition-colors cursor-pointer space-y-3">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-semibold">{p.clientName}</p>
                              <Badge variant="outline" className={`text-xs ${sc.color}`}>{sc.label}</Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {p.zone ?? "—"}
                              {p.quoteNumber && <span className="ml-2 font-mono">{p.quoteNumber}</span>}
                              · {formatDate(p.createdAt)}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-bold">{formatCurrency(p.contractValue ?? 0)}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatCurrency(p.amountPaid)} paid · {formatCurrency(remaining)} remaining
                            </p>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Progress: {p.progressPercent}%</span>
                            <span>Milestones: {completedMilestones}/{p.milestones.length}</span>
                          </div>
                          <Progress value={p.progressPercent} className="h-2" />
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
