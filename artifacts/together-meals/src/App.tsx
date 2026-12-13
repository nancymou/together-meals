import { type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ErrorBoundary } from "@/components/error-boundary";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import DonorPage from "@/pages/donor";
import AdminPage from "@/pages/admin";
import NursePage from "@/pages/nurse";
import CafeteriaPage from "@/pages/cafeteria";
import CodesPage from "@/pages/codes";
import CaregiverPage from "@/pages/caregiver";
import DonorPhonePage from "@/pages/donor-phone";
import NotFound from "@/pages/not-found";
import { Route, Switch, useLocation, Router as WouterRouter } from "wouter";

const queryClient = new QueryClient();

function Router() {
  return (
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={DonorPage} />
        <Route path="/admin" component={AdminPage} />
        <Route path="/nurse" component={NursePage} />
        <Route path="/cafeteria" component={CafeteriaPage} />
        <Route path="/codes" component={CodesPage} />
        <Route path="/caregiver" component={CaregiverPage} />
        <Route path="/caregiver/:code" component={CaregiverPage} />
        <Route path="/donor-phone" component={DonorPhonePage} />
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
