import { lazy, Suspense, useEffect } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppProvider, useApp } from "@/context/AppContext";
import { I18nProvider } from "@/context/I18nContext";
import { FoodProvider } from "@/context/FoodContext";


import {
  requiresQuestionnaire,
  showsCycleTracking,
  showsDiseaseDetection,
  type HealthTracks,
} from "@/lib/healthTrack";

// Each page is its own file, fetched when it is first opened, so a phone on the
// landing page doesn't download both portals. Once someone is in a portal, the
// rest of its pages are fetched while the browser is idle (see `usePagesAhead`).
//
// PatientAlerts, CommunicationPortal, PatientFeedback and TeamManagement have no
// route: nothing in the menus ever led to them.
const pages = {
  open: {
    Landing: () => import("./pages/Landing"),
    Login: () => import("./pages/auth/Login"),
    ResetPassword: () => import("./pages/auth/ResetPassword"),
    NotFound: () => import("./pages/NotFound"),
  },
  patient: {
    PatientLayout: () => import("./components/layout/PatientLayout"),
    Today: () => import("./pages/patient/Today"),
    PlanHub: () => import("./pages/patient/PlanHub"),
    FoodCompatibility: () => import("./pages/patient/FoodCompatibility"),
    LifestyleTracker: () => import("./pages/patient/LifestyleTracker"),
    Community: () => import("./pages/patient/Community"),
    HealthRisks: () => import("./pages/patient/HealthRisks"),
    Questionnaire: () => import("./pages/patient/Questionnaire"),
    TrackerHub: () => import("./pages/patient/TrackerHub"),
    PatientProfile: () => import("./pages/patient/PatientProfile"),
    Reminders: () => import("./pages/patient/Reminders"),
    Shop: () => import("./pages/patient/Shop"),
    ShopProduct: () => import("./pages/patient/ShopProduct"),
    Settings: () => import("./pages/patient/Settings"),
    ConsultDoctor: () => import("@/pages/patient/ConsultDoctor"),
  },
  doctor: {
    DoctorLayout: () => import("./components/layout/DoctorLayout"),
    DoctorDashboard: () => import("./pages/doctor/DoctorDashboard"),
    AddPatient: () => import("./pages/doctor/AddPatient"),
    Patients: () => import("./pages/doctor/Patients"),
    AppointmentScheduler: () => import("./pages/doctor/AppointmentScheduler"),
    FoodExplorer: () => import("./pages/doctor/FoodExplorer"),
    PlanBuilder: () => import("./pages/doctor/PlanBuilder"),
    DietChart: () => import("./pages/doctor/DietChart"),
    PatientAnalysis: () => import("./pages/doctor/PatientAnalysis"),
    DoctorSettings: () => import("./pages/doctor/Settings"),
    DoctorProfile: () => import("./pages/doctor/DoctorProfile"),
  },
};

const Landing = lazy(pages.open.Landing);
const Login = lazy(pages.open.Login);
const ResetPassword = lazy(pages.open.ResetPassword);
const DoctorLayout = lazy(pages.doctor.DoctorLayout);
const PatientLayout = lazy(pages.patient.PatientLayout);
const DoctorDashboard = lazy(pages.doctor.DoctorDashboard);
const Today = lazy(pages.patient.Today);
const PlanHub = lazy(pages.patient.PlanHub);
const FoodCompatibility = lazy(pages.patient.FoodCompatibility);
const LifestyleTracker = lazy(pages.patient.LifestyleTracker);
const Community = lazy(pages.patient.Community);
const AddPatient = lazy(pages.doctor.AddPatient);
const Patients = lazy(pages.doctor.Patients);
const AppointmentScheduler = lazy(pages.doctor.AppointmentScheduler);
const FoodExplorer = lazy(pages.doctor.FoodExplorer);
const PlanBuilder = lazy(pages.doctor.PlanBuilder);
const DietChart = lazy(pages.doctor.DietChart);
const PatientAnalysis = lazy(pages.doctor.PatientAnalysis);
const HealthRisks = lazy(pages.patient.HealthRisks);
const NotFound = lazy(pages.open.NotFound);
const Questionnaire = lazy(pages.patient.Questionnaire);
const TrackerHub = lazy(pages.patient.TrackerHub);
const PatientProfile = lazy(pages.patient.PatientProfile);
const Reminders = lazy(pages.patient.Reminders);
const Shop = lazy(pages.patient.Shop);
const ShopProduct = lazy(pages.patient.ShopProduct);
const Settings = lazy(pages.patient.Settings);
const DoctorSettings = lazy(pages.doctor.DoctorSettings);
const DoctorProfile = lazy(pages.doctor.DoctorProfile);
const ConsultDoctor = lazy(pages.patient.ConsultDoctor);

/** Fetches the rest of a portal's pages once the first has settled. Skipped when the phone is saving data. */
const usePagesAhead = (role: "patient" | "doctor") => {
  useEffect(() => {
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saving) return;
    const id = window.setTimeout(() => {
      for (const load of Object.values(pages[role])) load().catch(() => undefined);
    }, 3000);
    return () => window.clearTimeout(id);
  }, [role]);
};

const DoctorPortal = () => {
  usePagesAhead("doctor");
  // Only the plan builder and food explorer read the food list, which is a large file.
  return (
    <FoodProvider>
      <DoctorLayout />
    </FoodProvider>
  );
};

const PatientPortal = () => {
  usePagesAhead("patient");
  return <PatientLayout />;
};

// Shared cache for every `useQuery` in the app. The defaults matter: without
// them React Query refetches on every mount and window focus, which is what
// made lists appear to "reset" when moving between pages.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// --- Loading Component ---
const LoadingScreen = ({ message = "Loading..." }: { message?: string }) => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    {/* Delayed by 150ms and then faded in: an auth check that resolves from
        cache finishes well inside that, so the common case shows no spinner at
        all rather than a flash of one. The delay is on the entrance, not on a
        timer — nothing to clean up if the screen unmounts first. */}
    <div className="text-center animate-fade-in [animation-delay:150ms]">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
      <p className="mt-4 text-foreground-secondary text-body">{message}</p>
    </div>
  </div>
);

// --- Protected Routes ---
const ProtectedRoute = ({
  children,
  requiredRole,
}: {
  children: React.ReactNode;
  requiredRole?: "doctor" | "patient";
}) => {
  const { user, isLoading } = useApp();

  if (isLoading) return <LoadingScreen message="Verifying authentication..." />;
  if (!user) return <Navigate to="/" replace />;
  if (requiredRole && user.role !== requiredRole) return <Navigate to="/" replace />;

  return <>{children}</>;
};

const PatientProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, questionnaireCompleted, healthTracks, isLoading } = useApp();

  if (isLoading) return <LoadingScreen message="Loading your profile..." />;
  if (!user || user.role !== "patient") return <Navigate to="/" replace />;
  // Tracks decide whether the questionnaire is a gate at all, so a redirect
  // taken before they resolve would bounce a PCOD/PCOS patient to the very
  // form she is exempt from. Wait, as `TrackRoute` does.
  if (healthTracks === null) return <LoadingScreen message="Loading your profile..." />;
  if (requiresQuestionnaire(healthTracks) && !questionnaireCompleted)
    return <Navigate to="/patient/questionnaire" replace />;

  return <>{children}</>;
};

/**
 * A patient route that only exists on some care pathways.
 *
 * The sidebar already hides these, but a bookmarked or hand-typed URL would
 * otherwise still render them — a patient who is not pregnant landing on the
 * maternal health check would be screened for conditions her answers were
 * never about, which is worse than a redirect. Sends her to her dashboard
 * instead.
 */
const TrackRoute = ({
  allow,
  children,
}: {
  allow: (tracks: HealthTracks) => boolean;
  children: React.ReactNode;
}) => {
  const { healthTracks } = useApp();

  // Still resolving — show the loader rather than flashing the page or
  // bouncing a patient who does belong here.
  if (healthTracks === null) return <LoadingScreen message="Loading your profile..." />;
  if (!allow(healthTracks)) return <Navigate to="/patient/dashboard" replace />;

  return <>{children}</>;
};

// --- Auth Redirect ---
const AuthRedirect = () => {
  const { user, questionnaireCompleted, healthTracks, isLoading } = useApp();

  if (isLoading) return <LoadingScreen message="Setting up your dashboard..." />;
  if (!user) return <Navigate to="/" replace />;
  if (user.role === "doctor") return <Navigate to="/doctor/dashboard" replace />;
  if (user.role === "patient") {
    if (healthTracks === null)
      return <LoadingScreen message="Setting up your dashboard..." />;
    if (requiresQuestionnaire(healthTracks) && !questionnaireCompleted)
      return <Navigate to="/patient/questionnaire" replace />;
    return <Navigate to="/patient/dashboard" replace />;
  }
  return <Navigate to="/" replace />;
};

// --- App Routes ---
const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/auth/reset" element={<ResetPassword />} />
    <Route path="/auth/:role" element={<Login />} />
    <Route path="/redirect" element={<AuthRedirect />} />

    {/* Doctor Routes */}
    <Route
      path="/doctor"
      element={
        <ProtectedRoute requiredRole="doctor">
          <DoctorPortal />
        </ProtectedRoute>
      }
    >
      <Route path="dashboard" element={<DoctorDashboard />} />
      <Route path="patients" element={<Patients />} />
      <Route path="add-patient" element={<AddPatient />} />
      <Route path="appointments" element={<AppointmentScheduler />} />
      <Route path="patient-analysis" element={<PatientAnalysis />} />
      <Route path="disease-detection" element={<Navigate to="/doctor/patient-analysis" replace />} />
      <Route path="food-explorer" element={<FoodExplorer />} />
      <Route path="recipes" element={<PlanBuilder />} />
      <Route path="diet-charts" element={<DietChart />} />
      <Route path="personalized-diet" element={<Navigate to="/doctor/recipes" replace />} />
      <Route path="profile" element={<DoctorProfile />} />
      <Route path="settings" element={<DoctorSettings />} />
      <Route index element={<Navigate to="/doctor/dashboard" replace />} />
    </Route>

    {/* Patient Routes */}
    <Route path="/patient">
      {/* Questionnaire route accessible to any authenticated patient */}
      <Route
        path="questionnaire"
        element={
          <ProtectedRoute requiredRole="patient">
            <Questionnaire />
          </ProtectedRoute>
        }
      />

      {/* Other patient routes require completed questionnaire */}
      <Route
        element={
          <PatientProtectedRoute>
            <PatientPortal />
          </PatientProtectedRoute>
        }
      >
        {/* "Today" is the daily surface — the meal checklist and how each meal
            made her feel. The plan hub holds My Plans, Create Plan, Progress
            and My Kitchen, which used to be three tabs inside the dashboard
            plus a page of its own under "More". Every old path still resolves:
            the login redirect, Reminders and the trackers all link to
            /patient/dashboard, and meal-logging is folded into Today. */}
        <Route path="today" element={<Today />} />
        <Route path="plans" element={<PlanHub />} />
        <Route path="dashboard" element={<Navigate to="/patient/today" replace />} />
        <Route path="meal-logging" element={<Navigate to="/patient/today" replace />} />
        <Route path="food-compatibility" element={<FoodCompatibility />} />
        <Route
          path="health-check"
          element={
            <TrackRoute allow={showsDiseaseDetection}>
              <HealthRisks />
            </TrackRoute>
          }
        />
        <Route path="tracker" element={<TrackerHub />} />
        <Route path="period-tracker" element={<Navigate to="/patient/tracker" replace />} />
        <Route path="skin-tracker" element={<Navigate to="/patient/tracker?tab=skin" replace />} />
        <Route path="lifestyle-tracker" element={<LifestyleTracker />} />
        <Route path="community" element={<Community />} />
        {/* Social Support was replaced by Community; keep old links working. */}
        <Route path="social-support" element={<Navigate to="/patient/community" replace />} />
        <Route path="consult-doctor" element={<ConsultDoctor />} />
        <Route path="meal-plan" element={<Navigate to="/patient/plans" replace />} />
        <Route path="progress" element={<Navigate to="/patient/plans?tab=progress" replace />} />
        <Route path="pantry" element={<Navigate to="/patient/plans?tab=kitchen" replace />} />
        <Route path="shop" element={<Shop />} />
        <Route path="shop/:productId" element={<ShopProduct />} />
        <Route path="shopping" element={<Navigate to="/patient/plans?tab=kitchen" replace />} />
        <Route path="reminders" element={<Reminders />} />
        <Route path="profile" element={<PatientProfile />} />
        <Route path="settings" element={<Settings />} />
        <Route index element={<Navigate to="/patient/today" replace />} />
      </Route>
    </Route>

    {/* Catch-all */}
    <Route path="*" element={<NotFound />} />
  </Routes>
);

// --- App ---
const App = () => (
  <QueryClientProvider client={queryClient}>
    <I18nProvider>
        <TooltipProvider>
          <AppProvider>
            <Sonner />
            <BrowserRouter>
              <Suspense fallback={<LoadingScreen />}>
                <AppRoutes />
              </Suspense>
            </BrowserRouter>
          </AppProvider>
        </TooltipProvider>
    </I18nProvider>
  </QueryClientProvider>
);

export default App;
