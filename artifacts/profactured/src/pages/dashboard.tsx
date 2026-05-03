import { useGetDashboardStats, useGetRecentQuotes } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { FileText, DollarSign, Box, TrendingUp, Building2, Receipt } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { useI18n } from "@/lib/i18n";
import { useEffect, useState } from "react";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: recentQuotes, isLoading: recentQuotesLoading } = useGetRecentQuotes();
  const { t } = useI18n();

  const [activeProjects, setActiveProjects] = useState(0);
  const [pendingInvoices, setPendingInvoices] = useState(0);

  useEffect(() => {
    fetch("/api/projects")
      .then(r => r.json())
      .then((projects: Array<{ status: string }>) => {
        setActiveProjects(projects.filter(p => p.status === "in_progress").length);
      })
      .catch(() => {});
    fetch("/api/quotes")
      .then(r => r.json())
      .then((quotes: Array<{ invoiceNumber: string | null; paymentStatus: string | null }>) => {
        setPendingInvoices(quotes.filter(q => q.invoiceNumber && q.paymentStatus !== "paid").length);
      })
      .catch(() => {});
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "accepted": return "bg-green-500/10 text-green-700 hover:bg-green-500/20";
      case "sent": return "bg-blue-500/10 text-blue-700 hover:bg-blue-500/20";
      case "rejected": return "bg-red-500/10 text-red-700 hover:bg-red-500/20";
      default: return "bg-gray-500/10 text-gray-700 hover:bg-gray-500/20";
    }
  };

  const statusLabel = (status: string) => {
    const map: Record<string, "status_draft" | "status_sent" | "status_accepted" | "status_rejected"> = {
      draft: "status_draft", sent: "status_sent", accepted: "status_accepted", rejected: "status_rejected",
    };
    return map[status] ? t(map[status]) : status.toUpperCase();
  };

  return (
    <AppLayout>
      <div className="flex-1 p-8 pt-6 space-y-8">
        <div className="flex items-center justify-between">
          <h2 className="text-3xl font-bold tracking-tight">{t("dashboard_command_center")}</h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <Card className="xl:col-span-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{t("dashboard_pipeline_value")}</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? <Skeleton className="h-8 w-24" /> : (
                <div className="text-2xl font-bold">{formatCurrency(stats?.totalRevenuePipeline || 0)}</div>
              )}
            </CardContent>
          </Card>
          <Card className="xl:col-span-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{t("dashboard_accepted_revenue")}</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? <Skeleton className="h-8 w-24" /> : (
                <div className="text-2xl font-bold text-green-600">{formatCurrency(stats?.totalAcceptedRevenue || 0)}</div>
              )}
            </CardContent>
          </Card>
          <Card className="xl:col-span-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{t("dashboard_total_quotes")}</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? <Skeleton className="h-8 w-16" /> : (
                <div className="text-2xl font-bold">{stats?.totalQuotes || 0}</div>
              )}
            </CardContent>
          </Card>
          <Card className="xl:col-span-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{t("dashboard_catalogue")}</CardTitle>
              <Box className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? <Skeleton className="h-8 w-16" /> : (
                <div className="text-2xl font-bold">{stats?.totalItems || 0} <span className="text-base font-normal text-muted-foreground">{t("dashboard_items_count")}</span></div>
              )}
            </CardContent>
          </Card>
          <Link href="/projects">
            <Card className="xl:col-span-1 cursor-pointer hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Projects</CardTitle>
                <Building2 className="h-4 w-4 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">{activeProjects}</div>
                <p className="text-xs text-muted-foreground mt-0.5">In progress</p>
              </CardContent>
            </Card>
          </Link>
          <Link href="/invoices">
            <Card className="xl:col-span-1 cursor-pointer hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Invoices</CardTitle>
                <Receipt className="h-4 w-4 text-amber-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-amber-600">{pendingInvoices}</div>
                <p className="text-xs text-muted-foreground mt-0.5">Awaiting payment</p>
              </CardContent>
            </Card>
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4">
            <CardHeader>
              <CardTitle>{t("dashboard_recent_quotes")}</CardTitle>
            </CardHeader>
            <CardContent>
              {recentQuotesLoading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : recentQuotes?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">{t("dashboard_no_recent")}</div>
              ) : (
                <div className="space-y-4">
                  {recentQuotes?.map(quote => (
                    <Link key={quote.id} href={`/quotes/${quote.id}`} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                      <div className="space-y-1">
                        <p className="text-sm font-medium leading-none">{quote.clientName}</p>
                        <p className="text-sm text-muted-foreground">{quote.quoteNumber} · {quote.zone}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-end">
                          <p className="text-sm font-medium">{formatCurrency(quote.finalPrice)}</p>
                          <p className="text-xs text-muted-foreground">{formatDate(quote.createdAt)}</p>
                        </div>
                        <Badge className={getStatusColor(quote.status)} variant="outline">
                          {statusLabel(quote.status)}
                        </Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="col-span-3">
            <CardHeader>
              <CardTitle>{t("dashboard_quote_status")}</CardTitle>
            </CardHeader>
            <CardContent>
              {statsLoading ? <Skeleton className="h-48 w-full" /> : (
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 border rounded">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-gray-400" />
                      <span className="font-medium">{t("status_draft")}</span>
                    </div>
                    <span className="font-bold">{stats?.draftQuotes || 0}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 border rounded">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-blue-500" />
                      <span className="font-medium">{t("status_sent")}</span>
                    </div>
                    <span className="font-bold">{stats?.sentQuotes || 0}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 border rounded">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-green-500" />
                      <span className="font-medium">{t("status_accepted")}</span>
                    </div>
                    <span className="font-bold">{stats?.acceptedQuotes || 0}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
