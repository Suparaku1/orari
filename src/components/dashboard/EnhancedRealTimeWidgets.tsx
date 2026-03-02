import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { 
  Users, 
  Calendar, 
  Clock, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  Activity,
  Zap,
  UserX,
  FileCheck
} from 'lucide-react';
import { AnimatedCounter, AnimatedPercentage, AnimatedStatCard } from '@/components/ui/AnimatedCounter';
import { format } from 'date-fns';
import { sq } from 'date-fns/locale';

interface Stats {
  totalTeachers: number;
  totalClasses: number;
  schedulesCoverage: number;
  pendingLeaves: number;
  todayAbsent: number;
  pendingSubstitutions: number;
  approvedToday: number;
}

export const EnhancedRealTimeWidgets = () => {
  const [stats, setStats] = useState<Stats>({
    totalTeachers: 0,
    totalClasses: 0,
    schedulesCoverage: 0,
    pendingLeaves: 0,
    todayAbsent: 0,
    pendingSubstitutions: 0,
    approvedToday: 0,
  });
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  const fetchStats = async () => {
    const today = format(new Date(), 'yyyy-MM-dd');

    const teachersRes = await supabase.from('profiles').select('*', { count: 'exact', head: true });
    const classesRes = await supabase.from('classes').select('*', { count: 'exact', head: true });
    const entriesRes = await supabase.from('schedule_entries').select('*', { count: 'exact', head: true });
    const pendingLeavesRes = await supabase.from('leave_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending');
    const absentRes = await supabase.from('leave_requests')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'approved')
        .lte('start_date', today)
        .gte('end_date', today);
    const pendingSubsRes = await supabase.from('substitutions').select('*', { count: 'exact', head: true }).eq('status', 'pending');

    const totalClasses = classesRes.count || 0;
    const totalSlots = totalClasses * 40; // 8 periods x 5 days
    const filledSlots = entriesRes.count || 0;
    const coverage = totalSlots > 0 ? Math.round((filledSlots / totalSlots) * 100) : 0;

    setStats({
      totalTeachers: teachersRes.count || 0,
      totalClasses,
      schedulesCoverage: coverage,
      pendingLeaves: pendingLeavesRes.count || 0,
      todayAbsent: absentRes.count || 0,
      pendingSubstitutions: pendingSubsRes.count || 0,
      approvedToday: 0,
    });
    
    setLastUpdate(new Date());
    setLoading(false);
  };

  useEffect(() => {
    fetchStats();

    // Real-time subscription
    const channel = supabase
      .channel('realtime-widgets')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leave_requests' }, fetchStats)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'substitutions' }, fetchStats)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schedule_entries' }, fetchStats)
      .subscribe();

    // Refresh every minute
    const interval = setInterval(fetchStats, 60000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, []);

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-24 bg-muted rounded-lg" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6" data-tour="real-time-stats">
      {/* Live indicator */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <motion.div
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="w-3 h-3 rounded-full bg-success shadow-[0_0_10px_hsl(var(--success))]"
          />
          <span className="text-sm font-medium">Statistika në kohë reale</span>
        </div>
        <span className="text-xs text-muted-foreground">
          Përditësuar: {format(lastUpdate, 'HH:mm:ss', { locale: sq })}
        </span>
      </div>

      {/* Main stats grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <AnimatedStatCard
          icon={Users}
          label="Total Mësues"
          value={stats.totalTeachers}
          delay={0}
        />
        <AnimatedStatCard
          icon={Calendar}
          label="Total Klasa"
          value={stats.totalClasses}
          delay={0.1}
        />
        <AnimatedStatCard
          icon={FileCheck}
          label="Leje në Pritje"
          value={stats.pendingLeaves}
          trend={stats.pendingLeaves > 5 ? 'up' : 'neutral'}
          trendValue={stats.pendingLeaves > 5 ? 'Shumë' : 'Normal'}
          delay={0.2}
        />
        <AnimatedStatCard
          icon={Clock}
          label="Zëvendësime në Pritje"
          value={stats.pendingSubstitutions}
          trend={stats.pendingSubstitutions > 3 ? 'up' : 'neutral'}
          trendValue={stats.pendingSubstitutions > 3 ? 'Urgjent' : 'OK'}
          delay={0.3}
        />
      </div>

      {/* Secondary stats with visual indicators */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Schedule Coverage */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                Mbulimi i Orarit
              </CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-center py-4">
              <AnimatedPercentage value={stats.schedulesCoverage} size={140} />
            </CardContent>
          </Card>
        </motion.div>

        {/* Today's Absences */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card className={`relative overflow-hidden ${stats.todayAbsent > 0 ? 'border-destructive/30' : 'border-success/30'}`}>
            <div className={`absolute inset-0 ${stats.todayAbsent > 0 ? 'bg-gradient-to-br from-destructive/5 to-transparent' : 'bg-gradient-to-br from-success/5 to-transparent'}`} />
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <UserX className={`w-4 h-4 ${stats.todayAbsent > 0 ? 'text-destructive' : 'text-success'}`} />
                Mungesat Sot
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center py-4">
              <div className="relative">
                <AnimatedCounter 
                  value={stats.todayAbsent} 
                  className="text-5xl font-bold font-display"
                />
                <p className="text-muted-foreground mt-2">
                  {stats.todayAbsent === 0 ? 'Të gjithë prezent!' : 'mësues në mungesë'}
                </p>
                {stats.todayAbsent === 0 && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.8, type: 'spring' }}
                    className="absolute -top-2 -right-2"
                  >
                    <CheckCircle className="w-8 h-8 text-success" />
                  </motion.div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Activity Pulse */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-accent/5 to-transparent" />
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Activity className="w-4 h-4 text-accent" />
                Aktiviteti i Ditës
              </CardTitle>
            </CardHeader>
            <CardContent className="py-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Leje të aprovuara</span>
                  <Badge variant="secondary" className="bg-success/10 text-success">
                    <AnimatedCounter value={stats.approvedToday} />
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Zëvendësime aktive</span>
                  <Badge variant="secondary" className="bg-primary/10 text-primary">
                    <AnimatedCounter value={stats.pendingSubstitutions} />
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Statusi</span>
                  <div className="flex items-center gap-2">
                    <motion.div
                      animate={{ 
                        boxShadow: [
                          '0 0 0 0 hsl(var(--success))',
                          '0 0 0 10px transparent',
                          '0 0 0 0 transparent'
                        ]
                      }}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="w-2 h-2 rounded-full bg-success"
                    />
                    <span className="text-xs font-medium text-success">Aktiv</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};
