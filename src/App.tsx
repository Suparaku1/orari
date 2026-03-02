import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import ProtectedRoute from "./components/ProtectedRoute";
import OfflineIndicator from "./components/OfflineIndicator";
import ErrorBoundary from "./components/ui/ErrorBoundary";
import { OnboardingTour } from "./components/onboarding/OnboardingTour";

// Lazy load all page components for code splitting
const Index = lazy(() => import("./pages/Index"));
const Auth = lazy(() => import("./pages/Auth"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const SeedTeachers = lazy(() => import("./pages/admin/SeedTeachers"));
const ImportTeachers = lazy(() => import("./pages/admin/ImportTeachers"));
const ScheduleManagement = lazy(() => import("./pages/admin/ScheduleManagement"));
const TeacherScheduleView = lazy(() => import("./pages/admin/TeacherScheduleView"));
const LeaveApproval = lazy(() => import("./pages/admin/LeaveApproval"));
const SubstitutionManagement = lazy(() => import("./pages/admin/SubstitutionManagement"));
const TeachersManagement = lazy(() => import("./pages/admin/TeachersManagement"));
const AuditLog = lazy(() => import("./pages/admin/AuditLog"));
const DepartmentDashboard = lazy(() => import("./pages/admin/DepartmentDashboard"));
const LeaveBalanceManagement = lazy(() => import("./pages/admin/LeaveBalanceManagement"));
const ScheduleAnalytics = lazy(() => import("./pages/admin/ScheduleAnalytics"));
const Reports = lazy(() => import("./pages/admin/Reports"));
const AdminCalendar = lazy(() => import("./pages/admin/AdminCalendar"));
const LeaveRequest = lazy(() => import("./pages/LeaveRequest"));
const MyLeaves = lazy(() => import("./pages/MyLeaves"));
const Schedule = lazy(() => import("./pages/Schedule"));
const MySchedule = lazy(() => import("./pages/MySchedule"));
const NotFound = lazy(() => import("./pages/NotFound"));
const LeaveBalance = lazy(() => import("./pages/LeaveBalance"));
const CalendarView = lazy(() => import("./pages/CalendarView"));
const IntegratedCalendar = lazy(() => import("./pages/IntegratedCalendar"));
const Messages = lazy(() => import("./pages/Messages"));
const Documents = lazy(() => import("./pages/Documents"));
const LaboratoryBookings = lazy(() => import("./pages/LaboratoryBookings"));
const TeacherProfile = lazy(() => import("./pages/TeacherProfile"));
const TeacherAvailability = lazy(() => import("./pages/TeacherAvailability"));
const TeacherCalendar = lazy(() => import("./pages/TeacherCalendar"));
const Analytics = lazy(() => import("./pages/Analytics"));
const About = lazy(() => import("./pages/About"));
const InstallApp = lazy(() => import("./pages/InstallApp"));

// Loading fallback component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="flex flex-col items-center gap-4">
      <div className="relative">
        <div className="w-16 h-16 border-4 border-primary/30 rounded-full" />
        <div className="absolute inset-0 w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
      <p className="text-muted-foreground animate-pulse">Duke ngarkuar...</p>
    </div>
  </div>
);

const queryClient = new QueryClient();

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AuthProvider>
              <OfflineIndicator />
              <OnboardingTour />
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/install" element={<InstallApp />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                  <Route path="/admin" element={<ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>} />
                  <Route path="/schedule" element={<ProtectedRoute><Schedule /></ProtectedRoute>} />
                  <Route path="/my-schedule" element={<ProtectedRoute><MySchedule /></ProtectedRoute>} />
                  <Route path="/calendar" element={<ProtectedRoute><CalendarView /></ProtectedRoute>} />
                  <Route path="/integrated-calendar" element={<ProtectedRoute><IntegratedCalendar /></ProtectedRoute>} />
                  <Route path="/teacher-calendar" element={<ProtectedRoute><TeacherCalendar /></ProtectedRoute>} />
                  <Route path="/leave-request" element={<ProtectedRoute><LeaveRequest /></ProtectedRoute>} />
                  <Route path="/my-leaves" element={<ProtectedRoute><MyLeaves /></ProtectedRoute>} />
                  <Route path="/leave-balance" element={<ProtectedRoute><LeaveBalance /></ProtectedRoute>} />
                  <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
                  <Route path="/documents" element={<ProtectedRoute><Documents /></ProtectedRoute>} />
                  <Route path="/profile" element={<ProtectedRoute><TeacherProfile /></ProtectedRoute>} />
                  <Route path="/availability" element={<ProtectedRoute><TeacherAvailability /></ProtectedRoute>} />
                  <Route path="/analytics" element={<ProtectedRoute adminOnly><Analytics /></ProtectedRoute>} />
                  <Route path="/laboratory-bookings" element={<ProtectedRoute><LaboratoryBookings /></ProtectedRoute>} />
                  <Route path="/admin/teachers" element={<ProtectedRoute adminOnly><TeachersManagement /></ProtectedRoute>} />
                  <Route path="/admin/schedule" element={<ProtectedRoute adminOnly><ScheduleManagement /></ProtectedRoute>} />
                  <Route path="/admin/schedule-management" element={<ProtectedRoute adminOnly><ScheduleManagement /></ProtectedRoute>} />
                  <Route path="/admin/leave-approval" element={<ProtectedRoute adminOnly><LeaveApproval /></ProtectedRoute>} />
                  <Route path="/admin/leave-balance" element={<ProtectedRoute adminOnly><LeaveBalanceManagement /></ProtectedRoute>} />
                  <Route path="/admin/substitutions" element={<ProtectedRoute adminOnly><SubstitutionManagement /></ProtectedRoute>} />
                  <Route path="/admin/departments" element={<ProtectedRoute adminOnly><DepartmentDashboard /></ProtectedRoute>} />
                  <Route path="/admin/schedule-analytics" element={<ProtectedRoute adminOnly><ScheduleAnalytics /></ProtectedRoute>} />
                  <Route path="/admin/teacher-schedule/:teacherId" element={<ProtectedRoute adminOnly><TeacherScheduleView /></ProtectedRoute>} />
                  <Route path="/admin/seed-teachers" element={<ProtectedRoute adminOnly><SeedTeachers /></ProtectedRoute>} />
                  <Route path="/admin/import-teachers" element={<ProtectedRoute adminOnly><ImportTeachers /></ProtectedRoute>} />
                  <Route path="/admin/reports" element={<ProtectedRoute adminOnly><Reports /></ProtectedRoute>} />
                  <Route path="/admin/calendar" element={<ProtectedRoute adminOnly><AdminCalendar /></ProtectedRoute>} />
                  <Route path="/admin/audit-log" element={<ProtectedRoute adminOnly><AuditLog /></ProtectedRoute>} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </AuthProvider>
          </BrowserRouter>
        </TooltipProvider>
      </LanguageProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
