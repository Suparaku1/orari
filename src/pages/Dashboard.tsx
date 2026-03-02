import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, Navigate } from 'react-router-dom';
import { Calendar, FileText, Clock, TrendingUp, CalendarDays, MessageSquare, FolderOpen, FlaskConical, User, Info, CalendarClock, GraduationCap } from 'lucide-react';
import AnnouncementBoard from '@/components/AnnouncementBoard';
import QuickActions from '@/components/dashboard/QuickActions';
import DashboardLayout from '@/components/layout/DashboardLayout';
import AnimatedHero from '@/components/layout/AnimatedHero';
import RippleCard from '@/components/ui/RippleCard';

const Dashboard = () => {
  const { profile, userRole } = useAuth();
  const navigate = useNavigate();

  // Redirect admins to admin dashboard
  if (userRole === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  if (!profile) {
    return (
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
  }

  const menuItems = [
    { title: 'Orari Im', description: 'Shikoni orarin tuaj të plotë', icon: <Calendar className="w-5 h-5" />, path: '/my-schedule', gradient: 'primary' as const },
    { title: 'Kërko Leje', description: 'Paraqitni kërkesë për leje', icon: <FileText className="w-5 h-5" />, path: '/leave-request', gradient: 'accent' as const },
    { title: 'Lejet e Mia', description: 'Shikoni historikun e lejeve', icon: <Clock className="w-5 h-5" />, path: '/my-leaves', gradient: 'success' as const },
    { title: 'Bilanci i Lejeve', description: 'Gjurmoni kuotat tuaja', icon: <TrendingUp className="w-5 h-5" />, path: '/leave-balance', gradient: 'primary' as const },
    { title: 'Kalendari Im', description: 'Lejet, disponueshmëria dhe zëvendësimet', icon: <CalendarDays className="w-5 h-5" />, path: '/teacher-calendar', gradient: 'accent' as const },
    { title: 'Mesazhet', description: 'Komunikoni me kolegët', icon: <MessageSquare className="w-5 h-5" />, path: '/messages', gradient: 'primary' as const },
    { title: 'Dokumentet', description: 'Ndani dokumente', icon: <FolderOpen className="w-5 h-5" />, path: '/documents', gradient: 'accent' as const },
    { title: 'Laboratorët', description: 'Rezervoni laboratorë', icon: <FlaskConical className="w-5 h-5" />, path: '/laboratory-bookings', gradient: 'success' as const },
    { title: 'Profili Im', description: 'Menaxhoni profilin', icon: <User className="w-5 h-5" />, path: '/profile', gradient: 'primary' as const },
    { title: 'Disponueshmëria', description: 'Menaxhoni disponueshmërinë', icon: <CalendarClock className="w-5 h-5" />, path: '/availability', gradient: 'success' as const },
    { title: 'Rreth Sistemit', description: 'Informacione për sistemin', icon: <Info className="w-5 h-5" />, path: '/about', gradient: 'accent' as const },
  ];

  return (
    <DashboardLayout>
      {/* Hero Header */}
      <AnimatedHero className="border-b bg-gradient-to-br from-card via-card to-primary/5">
        <div className="container mx-auto px-4 py-8">
          <div className="animate-fade-in-up">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-lg animate-float">
                <GraduationCap className="w-7 h-7" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-foreground via-foreground to-primary bg-clip-text">
                  Portal i Mësuesit
                </h1>
                <p className="text-muted-foreground">
                  ID: <span className="font-semibold text-primary">{profile.teacher_id}</span> • <span className="font-semibold text-foreground">{profile.full_name}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </AnimatedHero>

      <div className="container mx-auto px-4 py-8 space-y-8">
        {/* Quick Actions */}
        <div className="animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          <QuickActions variant="teacher" />
        </div>
        
        {/* Announcements */}
        <div className="animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
          <AnnouncementBoard />
        </div>
        
        {/* Menu Grid with Ripple Cards */}
        <div className="animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
          <div className="flex items-center gap-3 mb-6">
            <div className="h-1.5 w-16 rounded-full bg-gradient-to-r from-primary via-accent to-success"
                 style={{ backgroundSize: '200% 100%', animation: 'gradient-border 3s ease infinite' }} />
            <h2 className="text-2xl font-bold">Shërbimet</h2>
            <div className="h-0.5 flex-1 rounded-full bg-gradient-to-r from-accent/30 to-transparent" />
          </div>
          
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {menuItems.map((item, index) => (
              <RippleCard
                key={index}
                title={item.title}
                description={item.description}
                icon={item.icon}
                gradient={item.gradient}
                onClick={() => navigate(item.path)}
                className="animate-fade-in-up"
              />
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
