import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { useEffect, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "./components/layout";
import { wagmiConfig } from "./lib/wagmi";
import { AuthProvider } from "./contexts/auth-context";
import { UserAuthProvider } from "./contexts/user-auth-context";
import { OrgProvider, useOrg } from "./contexts/org-context";
import { ToastProvider } from "./contexts/toast-context";
import OrgSelector from "./pages/org-selector";
import Admin from "./pages/admin";
import Onboard from "./pages/onboard";
import Landing from "./pages/landing";
import Dashboard from "./pages/dashboard";
import Collection from "./pages/collection";
import RegisterArtwork from "./pages/register";
import ArtifactDetail from "./pages/artifact-detail";
import CertificatePrint from "./pages/certificate";
import Loans from "./pages/loans";
import CreateLoan from "./pages/create-loan";
import Fundraising from "./pages/fundraising";
import FundraisingNew from "./pages/fundraising-new";
import Store from "./pages/store";
import StoreDetail from "./pages/store-detail";
import TokenPage from "./pages/token";
import TokenAirdrop from "./pages/token-airdrop";
import NotFound from "./pages/not-found";
import Video from "./pages/video";
import Guide from "./pages/guide";
import MUSE from "./pages/muse";
import Terms from "./pages/terms";
import About from "./pages/about";
import Legal from "./pages/legal";
import Account from "./pages/account";
import Partner from "./pages/partner";
import Documents from "./pages/documents";

const queryClient = new QueryClient();

function LayoutedRoutes({ orgSlug }: { orgSlug: string }) {
  return (
    <Layout>
      <Switch>
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/collection" component={Collection} />
        <Route path="/register" component={RegisterArtwork} />
        <Route path="/artifact/:id" component={ArtifactDetail} />
        <Route path="/loans" component={Loans} />
        <Route path="/loans/new" component={CreateLoan} />
        <Route path="/fundraising" component={Fundraising} />
        <Route path="/fundraising/new" component={FundraisingNew} />
        <Route path="/store" component={Store} />
        <Route path="/store/:id" component={StoreDetail} />
        <Route path="/guide" component={Guide} />
        <Route path="/muse" component={MUSE} />
        <Route path="/terms" component={Terms} />
        <Route path="/about" component={About} />
        <Route path="/token" component={TokenPage} />
        <Route path="/token/airdrop" component={TokenAirdrop} />
        <Route path="/documents">
          {() => <Documents orgSlug={orgSlug} />}
        </Route>
        <Route path="/account">
          {() => <Account orgSlug={orgSlug} />}
        </Route>
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function OrgRoot() {
  const [, setLocation] = useLocation();
  useEffect(() => { setLocation("/dashboard"); }, [setLocation]);
  return null;
}

function OrgNotFound({ orgSlug }: { orgSlug: string }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 bg-background text-foreground p-8">
      <div className="text-center max-w-md space-y-4">
        <p className="text-5xl font-serif text-museum-gold">404</p>
        <h1 className="text-2xl font-serif font-semibold">Organisation Not Found</h1>
        <p className="text-muted-foreground text-sm">
          No organisation exists with the identifier{" "}
          <code className="bg-muted px-1 rounded text-xs">{orgSlug}</code>.
          The link you followed may be outdated or incorrect.
        </p>
        <a
          href={import.meta.env.BASE_URL || "/"}
          className="inline-block mt-4 px-6 py-2 rounded border border-museum-gold text-museum-gold hover:bg-museum-gold hover:text-black transition-colors text-sm font-medium"
        >
          Back to Home
        </a>
      </div>
    </div>
  );
}

function OrgGuard({ orgSlug, children }: { orgSlug: string; children: ReactNode }) {
  const { org, isLoading, error } = useOrg();
  if (isLoading) return null;
  if (error || !org) return <OrgNotFound orgSlug={orgSlug} />;
  return <>{children}</>;
}

function OrgApp({ orgSlug }: { orgSlug: string }) {
  const base = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/${orgSlug}`;
  return (
    <OrgProvider slug={orgSlug}>
      <OrgGuard orgSlug={orgSlug}>
        <WouterRouter base={base}>
          <AuthProvider orgSlug={orgSlug}>
            <UserAuthProvider orgSlug={orgSlug}>
              <Switch>
                <Route path="/artifact/:id/certificate" component={CertificatePrint} />
                <Route path="/" component={OrgRoot} />
                <Route>
                  {() => <LayoutedRoutes orgSlug={orgSlug} />}
                </Route>
              </Switch>
            </UserAuthProvider>
          </AuthProvider>
        </WouterRouter>
      </OrgGuard>
    </OrgProvider>
  );
}

function LandingRedirect() {
  const [, setLocation] = useLocation();
  useEffect(() => { setLocation("/"); }, [setLocation]);
  return null;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/login" component={OrgSelector} />
      <Route path="/onboard" component={Onboard} />
      <Route path="/landing" component={LandingRedirect} />
      <Route path="/video" component={Video} />
      <Route path="/admin" component={Admin} />
      {/* Public info pages — must be listed before /:orgSlug to prevent
          "about", "guide", and "terms" from being parsed as org slugs */}
      <Route path="/about" component={About} />
      <Route path="/guide" component={Guide} />
      <Route path="/terms" component={Terms} />
      <Route path="/legal" component={Legal} />
      <Route path="/partner" component={Partner} />
      <Route path="/:orgSlug/*?">
        {(params: { orgSlug: string }) => <OrgApp orgSlug={params.orgSlug} />}
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <ToastProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
            <Toaster />
          </ToastProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}

export default App;
