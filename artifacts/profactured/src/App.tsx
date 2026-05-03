import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, useClerk, useAuth } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider } from "@/components/ui/sidebar";
import { I18nProvider, useI18n } from "@/lib/i18n";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import QuotesList from "@/pages/quotes/list";
import NewQuote from "@/pages/quotes/new";
import QuoteDetail from "@/pages/quotes/detail";
import QuotePrint from "@/pages/quotes/print";
import QuoteDesign from "@/pages/quotes/design";
import PublicQuotePage from "@/pages/quotes/public";
import InvoicesList from "@/pages/invoices/list";
import InvoiceDetail from "@/pages/invoices/detail";
import ProjectsList from "@/pages/projects/list";
import ProjectDetail from "@/pages/projects/detail";
import PackagesList from "@/pages/packages/list";
import PackageDetail from "@/pages/packages/detail";
import ItemsList from "@/pages/items/list";
import SystemsPage from "@/pages/systems/index";
import SettingsPage from "@/pages/settings/index";
import OnboardingPage from "@/pages/onboarding/index";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

if (!clerkPubKey) throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/company-logo.png`,
  },
  variables: {
    colorPrimary: "#ea580c",
    colorForeground: "#111827",
    colorMutedForeground: "#6b7280",
    colorBackground: "#ffffff",
    colorInput: "#f9fafb",
    colorInputForeground: "#111827",
    colorDanger: "#dc2626",
    colorNeutral: "#e5e7eb",
    fontFamily: "Inter, 'Noto Sans Arabic', sans-serif",
    borderRadius: "0.5rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-white rounded-2xl w-[440px] max-w-full overflow-hidden shadow-2xl",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-gray-900 font-bold text-xl",
    headerSubtitle: "text-gray-500 text-sm",
    socialButtonsBlockButtonText: "text-gray-700 font-medium",
    formFieldLabel: "text-gray-700 font-medium text-sm",
    footerActionLink: "text-orange-600 hover:text-orange-700 font-semibold",
    footerActionText: "text-gray-500",
    dividerText: "text-gray-400 text-sm",
    identityPreviewEditButton: "text-orange-600",
    formFieldSuccessText: "text-green-600 text-sm",
    alertText: "text-gray-700 text-sm",
    logoBox: "flex justify-center mb-2",
    logoImage: "h-10 w-auto",
    socialButtonsBlockButton: "border border-gray-200 hover:bg-gray-50 text-sm",
    formButtonPrimary: "bg-orange-600 hover:bg-orange-700 text-white font-semibold",
    formFieldInput: "border border-gray-200 bg-gray-50 text-gray-900",
    footerAction: "bg-gray-50 rounded-b-2xl",
    dividerLine: "bg-gray-200",
    alert: "bg-red-50 border border-red-100 rounded-lg",
    otpCodeFieldInput: "border border-gray-200",
    formFieldRow: "",
    main: "gap-4",
  },
};

function SignInPage() {
  const { dir } = useI18n();
  return (
    <div className="min-h-screen flex flex-col lg:flex-row" dir={dir}>
      <div className="hidden lg:flex flex-col justify-center items-start px-16 py-12 flex-1 bg-gradient-to-br from-gray-950 to-gray-900 border-e border-gray-800">
        <div className="mb-10">
          <img src={`${basePath}/company-logo.png`} alt="ProFactured" className="h-14 w-auto brightness-0 invert" />
        </div>
        <h1 className="text-white text-4xl font-black leading-tight mb-5">
          Saudi Arabia's Leading<br />
          <span className="text-orange-500">Construction Quotation</span><br />
          Platform
        </h1>
        <p className="text-gray-400 text-base leading-relaxed mb-8">
          Generate professional client quotes, track costs internally, and close more deals — all in Saudi Riyals.
        </p>
        <div className="flex items-center gap-4 text-sm text-gray-500">
          <span>﷼ SAR Currency</span>
          <span>·</span>
          <span>Phase-based Scoping</span>
          <span>·</span>
          <span>Internal Costing</span>
        </div>
      </div>
      <div className="flex flex-col justify-center items-center px-6 py-12 flex-1 bg-gray-50">
        <SignIn
          routing="path"
          path={`${basePath}/sign-in`}
          signUpUrl={`${basePath}/sign-up`}
          appearance={clerkAppearance}
        />
      </div>
    </div>
  );
}

function SignUpPage() {
  const { dir } = useI18n();
  return (
    <div className="min-h-screen flex flex-col lg:flex-row" dir={dir}>
      <div className="hidden lg:flex flex-col justify-center items-start px-16 py-12 flex-1 bg-gradient-to-br from-gray-950 to-gray-900 border-e border-gray-800">
        <div className="mb-10">
          <img src={`${basePath}/company-logo.png`} alt="ProFactured" className="h-14 w-auto brightness-0 invert" />
        </div>
        <h1 className="text-white text-4xl font-black leading-tight mb-5">
          Start Winning More<br />
          <span className="text-orange-500">Construction Deals</span><br />
          in Saudi Arabia
        </h1>
        <p className="text-gray-400 text-base leading-relaxed mb-8">
          Join contractors and waterproofing specialists who use ProFactured to create professional quotes that win clients.
        </p>
        <div className="space-y-3">
          {["Free to get started", "SAR pricing out of the box", "Client PDFs in minutes"].map((feat) => (
            <div key={feat} className="flex items-center gap-2 text-sm text-gray-300">
              <span className="text-orange-500">✓</span> {feat}
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col justify-center items-center px-6 py-12 flex-1 bg-gray-50">
        <SignUp
          routing="path"
          path={`${basePath}/sign-up`}
          signInUrl={`${basePath}/sign-in`}
          appearance={clerkAppearance}
        />
      </div>
    </div>
  );
}

interface UserProfile {
  clerkUserId: string;
  onboardingCompleted: boolean;
  userType: string | null;
  language: string;
}

function useUserProfile(enabled: boolean) {
  return useQuery<UserProfile>({
    queryKey: ["user-profile"],
    queryFn: async () => {
      const res = await fetch("/api/user/profile");
      if (!res.ok) throw new Error("Failed to fetch profile");
      return res.json();
    },
    enabled,
    staleTime: 2 * 60 * 1000,
    retry: 1,
  });
}

function ProtectedPage({ children }: { children: React.ReactNode }) {
  const { isSignedIn, isLoaded } = useAuth();
  const { data: profile, isLoading } = useUserProfile(isLoaded && !!isSignedIn);
  const { t, dir } = useI18n();
  const [location] = useLocation();

  if (!isLoaded || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background" dir={dir}>
        <div className="text-muted-foreground text-sm">{t("loading")}</div>
      </div>
    );
  }
  if (!isSignedIn) return <Redirect to="/sign-in" />;
  if (!profile?.onboardingCompleted && !location.startsWith("/onboarding")) {
    return <Redirect to="/onboarding" />;
  }
  return <>{children}</>;
}

function OnboardingGate() {
  const { isSignedIn, isLoaded } = useAuth();
  const { data: profile, isLoading } = useUserProfile(isLoaded && !!isSignedIn);

  if (!isLoaded || isLoading) return null;
  if (!isSignedIn) return <Redirect to="/sign-in" />;
  if (profile?.onboardingCompleted) return <Redirect to="/dashboard" />;
  return <OnboardingPage />;
}

function HomeRoute() {
  const { isSignedIn, isLoaded } = useAuth();
  const { data: profile } = useUserProfile(isLoaded && !!isSignedIn);

  if (isLoaded && isSignedIn) {
    if (profile?.onboardingCompleted) return <Redirect to="/dashboard" />;
    return <Redirect to="/onboarding" />;
  }
  return <Landing />;
}

function ClerkQueryCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevRef = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    return addListener(({ user }) => {
      const id = user?.id ?? null;
      if (prevRef.current !== undefined && prevRef.current !== id) qc.clear();
      prevRef.current = id;
    });
  }, [addListener, qc]);
  return null;
}

function AppRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: { start: { title: "Welcome back", subtitle: "Sign in to ProFactured" } },
        signUp: { start: { title: "Create your account", subtitle: "Start generating professional quotes" } },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <I18nProvider>
          <TooltipProvider>
            <SidebarProvider>
              <ClerkQueryCacheInvalidator />
              <Switch>
                <Route path="/" component={HomeRoute} />
                <Route path="/sign-in/*?" component={SignInPage} />
                <Route path="/sign-up/*?" component={SignUpPage} />
                <Route path="/onboarding/*?" component={OnboardingGate} />
                <Route path="/dashboard">
                  {() => <ProtectedPage><Dashboard /></ProtectedPage>}
                </Route>
                <Route path="/quotes">
                  {() => <ProtectedPage><QuotesList /></ProtectedPage>}
                </Route>
                <Route path="/quotes/new">
                  {() => <ProtectedPage><NewQuote /></ProtectedPage>}
                </Route>
                <Route path="/quotes/:id/print">
                  {() => <ProtectedPage><QuotePrint /></ProtectedPage>}
                </Route>
                <Route path="/quotes/:id/design">
                  {() => <ProtectedPage><QuoteDesign /></ProtectedPage>}
                </Route>
                <Route path="/quotes/:id">
                  {() => <ProtectedPage><QuoteDetail /></ProtectedPage>}
                </Route>
                <Route path="/packages">
                  {() => <ProtectedPage><PackagesList /></ProtectedPage>}
                </Route>
                <Route path="/packages/:id">
                  {() => <ProtectedPage><PackageDetail /></ProtectedPage>}
                </Route>
                <Route path="/items">
                  {() => <ProtectedPage><ItemsList /></ProtectedPage>}
                </Route>
                <Route path="/systems">
                  {() => <ProtectedPage><SystemsPage /></ProtectedPage>}
                </Route>
                <Route path="/settings">
                  {() => <ProtectedPage><SettingsPage /></ProtectedPage>}
                </Route>
                <Route path="/invoices">
                  {() => <ProtectedPage><InvoicesList /></ProtectedPage>}
                </Route>
                <Route path="/invoices/:id">
                  {() => <ProtectedPage><InvoiceDetail /></ProtectedPage>}
                </Route>
                <Route path="/projects">
                  {() => <ProtectedPage><ProjectsList /></ProtectedPage>}
                </Route>
                <Route path="/projects/:id">
                  {() => <ProtectedPage><ProjectDetail /></ProtectedPage>}
                </Route>
                <Route path="/q/:publicLinkId">
                  {() => <PublicQuotePage />}
                </Route>
                <Route component={NotFound} />
              </Switch>
            </SidebarProvider>
          </TooltipProvider>
          <Toaster />
        </I18nProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <AppRoutes />
    </WouterRouter>
  );
}

export default App;
