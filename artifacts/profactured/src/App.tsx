import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider } from "@/components/ui/sidebar";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import QuotesList from "@/pages/quotes/list";
import NewQuote from "@/pages/quotes/new";
import QuoteDetail from "@/pages/quotes/detail";
import QuotePrint from "@/pages/quotes/print";
import PackagesList from "@/pages/packages/list";
import PackageDetail from "@/pages/packages/detail";
import ItemsList from "@/pages/items/list";
import SystemsPage from "@/pages/systems/index";
import SettingsPage from "@/pages/settings/index";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/quotes" component={QuotesList} />
      <Route path="/quotes/new" component={NewQuote} />
      <Route path="/quotes/:id/print" component={QuotePrint} />
      <Route path="/quotes/:id" component={QuoteDetail} />
      <Route path="/packages" component={PackagesList} />
      <Route path="/packages/:id" component={PackageDetail} />
      <Route path="/items" component={ItemsList} />
      <Route path="/systems" component={SystemsPage} />
      <Route path="/settings" component={SettingsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SidebarProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
        </SidebarProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
