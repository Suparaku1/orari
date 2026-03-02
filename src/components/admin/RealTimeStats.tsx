import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { 
  Clock, 
  UserX, 
  AlertTriangle, 
  Calendar,
  TrendingUp,
  CheckCircle,
  Filter
} from 'lucide-react';
import { format, subDays, subWeeks, subMonths, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns';
import { sq } from 'date-fns/locale';

type TimePeriod = 'today' | 'this_week' | 'this_month' | 'last_7_days' | 'last_30_days';

interface AbsentTeacher {
  teacher_id: number;
  full_name: string;
  leave_end: string;
  reason: string;
}

interface ScheduleConflict {
  teacher_id: number;
  teacher_name: string;
  day: string;
  period: number;
  classes: string[];
}

interface FreeSlot {
  class_name: string;
  day: string;
  period: number;
}

export const RealTimeStats = () => {
  const [timePeriod, setTimePeriod] = useState<TimePeriod>('today');
  const [stats, setStats] = useState({
    totalClasses: 0,
    totalTeachers: 0,
    filledSlots: 0,
    totalSlots: 0,
    pendingSubstitutions: 0,
    todayAbsent: 0,
    totalLeavesInPeriod: 0,
    approvedLeavesInPeriod: 0,
    substitutionsInPeriod: 0,
  });
  const [absentTeachers, setAbsentTeachers] = useState<AbsentTeacher[]>([]);
  const [conflicts, setConflicts] = useState<ScheduleConflict[]>([]);
  const [freeSlots, setFreeSlots] = useState<FreeSlot[]>([]);
  const [loading, setLoading] = useState(true);

  const getDateRange = (period: TimePeriod) => {
    const now = new Date();
    switch (period) {
      case 'today':
        return { start: format(now, 'yyyy-MM-dd'), end: format(now, 'yyyy-MM-dd') };
      case 'this_week':
        return { 
          start: format(startOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd'), 
          end: format(endOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd') 
        };
      case 'this_month':
        return { 
          start: format(startOfMonth(now), 'yyyy-MM-dd'), 
          end: format(endOfMonth(now), 'yyyy-MM-dd') 
        };
      case 'last_7_days':
        return { start: format(subDays(now, 7), 'yyyy-MM-dd'), end: format(now, 'yyyy-MM-dd') };
      case 'last_30_days':
        return { start: format(subDays(now, 30), 'yyyy-MM-dd'), end: format(now, 'yyyy-MM-dd') };
      default:
        return { start: format(now, 'yyyy-MM-dd'), end: format(now, 'yyyy-MM-dd') };
    }
  };

  useEffect(() => {
    fetchAllStats();
    
    // Set up real-time subscriptions
    const channel = supabase
      .channel('admin-stats')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leave_requests' }, fetchAllStats)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'substitutions' }, fetchAllStats)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schedule_entries' }, fetchAllStats)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [timePeriod]);

  const fetchAllStats = async () => {
    setLoading(true);
    await Promise.all([
      fetchBasicStats(),
      fetchAbsentTeachers(),
      fetchConflicts(),
      fetchFreeSlots(),
    ]);
    setLoading(false);
  };

  const fetchBasicStats = async () => {
    const today = new Date().toISOString().split('T')[0];
    const { start, end } = getDateRange(timePeriod);

    const [classesRes, teachersRes, entriesRes, subsRes, leavesRes, periodLeavesRes, approvedPeriodRes, periodSubsRes] = await Promise.all([
      supabase.from('classes').select('*', { count: 'exact', head: true }),
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('schedule_entries').select('*', { count: 'exact', head: true }),
      supabase.from('substitutions').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('leave_requests')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'approved')
        .lte('start_date', today)
        .gte('end_date', today),
      // Period-based stats
      supabase.from('leave_requests')
        .select('*', { count: 'exact', head: true })
        .gte('start_date', start)
        .lte('start_date', end),
      supabase.from('leave_requests')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'approved')
        .gte('start_date', start)
        .lte('start_date', end),
      supabase.from('substitutions')
        .select('*', { count: 'exact', head: true })
        .gte('substitution_date', start)
        .lte('substitution_date', end),
    ]);

    const totalClasses = classesRes.count || 0;
    const totalSlots = totalClasses * 40; // 8 periods x 5 days

    setStats({
      totalClasses,
      totalTeachers: teachersRes.count || 0,
      filledSlots: entriesRes.count || 0,
      totalSlots,
      pendingSubstitutions: subsRes.count || 0,
      todayAbsent: leavesRes.count || 0,
      totalLeavesInPeriod: periodLeavesRes.count || 0,
      approvedLeavesInPeriod: approvedPeriodRes.count || 0,
      substitutionsInPeriod: periodSubsRes.count || 0,
    });
  };

  const fetchAbsentTeachers = async () => {
    const today = new Date().toISOString().split('T')[0];

    const { data: leaves } = await supabase
      .from('leave_requests')
      .select(`
        *,
        profiles!leave_requests_teacher_id_fkey(teacher_id, full_name)
      `)
      .eq('status', 'approved')
      .lte('start_date', today)
      .gte('end_date', today);

    if (leaves) {
      const absent = leaves.map((l: any) => ({
        teacher_id: l.teacher_id,
        full_name: l.profiles?.full_name || `#${l.teacher_id}`,
        leave_end: l.end_date,
        reason: l.reason,
      }));
      setAbsentTeachers(absent);
    }
  };

  const fetchConflicts = async () => {
    // Find teachers assigned to multiple classes at same time
    const { data: entries } = await supabase
      .from('schedule_entries')
      .select('*, classes!inner(name)');

    if (!entries) return;

    const teacherSlots = new Map<string, { classes: string[], teacher_id: number }>();

    entries.forEach((entry: any) => {
      if (entry.teacher_id) {
        const key = `${entry.teacher_id}-${entry.day}-${entry.period}`;
        if (!teacherSlots.has(key)) {
          teacherSlots.set(key, { classes: [], teacher_id: entry.teacher_id });
        }
        teacherSlots.get(key)!.classes.push(entry.classes.name);
      }
      if (entry.teacher_id_2) {
        const key = `${entry.teacher_id_2}-${entry.day}-${entry.period}`;
        if (!teacherSlots.has(key)) {
          teacherSlots.set(key, { classes: [], teacher_id: entry.teacher_id_2 });
        }
        teacherSlots.get(key)!.classes.push(entry.classes.name);
      }
    });

    const { data: profiles } = await supabase.from('profiles').select('teacher_id, full_name');
    const profileMap = new Map(profiles?.map(p => [p.teacher_id, p.full_name]) || []);

    const foundConflicts: ScheduleConflict[] = [];
    teacherSlots.forEach((value, key) => {
      if (value.classes.length > 1) {
        const [teacherId, day, period] = key.split('-');
        foundConflicts.push({
          teacher_id: parseInt(teacherId),
          teacher_name: profileMap.get(parseInt(teacherId)) || `#${teacherId}`,
          day,
          period: parseInt(period),
          classes: value.classes,
        });
      }
    });

    setConflicts(foundConflicts);
  };

  const fetchFreeSlots = async () => {
    const { data: classes } = await supabase.from('classes').select('id, name');
    const { data: entries } = await supabase.from('schedule_entries').select('class_id, day, period');

    if (!classes || !entries) return;

    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    const periods = [1, 2, 3, 4, 5, 6, 7, 8];
    const dayLabels: Record<string, string> = {
      monday: 'E Hënë',
      tuesday: 'E Martë',
      wednesday: 'E Mërkurë',
      thursday: 'E Enjte',
      friday: 'E Premte',
    };

    const entrySet = new Set(entries.map(e => `${e.class_id}-${e.day}-${e.period}`));
    const free: FreeSlot[] = [];

    classes.forEach(cls => {
      days.forEach(day => {
        periods.forEach(period => {
          if (!entrySet.has(`${cls.id}-${day}-${period}`)) {
            free.push({
              class_name: cls.name,
              day: dayLabels[day],
              period,
            });
          }
        });
      });
    });

    // Limit to first 20 for display
    setFreeSlots(free.slice(0, 20));
  };

  const fillPercentage = stats.totalSlots > 0 
    ? Math.round((stats.filledSlots / stats.totalSlots) * 100) 
    : 0;

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map(i => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-20 bg-muted rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const periodLabels: Record<TimePeriod, string> = {
    today: 'Sot',
    this_week: 'Këtë Javë',
    this_month: 'Këtë Muaj',
    last_7_days: '7 Ditët e Fundit',
    last_30_days: '30 Ditët e Fundit',
  };

  return (
    <div className="space-y-6">
      {/* Time Period Filter */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">Filtro sipas periudhës:</span>
        </div>
        <Select value={timePeriod} onValueChange={(v) => setTimePeriod(v as TimePeriod)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Zgjidh periudhën" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="today">Sot</SelectItem>
            <SelectItem value="this_week">Këtë Javë</SelectItem>
            <SelectItem value="this_month">Këtë Muaj</SelectItem>
            <SelectItem value="last_7_days">7 Ditët e Fundit</SelectItem>
            <SelectItem value="last_30_days">30 Ditët e Fundit</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Period Stats Summary */}
      <Card className="bg-gradient-to-r from-primary/10 to-primary/5 border-primary/20">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Periudha: {periodLabels[timePeriod]}</p>
              <div className="flex gap-6 mt-2">
                <div>
                  <p className="text-2xl font-bold">{stats.totalLeavesInPeriod}</p>
                  <p className="text-xs text-muted-foreground">Kërkesa Leje</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-success">{stats.approvedLeavesInPeriod}</p>
                  <p className="text-xs text-muted-foreground">Të Aprovuara</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-primary">{stats.substitutionsInPeriod}</p>
                  <p className="text-xs text-muted-foreground">Zëvendësime</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Mbulimi i Orarit</CardTitle>
            <TrendingUp className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{fillPercentage}%</div>
            <p className="text-xs text-muted-foreground">
              {stats.filledSlots} / {stats.totalSlots} slot
            </p>
            <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary transition-all" 
                style={{ width: `${fillPercentage}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-destructive">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Mësues në Mungesë Sot</CardTitle>
            <UserX className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.todayAbsent}</div>
            <p className="text-xs text-muted-foreground">
              Leje aktive për ditën e sotme
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-warning">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Zëvendësime në Pritje</CardTitle>
            <Clock className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingSubstitutions}</div>
            <p className="text-xs text-muted-foreground">
              Kërkojnë caktim
            </p>
          </CardContent>
        </Card>

        <Card className={`border-l-4 ${conflicts.length > 0 ? 'border-l-destructive' : 'border-l-success'}`}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Konflikte Orarit</CardTitle>
            {conflicts.length > 0 ? (
              <AlertTriangle className="h-4 w-4 text-destructive" />
            ) : (
              <CheckCircle className="h-4 w-4 text-success" />
            )}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{conflicts.length}</div>
            <p className="text-xs text-muted-foreground">
              {conflicts.length > 0 ? 'Mësues me konflikt' : 'Asnjë konflikt'}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Absent Teachers Today */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <UserX className="w-5 h-5 text-destructive" />
              Mësuesit në Mungesë Sot
            </CardTitle>
          </CardHeader>
          <CardContent>
            {absentTeachers.length === 0 ? (
              <div className="text-center py-4 text-muted-foreground">
                <CheckCircle className="w-8 h-8 mx-auto mb-2 text-success" />
                <p>Të gjithë mësuesit janë prezent</p>
              </div>
            ) : (
              <div className="space-y-3">
                {absentTeachers.map((teacher, i) => (
                  <div key={i} className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                    <div>
                      <p className="font-medium">{teacher.full_name}</p>
                      <p className="text-xs text-muted-foreground">
                        Deri më: {format(new Date(teacher.leave_end), 'd MMM', { locale: sq })}
                      </p>
                    </div>
                    <Badge variant="destructive">Mungesë</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Schedule Conflicts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <AlertTriangle className="w-5 h-5 text-warning" />
              Konflikte Orarit
            </CardTitle>
          </CardHeader>
          <CardContent>
            {conflicts.length === 0 ? (
              <div className="text-center py-4 text-muted-foreground">
                <CheckCircle className="w-8 h-8 mx-auto mb-2 text-success" />
                <p>Asnjë konflikt në orar</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {conflicts.map((conflict, i) => (
                  <div key={i} className="p-2 bg-destructive/10 border border-destructive/20 rounded-lg">
                    <p className="font-medium text-sm">{conflict.teacher_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {conflict.day}, Ora {conflict.period}
                    </p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {conflict.classes.map((cls, j) => (
                        <Badge key={j} variant="outline" className="text-[10px]">{cls}</Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Free Slots */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Calendar className="w-5 h-5 text-primary" />
              Orë të Lira
            </CardTitle>
          </CardHeader>
          <CardContent>
            {freeSlots.length === 0 ? (
              <div className="text-center py-4 text-muted-foreground">
                <CheckCircle className="w-8 h-8 mx-auto mb-2 text-success" />
                <p>Të gjitha orët janë plotësuar</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {freeSlots.map((slot, i) => (
                  <div key={i} className="flex items-center justify-between p-2 bg-muted/50 rounded text-sm">
                    <span className="font-medium truncate max-w-[120px]">{slot.class_name}</span>
                    <span className="text-muted-foreground">{slot.day}, Ora {slot.period}</span>
                  </div>
                ))}
                {freeSlots.length === 20 && (
                  <p className="text-xs text-center text-muted-foreground mt-2">
                    + më shumë orë të lira...
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
