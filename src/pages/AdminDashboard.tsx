import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Calendar, Users, FileCheck, Bell, Upload, MessageSquare, FolderOpen, FlaskConical, BarChart3, Info, FileText, Building2, Clock, Wallet, CalendarDays, Smartphone, TrendingUp, Sparkles } from 'lucide-react';
import { EnhancedRealTimeWidgets } from '@/components/dashboard/EnhancedRealTimeWidgets';
import ReportExport from '@/components/admin/ReportExport';
import AnnouncementBoard from '@/components/AnnouncementBoard';
import PushNotificationManager from '@/components/PushNotificationManager';
import QuickActions from '@/components/dashboard/QuickActions';
import DashboardCharts from '@/components/dashboard/DashboardCharts';
import EnhancedAutoSubstitution from '@/components/admin/EnhancedAutoSubstitution';
import DashboardLayout from '@/components/layout/DashboardLayout';
import AnimatedHero from '@/components/layout/AnimatedHero';
import RippleCard from '@/components/ui/RippleCard';
import { OnboardingTour } from '@/components/onboarding/OnboardingTour';
import { FadeInUp, StaggerContainer, StaggerItem } from '@/components/ui/PageTransition';

const AdminDashboard = () => {
  const { profile, userRole } = useAuth();
  const navigate = useNavigate();

  if (!profile || userRole !== 'admin') {
    navigate('/dashboard');
    return null;
  }

  const menuItems = [
    { title: 'Menaxho Orarin', description: 'Krijo dhe modifiko orarin', icon: <Calendar className="w-5 h-5" />, path: '/admin/schedule-management', gradient: 'primary' as const },
    { title: 'Kërkesat për Leje', description: 'Shqyrto dhe aprovo kërkesat', icon: <FileCheck className="w-5 h-5" />, path: '/admin/leave-approval', gradient: 'warning' as const },
    { title: 'Zëvendësimet', description: 'Menaxho zëvendësimet', icon: <Bell className="w-5 h-5" />, path: '/admin/substitutions', gradient: 'accent' as const },
    { title: 'Mësuesit', description: 'Shiko listën e mësuesve', icon: <Users className="w-5 h-5" />, path: '/admin/teachers', gradient: 'primary' as const },
    { title: 'Kalendari i Mësuesve', description: 'Leje, disponueshmëri, statusi', icon: <CalendarDays className="w-5 h-5" />, path: '/admin/calendar', gradient: 'success' as const },
    { title: 'Analitika', description: 'Statistika dhe trendet', icon: <BarChart3 className="w-5 h-5" />, path: '/admin/analytics', gradient: 'success' as const },
    { title: 'Mesazhet', description: 'Komunikoni me mësuesit', icon: <MessageSquare className="w-5 h-5" />, path: '/messages', gradient: 'primary' as const },
    { title: 'Dokumentet', description: 'Menaxho dokumente', icon: <FolderOpen className="w-5 h-5" />, path: '/documents', gradient: 'accent' as const },
    { title: 'Laboratorët', description: 'Aprovo rezervime laboratorësh', icon: <FlaskConical className="w-5 h-5" />, path: '/laboratory-bookings', gradient: 'success' as const },
    { title: 'Kalendari', description: 'Pamje e lejeve', icon: <Calendar className="w-5 h-5" />, path: '/calendar', gradient: 'primary' as const },
    { title: 'Importo Mësues', description: 'Ngarko nga Excel', icon: <Upload className="w-5 h-5" />, path: '/admin/import-teachers', gradient: 'success' as const },
    { title: 'Regjistri Auditimit', description: 'Shiko ndryshimet në sistem', icon: <FileText className="w-5 h-5" />, path: '/admin/audit-log', gradient: 'warning' as const },
    { title: 'Dashboard Departamentesh', description: 'Statistika për departamente', icon: <Building2 className="w-5 h-5" />, path: '/admin/department-dashboard', gradient: 'primary' as const },
    { title: 'Bilanci i Lejeve', description: 'Menaxho kuotat e lejeve', icon: <Wallet className="w-5 h-5" />, path: '/admin/leave-balance-management', gradient: 'success' as const },
    { title: 'Analitika Orarit', description: 'Konflikte, orë, import Excel', icon: <Clock className="w-5 h-5" />, path: '/admin/schedule-analytics', gradient: 'warning' as const },
    { title: 'Raporte Mujore', description: 'Statistika të detajuara', icon: <TrendingUp className="w-5 h-5" />, path: '/admin/reports', gradient: 'success' as const },
    { title: 'Kalendari i Integruar', description: 'Leje, zëvendësime, rezervime', icon: <CalendarDays className="w-5 h-5" />, path: '/integrated-calendar', gradient: 'primary' as const },
    { title: 'Instalo Aplikacionin', description: 'Përdor si app mobile', icon: <Smartphone className="w-5 h-5" />, path: '/install', gradient: 'accent' as const },
    { title: 'Rreth Sistemit', description: 'Informacione për sistemin', icon: <Info className="w-5 h-5" />, path: '/about', gradient: 'primary' as const },
  ];

  return (
    <DashboardLayout>
      <OnboardingTour />
      
      {/* Hero Header */}
      <AnimatedHero className="border-b bg-gradient-to-br from-card via-card to-primary/5">
        <div className="container mx-auto px-4 py-8">
          <FadeInUp>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-lg animate-pulse-glow">
                <Sparkles className="w-7 h-7" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-bold font-display bg-gradient-to-r from-foreground via-foreground to-primary bg-clip-text">
                  Panel Administrativ
                </h1>
                <p className="text-muted-foreground">
                  Mirë se vini, <span className="font-semibold text-foreground">{profile.full_name}</span>
                </p>
              </div>
            </div>
          </FadeInUp>
        </div>
      </AnimatedHero>

      <div className="container mx-auto px-4 py-8 space-y-8">
        <PushNotificationManager />
        
        {/* Quick Actions with animation */}
        <FadeInUp delay={0.1} className="data-tour-quick-actions">
          <QuickActions variant="admin" />
        </FadeInUp>
        
        {/* Dashboard Charts */}
        <FadeInUp delay={0.2} className="data-tour-charts">
          <DashboardCharts />
        </FadeInUp>
        
        {/* Auto Substitution */}
        <FadeInUp delay={0.3} className="data-tour-auto-substitution">
          <EnhancedAutoSubstitution />
        </FadeInUp>
        
        {/* Real Time Stats - Enhanced */}
        <FadeInUp delay={0.4}>
          <EnhancedRealTimeWidgets />
        </FadeInUp>
        
        {/* Report Export */}
        <FadeInUp delay={0.5}>
          <ReportExport />
        </FadeInUp>
        
        {/* Announcements */}
        <FadeInUp delay={0.6} className="data-tour-announcements">
          <AnnouncementBoard />
        </FadeInUp>

        {/* Menu Section with Ripple Cards */}
        <FadeInUp delay={0.7}>
          <div className="flex items-center gap-3 mb-6" data-tour="management-grid">
            <div className="h-1.5 w-16 rounded-full bg-gradient-to-r from-primary via-accent to-success animate-gradient-border" 
                 style={{ backgroundSize: '200% 100%', animation: 'gradient-border 3s ease infinite' }} />
            <h2 className="text-2xl font-bold font-display">Menaxhim</h2>
            <div className="h-0.5 flex-1 rounded-full bg-gradient-to-r from-accent/30 to-transparent" />
          </div>
          
          <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {menuItems.map((item, index) => (
              <StaggerItem key={index}>
                <RippleCard
                  title={item.title}
                  description={item.description}
                  icon={item.icon}
                  gradient={item.gradient}
                  onClick={() => navigate(item.path)}
                />
              </StaggerItem>
            ))}
          </StaggerContainer>
        </FadeInUp>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
