import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { RefreshCw, Users, AlertTriangle, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

interface TeacherWorkload {
  teacher_id: number;
  full_name: string;
  department: string | null;
  totalPeriods: number;
  theoryPeriods: number;
  practicePeriods: number;
  classesCount: number;
  dailyDistribution: Record<string, number>;
}

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
const DAY_LABELS: Record<string, string> = {
  monday: 'Hënë',
  tuesday: 'Martë',
  wednesday: 'Mërkurë',
  thursday: 'Enjte',
  friday: 'Premte',
};

const getHeatColor = (periods: number, maxPeriods: number) => {
  if (periods === 0) return 'bg-muted';
  const intensity = periods / maxPeriods;
  if (intensity < 0.25) return 'bg-success/30';
  if (intensity < 0.5) return 'bg-success/60';
  if (intensity < 0.75) return 'bg-warning/60';
  return 'bg-destructive/60';
};

const getWorkloadStatus = (totalPeriods: number) => {
  if (totalPeriods < 15) return { label: 'Nën Normë', color: 'bg-warning text-warning-foreground', icon: AlertTriangle };
  if (totalPeriods <= 25) return { label: 'Normë', color: 'bg-success text-success-foreground', icon: CheckCircle };
  return { label: 'Mbingarkuar', color: 'bg-destructive text-destructive-foreground', icon: AlertTriangle };
};

const TeacherWorkloadHeatmap = () => {
  const [workloads, setWorkloads] = useState<TeacherWorkload[]>([]);
  const [loading, setLoading] = useState(true);
  const [maxDailyPeriods, setMaxDailyPeriods] = useState(6);

  const fetchWorkloads = async () => {
    setLoading(true);
    try {
      // Fetch all teachers
      const { data: teachers, error: teachersError } = await supabase
        .from('profiles')
        .select('teacher_id, full_name, department')
        .order('full_name');

      if (teachersError) throw teachersError;

      // Fetch all schedule entries
      const { data: entries, error: entriesError } = await supabase
        .from('schedule_entries')
        .select('teacher_id, teacher_id_2, day, period, lesson_type, class_id');

      if (entriesError) throw entriesError;

      // Calculate workloads
      const workloadMap = new Map<number, TeacherWorkload>();
      let maxPeriods = 0;

      teachers?.forEach(teacher => {
        workloadMap.set(teacher.teacher_id, {
          teacher_id: teacher.teacher_id,
          full_name: teacher.full_name,
          department: teacher.department,
          totalPeriods: 0,
          theoryPeriods: 0,
          practicePeriods: 0,
          classesCount: 0,
          dailyDistribution: { monday: 0, tuesday: 0, wednesday: 0, thursday: 0, friday: 0 },
        });
      });

      const classesSet = new Map<number, Set<string>>();

      entries?.forEach(entry => {
        [entry.teacher_id, entry.teacher_id_2].forEach(tid => {
          if (tid && workloadMap.has(tid)) {
            const workload = workloadMap.get(tid)!;
            workload.totalPeriods++;
            workload.dailyDistribution[entry.day]++;
            
            if (entry.lesson_type === 'theory') {
              workload.theoryPeriods++;
            } else {
              workload.practicePeriods++;
            }

            if (entry.class_id) {
              if (!classesSet.has(tid)) classesSet.set(tid, new Set());
              classesSet.get(tid)!.add(entry.class_id);
            }

            maxPeriods = Math.max(maxPeriods, workload.dailyDistribution[entry.day]);
          }
        });
      });

      classesSet.forEach((classes, tid) => {
        if (workloadMap.has(tid)) {
          workloadMap.get(tid)!.classesCount = classes.size;
        }
      });

      setMaxDailyPeriods(Math.max(maxPeriods, 6));
      setWorkloads(Array.from(workloadMap.values()).sort((a, b) => b.totalPeriods - a.totalPeriods));
    } catch (error) {
      console.error('Error fetching workloads:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkloads();
  }, []);

  const stats = {
    total: workloads.length,
    overloaded: workloads.filter(w => w.totalPeriods > 25).length,
    underloaded: workloads.filter(w => w.totalPeriods < 15).length,
    normal: workloads.filter(w => w.totalPeriods >= 15 && w.totalPeriods <= 25).length,
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="flex gap-4 items-center">
                <Skeleton className="h-8 w-32" />
                <div className="flex gap-1">
                  {DAYS.map(d => (
                    <Skeleton key={d} className="h-8 w-8" />
                  ))}
                </div>
                <Skeleton className="h-6 w-16" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-primary" />
          <CardTitle>Harta e Ngarkesës së Mësuesve</CardTitle>
        </div>
        <Button variant="outline" size="sm" onClick={fetchWorkloads}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Rifresko
        </Button>
      </CardHeader>
      <CardContent>
        {/* Stats Summary */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="text-center p-3 bg-muted rounded-lg">
            <div className="text-2xl font-bold">{stats.total}</div>
            <div className="text-xs text-muted-foreground">Totali</div>
          </div>
          <div className="text-center p-3 bg-success/10 rounded-lg">
            <div className="text-2xl font-bold text-success">{stats.normal}</div>
            <div className="text-xs text-muted-foreground">Normë</div>
          </div>
          <div className="text-center p-3 bg-warning/10 rounded-lg">
            <div className="text-2xl font-bold text-warning">{stats.underloaded}</div>
            <div className="text-xs text-muted-foreground">Nën Normë</div>
          </div>
          <div className="text-center p-3 bg-destructive/10 rounded-lg">
            <div className="text-2xl font-bold text-destructive">{stats.overloaded}</div>
            <div className="text-xs text-muted-foreground">Mbingarkuar</div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 mb-4 text-xs">
          <span className="text-muted-foreground">Ngarkesa:</span>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 bg-muted rounded" />
            <span>0</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 bg-success/30 rounded" />
            <span>Ulët</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 bg-success/60 rounded" />
            <span>Mesatare</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 bg-warning/60 rounded" />
            <span>Lartë</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 bg-destructive/60 rounded" />
            <span>Max</span>
          </div>
        </div>

        {/* Header */}
        <div className="grid grid-cols-[1fr_repeat(5,40px)_80px_60px] gap-1 mb-2 text-xs font-medium text-muted-foreground">
          <div>Mësuesi</div>
          {DAYS.map(day => (
            <div key={day} className="text-center">{DAY_LABELS[day].slice(0, 2)}</div>
          ))}
          <div className="text-center">Statusi</div>
          <div className="text-center">Total</div>
        </div>

        {/* Heatmap Grid */}
        <TooltipProvider>
          <div className="space-y-1 max-h-[500px] overflow-y-auto">
            {workloads.map(workload => {
              const status = getWorkloadStatus(workload.totalPeriods);
              const StatusIcon = status.icon;
              
              return (
                <div 
                  key={workload.teacher_id}
                  className="grid grid-cols-[1fr_repeat(5,40px)_80px_60px] gap-1 items-center py-1 hover:bg-muted/50 rounded transition-colors"
                >
                  <div className="text-sm truncate" title={workload.full_name}>
                    {workload.full_name}
                  </div>
                  
                  {DAYS.map(day => (
                    <Tooltip key={day}>
                      <TooltipTrigger asChild>
                        <div 
                          className={`h-8 w-8 rounded flex items-center justify-center text-xs font-medium cursor-default ${getHeatColor(workload.dailyDistribution[day], maxDailyPeriods)}`}
                        >
                          {workload.dailyDistribution[day] || ''}
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>{DAY_LABELS[day]}: {workload.dailyDistribution[day]} orë</p>
                      </TooltipContent>
                    </Tooltip>
                  ))}
                  
                  <div className="flex justify-center">
                    <Badge className={`text-xs ${status.color}`}>
                      <StatusIcon className="w-3 h-3 mr-1" />
                      {workload.totalPeriods}h
                    </Badge>
                  </div>
                  
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="text-center text-sm text-muted-foreground cursor-default">
                        {workload.classesCount} kl.
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <div className="text-xs">
                        <p>Teori: {workload.theoryPeriods}h</p>
                        <p>Praktikë: {workload.practicePeriods}h</p>
                        <p>Klasa: {workload.classesCount}</p>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </div>
              );
            })}
          </div>
        </TooltipProvider>
      </CardContent>
    </Card>
  );
};

export default TeacherWorkloadHeatmap;
