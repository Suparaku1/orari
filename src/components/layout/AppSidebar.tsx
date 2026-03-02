import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import {
  Calendar,
  Users,
  FileCheck,
  Bell,
  Upload,
  MessageSquare,
  FolderOpen,
  FlaskConical,
  BarChart3,
  Info,
  FileText,
  Building2,
  Clock,
  Wallet,
  CalendarDays,
  Smartphone,
  TrendingUp,
  GraduationCap,
  LogOut,
  Home,
  User,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
import { NotificationBell } from '@/components/NotificationBell';

const adminMenuItems = [
  { title: 'Dashboard', icon: Home, path: '/admin' },
  { title: 'Menaxho Orarin', icon: Calendar, path: '/admin/schedule-management' },
  { title: 'Kërkesat për Leje', icon: FileCheck, path: '/admin/leave-approval' },
  { title: 'Zëvendësimet', icon: Bell, path: '/admin/substitutions' },
  { title: 'Mësuesit', icon: Users, path: '/admin/teachers' },
  { title: 'Analitika', icon: BarChart3, path: '/admin/analytics' },
  { title: 'Mesazhet', icon: MessageSquare, path: '/messages' },
  { title: 'Dokumentet', icon: FolderOpen, path: '/documents' },
  { title: 'Laboratorët', icon: FlaskConical, path: '/laboratory-bookings' },
  { title: 'Kalendari', icon: Calendar, path: '/calendar' },
  { title: 'Importo Mësues', icon: Upload, path: '/admin/import-teachers' },
  { title: 'Regjistri Auditimit', icon: FileText, path: '/admin/audit-log' },
  { title: 'Dashboard Departamentesh', icon: Building2, path: '/admin/department-dashboard' },
  { title: 'Bilanci i Lejeve', icon: Wallet, path: '/admin/leave-balance-management' },
  { title: 'Analitika Orarit', icon: Clock, path: '/admin/schedule-analytics' },
  { title: 'Raporte Mujore', icon: TrendingUp, path: '/admin/reports' },
  { title: 'Kalendari i Integruar', icon: CalendarDays, path: '/integrated-calendar' },
  { title: 'Instalo Aplikacionin', icon: Smartphone, path: '/install' },
  { title: 'Rreth Sistemit', icon: Info, path: '/about' },
];

const teacherMenuItems = [
  { title: 'Dashboard', icon: Home, path: '/dashboard' },
  { title: 'Orari Im', icon: Calendar, path: '/my-schedule' },
  { title: 'Kërko Leje', icon: FileText, path: '/leave-request' },
  { title: 'Lejet e Mia', icon: Clock, path: '/my-leaves' },
  { title: 'Bilanci i Lejeve', icon: TrendingUp, path: '/leave-balance' },
  { title: 'Kalendari Im', icon: CalendarDays, path: '/my-calendar' },
  { title: 'Mesazhet', icon: MessageSquare, path: '/messages' },
  { title: 'Dokumentet', icon: FolderOpen, path: '/documents' },
  { title: 'Laboratorët', icon: FlaskConical, path: '/laboratory-bookings' },
  { title: 'Profili Im', icon: User, path: '/profile' },
  { title: 'Disponueshmëria', icon: CalendarClock, path: '/availability' },
  { title: 'Rreth Sistemit', icon: Info, path: '/about' },
];

const AppSidebar = () => {
  const { profile, userRole, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { state, toggleSidebar, setOpenMobile } = useSidebar();
  const isCollapsed = state === 'collapsed';
  const isMobile = useIsMobile();

  const menuItems = userRole === 'admin' ? adminMenuItems : teacherMenuItems;

  const isActive = (path: string) => location.pathname === path;

  const handleNavigate = (path: string) => {
    navigate(path);
    // Auto-close sidebar on mobile after navigation
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <Sidebar
      className={`border-r bg-sidebar transition-all duration-300 ${isCollapsed ? 'w-16' : 'w-64'}`}
      collapsible="icon"
    >
      {/* Header */}
      <SidebarHeader className="border-b p-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-lg flex-shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          {!isCollapsed && (
            <div className="animate-fade-in overflow-hidden">
              <h2 className="font-bold text-sm truncate">Shkolla Profesionale</h2>
              <p className="text-xs text-muted-foreground truncate">Elbasan</p>
            </div>
          )}
        </div>
      </SidebarHeader>

      {/* Content */}
      <SidebarContent className="py-4">
        <SidebarGroup>
          {!isCollapsed && (
            <SidebarGroupLabel className="px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Navigim
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.path}>
                  <SidebarMenuButton
                    onClick={() => handleNavigate(item.path)}
                    className={`
                      group relative flex items-center gap-3 px-4 py-2.5 rounded-xl mx-2 transition-all duration-300
                      ${isActive(item.path) 
                        ? 'bg-primary text-primary-foreground shadow-md' 
                        : 'hover:bg-muted/80 text-muted-foreground hover:text-foreground'
                      }
                    `}
                    tooltip={isCollapsed ? item.title : undefined}
                  >
                    {/* Ripple effect container */}
                    <div className="absolute inset-0 overflow-hidden rounded-xl">
                      <span className="absolute inset-0 bg-primary/10 scale-0 group-hover:scale-100 transition-transform duration-500 origin-center rounded-xl" />
                    </div>
                    
                    <item.icon className={`w-5 h-5 flex-shrink-0 transition-transform duration-300 ${isActive(item.path) ? '' : 'group-hover:scale-110'}`} />
                    
                    {!isCollapsed && (
                      <span className="text-sm font-medium truncate relative z-10">
                        {item.title}
                      </span>
                    )}
                    
                    {/* Active indicator */}
                    {isActive(item.path) && (
                      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-primary-foreground rounded-r-full" />
                    )}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter className="border-t p-4 space-y-3">
        {/* User info */}
        {profile && !isCollapsed && (
          <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-muted/50 animate-fade-in">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-foreground font-bold text-sm flex-shrink-0">
              {profile.full_name.charAt(0)}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium truncate">{profile.full_name}</p>
              <p className="text-xs text-muted-foreground truncate">
                {userRole === 'admin' ? 'Administrator' : 'Mësues'}
              </p>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className={`flex items-center gap-2 ${isCollapsed ? 'flex-col' : ''}`}>
          <ThemeToggle />
          <NotificationBell />
          <Button
            variant="ghost"
            size="icon"
            onClick={signOut}
            className="hover:bg-destructive/10 hover:text-destructive transition-colors"
          >
            <LogOut className="w-5 h-5" />
          </Button>
        </div>

        {/* Toggle button */}
        <Button
          variant="outline"
          size={isCollapsed ? 'icon' : 'sm'}
          onClick={toggleSidebar}
          className="w-full justify-center gap-2 group"
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
              <span>Mbyll</span>
            </>
          )}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;
