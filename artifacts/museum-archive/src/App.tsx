import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "./components/layout";
import { wagmiConfig } from "./lib/wagmi";
import { AuthProvider } from "./contexts/auth-context";
import { UserAuthProvider } from "./contexts/user-auth-context";
import { OrgProvider } from "./contexts/org-context";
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

function OrgApp({ orgSlug }: { orgSlug: string }) {
  const base = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/${orgSlug}`;
  return (
    <OrgProvider slug={orgSlug}>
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
