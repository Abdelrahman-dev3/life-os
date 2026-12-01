import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import LifeShell from "./components/LifeShell";
import { LocaleProvider } from "./contexts/LocaleContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import PwaControls from "./components/PwaControls";
import AnalyticsPage from "./pages/AnalyticsPage";
import AccountAccessPage from "./pages/AccountAccessPage";
import BillingPage from "./pages/BillingPage";
import Home from "./pages/Home";
import InviteAcceptPage from "./pages/InviteAcceptPage";
import MarketingPage from "./pages/MarketingPage";
import ModulePage from "./pages/ModulePage";
import PlanningPage from "./pages/PlanningPage";
import ProfilePage from "./pages/ProfilePage";
import ProjectsPage from "./pages/ProjectsPage";
import SaaSAdminPage from "./pages/SaaSAdminPage";
import TasksPage from "./pages/TasksPage";
import TeamPage from "./pages/TeamPage";

function ProductRouter() {
  return <LifeShell><Switch>
    <Route path="/app" component={Home} />
    <Route path="/analytics" component={AnalyticsPage} />
    <Route path="/tasks" component={TasksPage} />
    <Route path="/profile" component={ProfilePage} />
    <Route path="/team" component={TeamPage} />
    <Route path="/billing" component={BillingPage} />
    <Route path="/plan" component={PlanningPage} />
    <Route path="/religion"><ModulePage moduleKey="religion" /></Route>
    <Route path="/health"><ModulePage moduleKey="health" /></Route>
    <Route path="/learning"><ModulePage moduleKey="learning" /></Route>
    <Route path="/culture"><ModulePage moduleKey="culture" /></Route>
    <Route path="/relationships"><ModulePage moduleKey="relationships" /></Route>
    <Route path="/projects" component={ProjectsPage} />
    <Route path="/finance"><ModulePage moduleKey="finance" /></Route>
    <Route path="/volunteer"><ModulePage moduleKey="volunteer" /></Route>
    <Route path="/journal"><ModulePage moduleKey="journal" /></Route>
    <Route path="/ideas"><ModulePage moduleKey="ideas" /></Route>
    <Route path="/articles"><ModulePage moduleKey="articles" /></Route>
    <Route path="/achievements"><ModulePage moduleKey="achievements" /></Route>
    <Route path="/will"><ModulePage moduleKey="legacy" /></Route>
    <Route path="/404" component={NotFound} />
    <Route component={NotFound} />
  </Switch></LifeShell>;
}

function Router() {
  return <Switch>
    <Route path="/" component={MarketingPage} />
    <Route path="/account" component={AccountAccessPage} />
    <Route path="/invite/:token" component={InviteAcceptPage} />
    <Route path="/admin" component={SaaSAdminPage} />
    <Route component={ProductRouter} />
  </Switch>;
}

function App() {
  return <ErrorBoundary><LocaleProvider><ThemeProvider defaultTheme="dark"><TooltipProvider><Toaster /><Router /><PwaControls /></TooltipProvider></ThemeProvider></LocaleProvider></ErrorBoundary>;
}

export default App;
