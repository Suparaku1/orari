import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  FileText, 
  Calendar, 
  TrendingUp, 
  Clock, 
  Zap,
  CalendarDays,
  ArrowRight
} from 'lucide-react';

interface QuickActionsProps {
  variant?: 'teacher' | 'admin';
}

const QuickActions = ({ variant = 'teacher' }: QuickActionsProps) => {
  const navigate = useNavigate();

  const teacherActions = [
    {
      title: 'Kërko Leje të Shpejtë',
      description: 'Paraqit kërkesë për leje me një klikim',
      icon: FileText,
      gradient: 'from-primary via-primary/90 to-blue-600',
      action: () => navigate('/leave-request'),
    },
    {
      title: 'Shiko Orarin Tim',
      description: 'Pamje e shpejtë e orarit ditor',
      icon: Calendar,
      gradient: 'from-accent via-accent/90 to-orange-600',
      action: () => navigate('/my-schedule'),
    },
    {
      title: 'Bilanci i Lejeve',
      description: 'Kontrollo ditët e mbetura',
      icon: TrendingUp,
      gradient: 'from-success via-success/90 to-emerald-600',
      action: () => navigate('/leave-balance'),
    },
    {
      title: 'Kalendari Im',
      description: 'Shiko ngjarjet dhe lejet',
      icon: CalendarDays,
      gradient: 'from-purple-500 via-purple-500/90 to-violet-600',
      action: () => navigate('/my-calendar'),
    },
  ];

  const adminActions = [
    {
      title: 'Aprovo Leje',
      description: 'Shqyrto kërkesat në pritje',
      icon: FileText,
      gradient: 'from-warning via-warning/90 to-amber-600',
      action: () => navigate('/admin/leave-approval'),
    },
    {
      title: 'Cakto Zëvendësim',
      description: 'Menaxho zëvendësimet',
      icon: Clock,
      gradient: 'from-destructive via-destructive/90 to-red-600',
      action: () => navigate('/admin/substitutions'),
    },
    {
      title: 'Menaxho Orarin',
      description: 'Modifiko orarin e mësimeve',
      icon: Calendar,
      gradient: 'from-primary via-primary/90 to-blue-600',
      action: () => navigate('/admin/schedule-management'),
    },
    {
      title: 'Shiko Analitikën',
      description: 'Statistika dhe raporte',
      icon: TrendingUp,
      gradient: 'from-success via-success/90 to-emerald-600',
      action: () => navigate('/admin/analytics'),
    },
  ];

  const actions = variant === 'admin' ? adminActions : teacherActions;

  return (
    <Card className="overflow-hidden border-0 shadow-large bg-gradient-to-br from-card via-card to-primary/5">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-3 text-xl">
          <div className="p-2 rounded-xl bg-gradient-to-br from-warning to-amber-500 text-white shadow-lg animate-pulse-glow">
            <Zap className="h-5 w-5" />
          </div>
          Veprime të Shpejta
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {actions.map((action, index) => (
            <button
              key={index}
              className={`group relative overflow-hidden rounded-2xl p-5 text-left transition-all duration-500 hover:scale-[1.02] hover:shadow-xl bg-gradient-to-br ${action.gradient}`}
              onClick={action.action}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {/* Shimmer effect */}
              <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
              
              {/* Icon */}
              <div className="mb-4 inline-flex p-3 rounded-xl bg-white/20 backdrop-blur-sm shadow-lg group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                <action.icon className="h-6 w-6 text-white" />
              </div>
              
              {/* Content */}
              <div className="space-y-1">
                <h3 className="font-bold text-white text-lg flex items-center gap-2">
                  {action.title}
                  <ArrowRight className="w-4 h-4 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300" />
                </h3>
                <p className="text-white/80 text-sm">
                  {action.description}
                </p>
              </div>
              
              {/* Decorative circles */}
              <div className="absolute -right-4 -bottom-4 w-24 h-24 rounded-full bg-white/10 blur-xl group-hover:scale-150 transition-transform duration-500" />
              <div className="absolute -right-2 -bottom-2 w-16 h-16 rounded-full bg-white/5 group-hover:scale-125 transition-transform duration-500" />
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default QuickActions;
