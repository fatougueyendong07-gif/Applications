import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import SubmitIncident from "./pages/SubmitIncident";
import MyIncidents from "./pages/MyIncidents";
import Login from "./pages/Login";
import UserDashboard from "./pages/UserDashboard";
import Dashboard from "./pages/Dashboard";
import TechnicianTasks from "./pages/TechnicianTasks";
import IncidentDetails from "./pages/IncidentDetails";
import AssetsManagement from "./pages/AssetsManagement";
import Problems from "./pages/Problems";
import Changes from "./pages/Changes";
import FAQ from "./pages/FAQ";
import DSIStatistics from "./pages/DSIStatistics";
import DSITechnicians from "./pages/DSITechnicians";
import DSIIncidentsManagement from "./pages/DSIIncidentsManagement";
import DSIUsersManagement from "./pages/DSIUsersManagement";

function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/login"} component={Login} />
      <Route path={"/submit-incident"} component={SubmitIncident} />
      <Route path={"/my-incidents"} component={MyIncidents} />
      <Route path={"/user-dashboard"} component={UserDashboard} />
      <Route path={"/dsi-dashboard"} component={Dashboard} />
      <Route path={"/technician-tasks"} component={TechnicianTasks} />
      <Route path={"/incident/:id"} component={IncidentDetails} />
      <Route path={"/assets/:type?"} component={AssetsManagement} />
      <Route path={"/problems"} component={Problems} />
      <Route path={"/changes"} component={Changes} />
      <Route path={"/faq"} component={FAQ} />
      <Route path={"/dsi-statistics"} component={DSIStatistics} />
      <Route path={"/dsi-technicians"} component={DSITechnicians} />
      <Route path={"/dsi-incidents"} component={DSIIncidentsManagement} />
      <Route path={"/dsi-users"} component={DSIUsersManagement} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
