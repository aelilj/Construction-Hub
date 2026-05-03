import { useEffect, useState } from "react";
import { useParams, Link } from "wouter";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, CheckCircle, Circle, Building2, DollarSign, TrendingUp } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";

interface Milestone {
  id: number;
  name: string;
  completed: boolean;
  completed_at: string | null;
  sort_order: number;
}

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
  updatedAt: string;
  milestones: Milestone[];
}

const STATUS_OPTIONS = [
  { value: "not_started", label: "Not Started" },
  { value: "in_progress",  label: "In Progress" },
  { value: "on_hold",      label: "On Hold" },
  { value: "completed",    label: "Completed" },
];

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  not_started: { label: "Not Started",  color: "border-gray-200 text-gray-600 bg-gray-50" },
  in_progress:  { label: "In Progress",  color: "border-blue-200 text-blue-700 bg-blue-50" },
  on_hold:      { label: "On Hold",      color: "border-amber-200 text-amber-700 bg-amber-50" },
  completed:    { label: "Completed",    color: "border-green-200 text-green-700 bg-green-50" },
};

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const projectId = parseInt(id, 10);
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesValue, setNotesValue] = useState("");
  const [progressValue, setProgressValue] = useState(0);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const { toast } = useToast();

  const load = () => {
    fetch(`/api/projects/${projectId}`)
      .then(r => r.json())
      .then(p => {
        setProject(p);
        setProgressValue(p.progressPercent ?? 0);
        setNotesValue(p.notes ?? "");
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [projectId]);

  const update = async (payload: Record<string, unknown>) => {
    setSaving(true);
    try {
      const r = await fetch(`/api/projects/${projectId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const updated = await r.json();
      setProject(updated);
      return updated;
    } catch { toast({ title: "Failed to save", variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleStatusChange = async (status: string) => {
    await update({ status });
    toast({ title: `Status updated to ${STATUS_OPTIONS.find(o => o.value === status)?.label}` });
  };

  const handleProgressSave = async () => {
    await update({ progressPercent: progressValue });
    toast({ title: "Progress updated" });
  };

  const handleNotesSave = async () => {
    await update({ notes: notesValue });
    setEditingNotes(false);
    toast({ title: "Notes saved" });
  };

  const handleToggleMilestone = async (milestoneId: number) => {
    setSaving(true);
    try {
      const r = await fetch(`/api/projects/${projectId}/milestones/${milestoneId}/toggle`, { method: "POST" });
      const updated = await r.json();
      setProject(prev => prev ? {
        ...prev,
        milestones: prev.milestones.map(m => m.id === milestoneId ? { ...m, completed: updated.completed, completed_at: updated.completed_at } : m),
      } : prev);
    } catch { toast({ title: "Failed", variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleRecordPayment = async () => {
    const amount = parseFloat(paymentAmount);
    if (!amount || amount <= 0) return;
    const newPaid = (project?.amountPaid ?? 0) + amount;
    await update({ amountPaid: newPaid });
    setPaymentOpen(false);
    setPaymentAmount("");
    toast({ title: `Payment of ${formatCurrency(amount)} recorded` });
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex-1 p-8 pt-6 space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-64 w-full" />
        </div>
      </AppLayout>
    );
  }

  if (!project) {
    return (
      <AppLayout>
        <div className="flex-1 p-8 text-center">
          <p className="text-muted-foreground">Project not found.</p>
          <Link href="/projects"><Button className="mt-4">Back to Projects</Button></Link>
        </div>
      </AppLayout>
    );
  }

  const sc = STATUS_CONFIG[project.status] ?? STATUS_CONFIG.not_started;
  const contractValue = project.contractValue ?? 0;
  const remaining = contractValue - project.amountPaid;
  const paymentPct = contractValue > 0 ? (project.amountPaid / contractValue) * 100 : 0;
  const completedMilestones = project.milestones.filter(m => m.completed).length;

  return (
    <AppLayout>
      <div className="flex-1 p-8 pt-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <Link href="/projects">
              <Button variant="outline" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
            </Link>
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-3xl font-bold">{project.clientName}</h2>
                <Badge variant="outline" className={sc.color}>{sc.label}</Badge>
              </div>
              <p className="text-muted-foreground text-sm mt-0.5">
                {project.zone ?? "—"}{project.quoteNumber && <span className="ml-2 font-mono">{project.quoteNumber}</span>}
                {" · "}Created {formatDate(project.createdAt)}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Select value={project.status} onValueChange={handleStatusChange} disabled={saving}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button onClick={() => setPaymentOpen(true)}>
              <DollarSign className="h-4 w-4 mr-2" />Record Payment
            </Button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            {/* Milestones */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Milestones</span>
                  <span className="text-sm font-normal text-muted-foreground">{completedMilestones}/{project.milestones.length} completed</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {project.milestones.map(m => (
                  <div
                    key={m.id}
                    onClick={() => !saving && handleToggleMilestone(m.id)}
                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${m.completed ? "bg-green-50 border-green-200" : "bg-gray-50 border-gray-200 hover:border-gray-300"}`}
                  >
                    {m.completed
                      ? <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
                      : <Circle className="h-5 w-5 text-gray-400 shrink-0" />
                    }
                    <div className="flex-1">
                      <p className={`font-medium text-sm ${m.completed ? "text-green-700 line-through" : "text-gray-700"}`}>{m.name}</p>
                      {m.completed && m.completed_at && (
                        <p className="text-xs text-green-600">{formatDate(m.completed_at)}</p>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Progress */}
            <Card>
              <CardHeader><CardTitle>Project Progress</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Overall Completion</span>
                    <span className="font-bold">{progressValue}%</span>
                  </div>
                  <Progress value={progressValue} className="h-3" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Adjust Progress</Label>
                  <Slider
                    value={[progressValue]}
                    onValueChange={([v]) => setProgressValue(v)}
                    min={0} max={100} step={5}
                    className="w-full"
                  />
                  <div className="flex gap-2">
                    {[0, 25, 50, 75, 100].map(v => (
                      <button key={v} onClick={() => setProgressValue(v)} className={`text-xs px-2 py-1 rounded border transition ${progressValue === v ? "bg-primary text-primary-foreground border-primary" : "border-gray-200 hover:border-gray-300"}`}>{v}%</button>
                    ))}
                  </div>
                </div>
                <Button size="sm" onClick={handleProgressSave} disabled={saving || progressValue === project.progressPercent}>
                  Save Progress
                </Button>
              </CardContent>
            </Card>

            {/* Notes */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Project Notes</CardTitle>
                  {!editingNotes && (
                    <Button size="sm" variant="outline" onClick={() => { setNotesValue(project.notes ?? ""); setEditingNotes(true); }}>
                      Edit Notes
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {editingNotes ? (
                  <div className="space-y-3">
                    <Textarea value={notesValue} onChange={e => setNotesValue(e.target.value)} rows={5} />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={handleNotesSave} disabled={saving}>Save</Button>
                      <Button size="sm" variant="outline" onClick={() => setEditingNotes(false)}>Cancel</Button>
                    </div>
                  </div>
                ) : project.notes ? (
                  <p className="text-sm text-muted-foreground whitespace-pre-line">{project.notes}</p>
                ) : (
                  <p className="text-sm text-muted-foreground italic">No notes yet.</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Financial Summary */}
          <div>
            <Card className="sticky top-6">
              <CardHeader><CardTitle>Financial Overview</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Contract Value</span>
                    <span className="font-bold">{formatCurrency(contractValue)}</span>
                  </div>
                  <div className="flex justify-between text-green-600">
                    <span>Amount Paid</span>
                    <span className="font-bold">{formatCurrency(project.amountPaid)}</span>
                  </div>
                  <div className="flex justify-between text-orange-600">
                    <span>Remaining</span>
                    <span className="font-bold">{formatCurrency(remaining)}</span>
                  </div>
                  <Separator />
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Payment collected</span>
                      <span>{paymentPct.toFixed(0)}%</span>
                    </div>
                    <Progress value={paymentPct} className="h-2" />
                  </div>
                </div>

                <Separator />

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Status</span>
                    <Badge variant="outline" className={`text-xs ${sc.color}`}>{sc.label}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-medium">{project.progressPercent}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Milestones</span>
                    <span className="font-medium">{completedMilestones}/{project.milestones.length}</span>
                  </div>
                </div>

                {project.quoteId ? (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground text-center">
                      Payments sync automatically from the invoice.
                    </p>
                    <Link href={`/invoices/${project.quoteId}`}>
                      <Button className="w-full" variant="outline">
                        <DollarSign className="h-4 w-4 mr-2" />Manage Payments on Invoice
                      </Button>
                    </Link>
                    <Link href={`/quotes/${project.quoteId}`}>
                      <Button variant="outline" className="w-full" size="sm">View Original Quote</Button>
                    </Link>
                  </div>
                ) : (
                  <Button className="w-full" onClick={() => setPaymentOpen(true)}>
                    <DollarSign className="h-4 w-4 mr-2" />Record Payment
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Record Payment Dialog */}
      <Dialog open={paymentOpen} onOpenChange={setPaymentOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-muted-foreground">
              Remaining balance: <strong>{formatCurrency(remaining)}</strong>
            </p>
            <div className="space-y-1.5">
              <Label>Payment Amount (﷼)</Label>
              <Input type="number" min="0" step="100" value={paymentAmount} onChange={e => setPaymentAmount(e.target.value)} placeholder="0.00" />
            </div>
            <div className="flex gap-2">
              {[25, 50, 100].map(pct => (
                <button key={pct} onClick={() => setPaymentAmount(String((contractValue * pct / 100).toFixed(0)))} className="text-xs px-3 py-1.5 border rounded hover:bg-muted transition">
                  {pct}%
                </button>
              ))}
              <button onClick={() => setPaymentAmount(String(remaining.toFixed(0)))} className="text-xs px-3 py-1.5 border rounded hover:bg-muted transition">
                Full remaining
              </button>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPaymentOpen(false)}>Cancel</Button>
            <Button onClick={handleRecordPayment} disabled={saving || !paymentAmount}>Record</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
