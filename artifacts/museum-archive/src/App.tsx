import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "./components/layout";
import { setAuthTokenGetter } from "@workspace/api-client-react";
import { wagmiConfig } from "./lib/wagmi";
import Collection from "./pages/collection";
import RegisterArtwork from "./pages/register";
import ArtifactDetail from "./pages/artifact-detail";
import Loans from "./pages/loans";
import CreateLoan from "./pages/create-loan";
import NotFound from "./pages/not-found";

const CURATOR_KEY = import.meta.env["VITE_CURATOR_KEY"] as string | undefined;
if (CURATOR_KEY) {
  setAuthTokenGetter(() => CURATOR_KEY);
}

const queryClient = new QueryClient();

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Collection} />
        <Route path="/register" component={RegisterArtwork} />
        <Route path="/artifact/:id" component={ArtifactDetail} />
        <Route path="/loans" component={Loans} />
        <Route path="/loans/new" component={CreateLoan} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}

export default App;
