import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, BookOpen, Beaker, Users, Clock } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import DashboardLayout from '@/components/layout/DashboardLayout';

interface ScheduleEntry {
  id: string;
  day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';
  period: number;
  lesson_type: 'theory' | 'practice' | 'practice_split';
  class_id: string;
  teacher_id: number | null;
  teacher_id_2: number | null;
}

interface ClassInfo {
  id: string;
  name: string;
}

const daysMap = {
  monday: 'E Hënë',
  tuesday: 'E Martë',
  wednesday: 'E Mërkurë',
  thursday: 'E Enjte',
  friday: 'E Premte',
};

const daysOrder = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'] as const;

const periodTimes = [
  { start: '08:00', end: '08:45' },
  { start: '08:50', end: '09:35' },
  { start: '09:50', end: '10:35' },
  { start: '10:40', end: '11:25' },
  { start: '11:35', end: '12:20' },
  { start: '12:25', end: '13:10' },
  { start: '13:20', end: '14:05' },
  { start: '14:10', end: '14:55' },
];

const MySchedule = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [scheduleEntries, setScheduleEntries] = useState<ScheduleEntry[]>([]);
  const [classes, setClasses] = useState<Map<string, ClassInfo>>(new Map());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.teacher_id) {
      fetchData();
    }
  }, [profile?.teacher_id]);

  const fetchData = async () => {
    try {
      const { data: entries, error: entriesError } = await supabase
        .from('schedule_entries')
        .select('*')
        .or(`teacher_id.eq.${profile!.teacher_id},teacher_id_2.eq.${profile!.teacher_id}`);

      if (entriesError) throw entriesError;

      const classIds = [...new Set(entries?.map(e => e.class_id).filter(Boolean))];
      if (classIds.length > 0) {
        const { data: classesData, error: classesError } = await supabase
          .from('classes')
          .select('id, name')
          .in('id', classIds);

        if (classesError) throw classesError;

        const classMap = new Map<string, ClassInfo>();
        classesData?.forEach((cls) => {
          classMap.set(cls.id, cls);
        });
        setClasses(classMap);
      }

      setScheduleEntries(entries || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: 'Gabim',
        description: 'Nuk u arrit të ngarkohen të dhënat.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const getEntryForDayAndPeriod = (day: string, period: number): ScheduleEntry | undefined => {
    return scheduleEntries.find((entry) => entry.day === day && entry.period === period);
  };

  const getClassName = (classId: string): string => {
    const cls = classes.get(classId);
    return cls?.name || '-';
  };

  const getLessonTypeInfo = (entry: ScheduleEntry) => {
    const isSecondaryTeacher = entry.teacher_id_2 === profile?.teacher_id;
    
    if (entry.lesson_type === 'theory') {
      return {
        label: 'Teori',
        icon: BookOpen,
        bgClass: 'bg-primary/10 border-primary/30',
        badgeClass: 'bg-primary text-primary-foreground',
        notation: `nr${entry.teacher_id}`,
      };
    } else if (entry.lesson_type === 'practice') {
      return {
        label: 'Praktikë',
        icon: Beaker,
        bgClass: 'bg-accent/10 border-accent/30',
        badgeClass: 'bg-accent text-accent-foreground',
        notation: `P${entry.teacher_id}`,
      };
    } else {
      return {
        label: 'Praktikë e Ndarë',
        icon: Users,
        bgClass: 'bg-success/10 border-success/30',
        badgeClass: 'bg-success text-success-foreground',
        notation: `P${entry.teacher_id}/${entry.teacher_id_2}`,
        highlight: isSecondaryTeacher,
      };
    }
  };

  // Statistics
  const totalPeriods = scheduleEntries.length;
  const theoryPeriods = scheduleEntries.filter(e => e.lesson_type === 'theory').length;
  const practicePeriods = scheduleEntries.filter(e => e.lesson_type === 'practice').length;
  const splitPeriods = scheduleEntries.filter(e => e.lesson_type === 'practice_split').length;
  const uniqueClasses = new Set(scheduleEntries.map(e => e.class_id)).size;

  if (loading) {
    return (
      <DashboardLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="relative">
              <div className="w-16 h-16 border-4 border-primary/30 rounded-full" />
              <div className="absolute inset-0 w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
            <p className="text-muted-foreground animate-pulse">Duke ngarkuar orarin...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')} className="shrink-0">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-3">
                <div className="p-2 rounded-xl bg-gradient-to-br from-primary to-accent text-white">
                  <Calendar className="w-6 h-6" />
                </div>
                Orari Im Javor
              </h1>
              <p className="text-muted-foreground mt-1">
                ID: <span className="font-semibold text-primary">{profile?.teacher_id}</span> • {profile?.full_name}
              </p>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
            <CardContent className="p-4 text-center">
              <Clock className="w-5 h-5 mx-auto mb-1 text-primary" />
              <p className="text-2xl font-bold text-primary">{totalPeriods}</p>
              <p className="text-xs text-muted-foreground">Orë/Javë</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-blue-500/10 to-blue-500/5 border-blue-500/20">
            <CardContent className="p-4 text-center">
              <BookOpen className="w-5 h-5 mx-auto mb-1 text-blue-500" />
              <p className="text-2xl font-bold text-blue-500">{theoryPeriods}</p>
              <p className="text-xs text-muted-foreground">Teori</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-accent/10 to-accent/5 border-accent/20">
            <CardContent className="p-4 text-center">
              <Beaker className="w-5 h-5 mx-auto mb-1 text-accent" />
              <p className="text-2xl font-bold text-accent">{practicePeriods}</p>
              <p className="text-xs text-muted-foreground">Praktikë</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-success/10 to-success/5 border-success/20">
            <CardContent className="p-4 text-center">
              <Users className="w-5 h-5 mx-auto mb-1 text-success" />
              <p className="text-2xl font-bold text-success">{splitPeriods}</p>
              <p className="text-xs text-muted-foreground">Të Ndara</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-purple-500/10 to-purple-500/5 border-purple-500/20">
            <CardContent className="p-4 text-center">
              <Calendar className="w-5 h-5 mx-auto mb-1 text-purple-500" />
              <p className="text-2xl font-bold text-purple-500">{uniqueClasses}</p>
              <p className="text-xs text-muted-foreground">Klasa</p>
            </CardContent>
          </Card>
        </div>

        {/* Schedule Grid */}
        <Card className="overflow-hidden border-0 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-primary/5 via-transparent to-accent/5 border-b">
            <CardTitle className="text-lg">Orari Javor</CardTitle>
            <CardDescription>
              Të gjitha orët e mësimit ku jeni caktuar si mësues primar ose sekondar
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse min-w-[800px]">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="p-3 text-left font-semibold border-b w-[100px]">
                      <div className="flex flex-col items-center">
                        <span className="text-xs text-muted-foreground">Ora</span>
                      </div>
                    </th>
                    {daysOrder.map((day) => {
                      const dayCount = scheduleEntries.filter(e => e.day === day).length;
                      return (
                        <th key={day} className="p-3 text-center font-semibold border-b min-w-[140px]">
                          <div className="flex flex-col items-center">
                            <span>{daysMap[day]}</span>
                            <Badge variant="secondary" className="mt-1 text-xs">
                              {dayCount} orë
                            </Badge>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((period) => (
                    <tr key={period} className="hover:bg-muted/30 transition-colors">
                      <td className="p-3 border-b bg-muted/20">
                        <div className="flex flex-col items-center text-center">
                          <span className="font-bold text-lg">{period}</span>
                          <span className="text-xs text-muted-foreground">
                            {periodTimes[period - 1]?.start}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {periodTimes[period - 1]?.end}
                          </span>
                        </div>
                      </td>
                      {daysOrder.map((day) => {
                        const entry = getEntryForDayAndPeriod(day, period);
                        if (!entry) {
                          return (
                            <td key={day} className="p-2 border-b text-center">
                              <span className="text-muted-foreground/50">—</span>
                            </td>
                          );
                        }

                        const typeInfo = getLessonTypeInfo(entry);
                        const Icon = typeInfo.icon;

                        return (
                          <td key={day} className="p-2 border-b">
                            <div className={`rounded-xl p-3 border ${typeInfo.bgClass} transition-all hover:scale-[1.02] hover:shadow-md`}>
                              <div className="flex items-start justify-between gap-2 mb-2">
                                <Badge className={typeInfo.badgeClass + ' text-xs'}>
                                  {getClassName(entry.class_id)}
                                </Badge>
                                <Icon className="w-4 h-4 opacity-60" />
                              </div>
                              <div className="space-y-1">
                                <Badge variant="outline" className="text-xs w-full justify-center font-mono">
                                  {typeInfo.notation}
                                </Badge>
                                <p className="text-xs text-muted-foreground text-center">
                                  {typeInfo.label}
                                </p>
                              </div>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Legend */}
        <Card>
          <CardContent className="p-4">
            <h3 className="text-sm font-semibold mb-3">Legenda</h3>
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-primary/20 border border-primary/30" />
                <span className="text-sm">nr[ID] = Orë Teorike</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-accent/20 border border-accent/30" />
                <span className="text-sm">P[ID] = Orë Praktike</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-success/20 border border-success/30" />
                <span className="text-sm">P[ID]/[ID] = Praktikë e Ndarë</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Per-day stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {daysOrder.map((dayKey) => {
            const dayCount = scheduleEntries.filter(e => e.day === dayKey).length;
            const maxPeriods = 8;
            const percentage = Math.round((dayCount / maxPeriods) * 100);
            return (
              <Card key={dayKey} className="overflow-hidden">
                <CardContent className="p-4">
                  <p className="text-sm font-medium text-muted-foreground">{daysMap[dayKey]}</p>
                  <p className="text-2xl font-bold">{dayCount} <span className="text-sm font-normal text-muted-foreground">orë</span></p>
                  <div className="mt-2 h-2 rounded-full bg-muted overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default MySchedule;
