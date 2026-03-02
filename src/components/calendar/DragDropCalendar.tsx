import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format, startOfWeek, addDays, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isSameMonth, addWeeks, subWeeks, addMonths, subMonths } from 'date-fns';
import { sq } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Calendar, CalendarDays, Grid3X3, AlertTriangle, GripVertical, Check, X, Clock, User, BookOpen } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';

type ViewMode = 'day' | 'week' | 'month';

interface ScheduleEntry {
  id: string;
  day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';
  period: number;
  teacher_id: number | null;
  teacher_id_2: number | null;
  lesson_type: 'theory' | 'practice' | 'practice_split';
  class_id: string | null;
  classes?: { name: string } | null;
}

interface Profile {
  teacher_id: number;
  full_name: string;
  department?: string;
}

interface ConflictInfo {
  hasConflict: boolean;
  message: string;
  conflictingEntries?: ScheduleEntry[];
}

interface DragItem {
  entry: ScheduleEntry;
  sourceDay: string;
  sourcePeriod: number;
}

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'] as const;
const DAY_NAMES: Record<string, string> = {
  monday: 'E Hënë',
  tuesday: 'E Martë',
  wednesday: 'E Mërkurë',
  thursday: 'E Enjte',
  friday: 'E Premte',
};

const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8];

const LESSON_TYPE_COLORS: Record<string, string> = {
  theory: 'bg-primary/20 text-primary border-primary/30 hover:bg-primary/30',
  practice: 'bg-success/20 text-success border-success/30 hover:bg-success/30',
  practice_split: 'bg-accent/20 text-accent border-accent/30 hover:bg-accent/30',
};

const LESSON_TYPE_LABELS: Record<string, string> = {
  theory: 'Teori',
  practice: 'Praktikë',
  practice_split: 'Ndarë',
};

const DragDropCalendar = () => {
  const { userRole } = useAuth();
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [scheduleEntries, setScheduleEntries] = useState<ScheduleEntry[]>([]);
  const [profiles, setProfiles] = useState<Map<number, Profile>>(new Map());
  const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [dragItem, setDragItem] = useState<DragItem | null>(null);
  const [dropTarget, setDropTarget] = useState<{ day: string; period: number } | null>(null);
  const [conflictDialog, setConflictDialog] = useState<{ open: boolean; conflict: ConflictInfo | null; pendingMove: { entry: ScheduleEntry; targetDay: string; targetPeriod: number } | null }>({ open: false, conflict: null, pendingMove: null });

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (selectedClass) {
      fetchSchedule();
    }
  }, [selectedClass]);

  const fetchInitialData = async () => {
    try {
      const [classesRes, profilesRes] = await Promise.all([
        supabase.from('classes').select('id, name').order('name'),
        supabase.from('profiles').select('teacher_id, full_name, department'),
      ]);

      if (classesRes.error) throw classesRes.error;
      if (profilesRes.error) throw profilesRes.error;

      const profileMap = new Map<number, Profile>();
      profilesRes.data?.forEach((p) => profileMap.set(p.teacher_id, p));

      setClasses(classesRes.data || []);
      setProfiles(profileMap);

      if (classesRes.data && classesRes.data.length > 0) {
        setSelectedClass(classesRes.data[0].id);
      }
    } catch (error) {
      console.error('Error fetching initial data:', error);
      toast({ title: 'Gabim', description: 'Nuk u arrit të ngarkohen të dhënat.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const fetchSchedule = async () => {
    if (!selectedClass) return;

    try {
      const { data, error } = await supabase
        .from('schedule_entries')
        .select(`*, classes:class_id(name)`)
        .eq('class_id', selectedClass);

      if (error) throw error;
      setScheduleEntries(data || []);
    } catch (error) {
      console.error('Error fetching schedule:', error);
      toast({ title: 'Gabim', description: 'Nuk u arrit të ngarkohet orari.', variant: 'destructive' });
    }
  };

  const checkConflict = useCallback(async (entry: ScheduleEntry, targetDay: string, targetPeriod: number): Promise<ConflictInfo> => {
    if (!entry.teacher_id) return { hasConflict: false, message: '' };

    // Check if there's already an entry at the target slot for this class
    const existingEntry = scheduleEntries.find(
      e => e.day === targetDay as typeof DAYS[number] && e.period === targetPeriod && e.id !== entry.id
    );

    if (existingEntry) {
      return {
        hasConflict: true,
        message: `Konflikti: Kjo orë është e zënë nga ${getTeacherName(existingEntry.teacher_id)}.`,
        conflictingEntries: [existingEntry],
      };
    }

    // Check if the teacher is already teaching at this time in another class
    const { data: conflictData } = await supabase
      .from('schedule_entries')
      .select(`*, classes:class_id(name)`)
      .eq('day', targetDay as typeof DAYS[number])
      .eq('period', targetPeriod)
      .eq('teacher_id', entry.teacher_id)
      .neq('class_id', selectedClass);

    if (conflictData && conflictData.length > 0) {
      return {
        hasConflict: true,
        message: `Konflikti: ${getTeacherName(entry.teacher_id)} mëson në klasën "${conflictData[0].classes?.name}" në këtë orë.`,
        conflictingEntries: conflictData,
      };
    }

    return { hasConflict: false, message: '' };
  }, [scheduleEntries, selectedClass]);

  const getTeacherName = (teacherId: number | null): string => {
    if (!teacherId) return '-';
    return profiles.get(teacherId)?.full_name || `Mësues #${teacherId}`;
  };

  const handleDragStart = (entry: ScheduleEntry, day: string, period: number) => {
    if (userRole !== 'admin') return;
    setDragItem({ entry, sourceDay: day, sourcePeriod: period });
  };

  const handleDragOver = (e: React.DragEvent, day: string, period: number) => {
    e.preventDefault();
    if (dragItem && (day !== dragItem.sourceDay || period !== dragItem.sourcePeriod)) {
      setDropTarget({ day, period });
    }
  };

  const handleDragLeave = () => {
    setDropTarget(null);
  };

  const handleDrop = async (targetDay: string, targetPeriod: number) => {
    if (!dragItem || userRole !== 'admin') return;

    const conflict = await checkConflict(dragItem.entry, targetDay, targetPeriod);

    if (conflict.hasConflict) {
      setConflictDialog({
        open: true,
        conflict,
        pendingMove: { entry: dragItem.entry, targetDay, targetPeriod },
      });
    } else {
      await moveEntry(dragItem.entry, targetDay, targetPeriod);
    }

    setDragItem(null);
    setDropTarget(null);
  };

  const moveEntry = async (entry: ScheduleEntry, targetDay: string, targetPeriod: number) => {
    try {
      const { error } = await supabase
        .from('schedule_entries')
        .update({ day: targetDay as typeof DAYS[number], period: targetPeriod })
        .eq('id', entry.id);

      if (error) throw error;

      toast({ title: 'Sukses', description: 'Orari u përditësua me sukses.' });
      fetchSchedule();
    } catch (error) {
      console.error('Error moving entry:', error);
      toast({ title: 'Gabim', description: 'Nuk u arrit të zhvendoset mësimi.', variant: 'destructive' });
    }
  };

  const forceMove = async () => {
    if (!conflictDialog.pendingMove) return;

    const { entry, targetDay, targetPeriod } = conflictDialog.pendingMove;

    // Delete conflicting entries first
    if (conflictDialog.conflict?.conflictingEntries) {
      for (const conflict of conflictDialog.conflict.conflictingEntries) {
        if (conflict.class_id === selectedClass) {
          await supabase.from('schedule_entries').delete().eq('id', conflict.id);
        }
      }
    }

    await moveEntry(entry, targetDay, targetPeriod);
    setConflictDialog({ open: false, conflict: null, pendingMove: null });
  };

  const navigate = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      switch (viewMode) {
        case 'day':
          return direction === 'prev' ? addDays(prev, -1) : addDays(prev, 1);
        case 'week':
          return direction === 'prev' ? subWeeks(prev, 1) : addWeeks(prev, 1);
        case 'month':
          return direction === 'prev' ? subMonths(prev, 1) : addMonths(prev, 1);
        default:
          return prev;
      }
    });
  };

  const getEntryForSlot = (day: string, period: number) => {
    return scheduleEntries.find(e => e.day === day && e.period === period);
  };

  const renderEntry = (entry: ScheduleEntry, day: string, period: number) => {
    const isDragging = dragItem?.entry.id === entry.id;
    const isAdmin = userRole === 'admin';

    return (
      <motion.div
        key={entry.id}
        layout
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: isDragging ? 0.5 : 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className={`
          relative p-2 rounded-lg border transition-all cursor-move
          ${LESSON_TYPE_COLORS[entry.lesson_type]}
          ${isDragging ? 'ring-2 ring-primary' : ''}
          ${isAdmin ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'}
        `}
        draggable={isAdmin}
        onDragStart={() => handleDragStart(entry, day, period)}
        onDragEnd={() => { setDragItem(null); setDropTarget(null); }}
      >
        {isAdmin && (
          <GripVertical className="absolute top-1 right-1 w-3 h-3 opacity-30" />
        )}
        <Badge variant="outline" className="text-[10px] mb-1">
          {LESSON_TYPE_LABELS[entry.lesson_type]}
        </Badge>
        <div className="flex items-center gap-1 text-xs font-medium">
          <User className="w-3 h-3" />
          <span className="truncate">{getTeacherName(entry.teacher_id)}</span>
        </div>
        {entry.lesson_type === 'practice_split' && entry.teacher_id_2 && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
            <User className="w-3 h-3" />
            <span className="truncate">{getTeacherName(entry.teacher_id_2)}</span>
          </div>
        )}
      </motion.div>
    );
  };

  const renderWeekView = () => {
    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse min-w-[800px]">
          <thead>
            <tr className="bg-muted/50">
              <th className="p-3 text-left font-semibold w-16 border-b">
                <Clock className="w-4 h-4" />
              </th>
              {DAYS.map(day => (
                <th key={day} className="p-3 text-left font-semibold border-b min-w-[150px]">
                  <div className="flex items-center gap-2">
                    <span>{DAY_NAMES[day]}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERIODS.map(period => (
              <tr key={period} className="border-b hover:bg-muted/20 transition-colors">
                <td className="p-3 font-medium text-center bg-muted/30">
                  <div className="flex flex-col items-center">
                    <span className="text-lg font-bold">{period}</span>
                    <span className="text-[10px] text-muted-foreground">ora</span>
                  </div>
                </td>
                {DAYS.map(day => {
                  const entry = getEntryForSlot(day, period);
                  const isDropZone = dropTarget?.day === day && dropTarget?.period === period;

                  return (
                    <td
                      key={day}
                      className={`p-2 border-l transition-all ${isDropZone ? 'bg-primary/10 ring-2 ring-primary ring-inset' : ''}`}
                      onDragOver={(e) => handleDragOver(e, day, period)}
                      onDragLeave={handleDragLeave}
                      onDrop={() => handleDrop(day, period)}
                    >
                      <AnimatePresence mode="wait">
                        {entry ? (
                          renderEntry(entry, day, period)
                        ) : (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: isDropZone ? 1 : 0.3 }}
                            className={`h-16 rounded-lg border-2 border-dashed flex items-center justify-center
                              ${isDropZone ? 'border-primary bg-primary/5' : 'border-muted-foreground/20'}
                            `}
                          >
                            {isDropZone && <span className="text-xs text-primary font-medium">Lësho këtu</span>}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderDayView = () => {
    const dayOfWeek = format(currentDate, 'EEEE').toLowerCase();
    const dayKey = DAYS.includes(dayOfWeek as typeof DAYS[number]) ? dayOfWeek : 'monday';

    return (
      <div className="space-y-2">
        <h3 className="text-xl font-bold mb-4">{format(currentDate, 'EEEE, d MMMM yyyy', { locale: sq })}</h3>
        <div className="grid gap-2">
          {PERIODS.map(period => {
            const entry = getEntryForSlot(dayKey, period);
            const isDropZone = dropTarget?.day === dayKey && dropTarget?.period === period;

            return (
              <div
                key={period}
                className={`flex gap-4 p-3 rounded-lg border transition-all ${isDropZone ? 'bg-primary/10 ring-2 ring-primary' : 'bg-card'}`}
                onDragOver={(e) => handleDragOver(e, dayKey, period)}
                onDragLeave={handleDragLeave}
                onDrop={() => handleDrop(dayKey, period)}
              >
                <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center shrink-0">
                  <span className="text-lg font-bold">{period}</span>
                </div>
                <div className="flex-1">
                  {entry ? (
                    renderEntry(entry, dayKey, period)
                  ) : (
                    <div className="h-12 rounded-lg border-2 border-dashed border-muted-foreground/20 flex items-center justify-center text-muted-foreground text-sm">
                      Bosh
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderMonthView = () => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

    // Group entries by day
    const entriesByDay: Record<string, number> = {};
    scheduleEntries.forEach(entry => {
      entriesByDay[entry.day] = (entriesByDay[entry.day] || 0) + 1;
    });

    return (
      <div className="space-y-4">
        <h3 className="text-xl font-bold">{format(currentDate, 'MMMM yyyy', { locale: sq })}</h3>
        <div className="grid grid-cols-7 gap-2">
          {['Hë', 'Ma', 'Më', 'En', 'Pr', 'Sh', 'Di'].map(d => (
            <div key={d} className="text-center text-sm font-medium text-muted-foreground py-2">{d}</div>
          ))}
          {days.map(day => {
            const dayOfWeek = format(day, 'EEEE').toLowerCase();
            const count = entriesByDay[dayOfWeek] || 0;
            const isToday = isSameDay(day, new Date());
            const isCurrentMonth = isSameMonth(day, currentDate);

            return (
              <div
                key={day.toISOString()}
                className={`p-2 rounded-lg border text-center min-h-[60px] transition-all
                  ${isToday ? 'ring-2 ring-primary bg-primary/5' : ''}
                  ${!isCurrentMonth ? 'opacity-30' : ''}
                  ${['saturday', 'sunday'].includes(dayOfWeek) ? 'bg-muted/30' : ''}
                `}
              >
                <span className={`text-sm font-medium ${isToday ? 'text-primary' : ''}`}>
                  {format(day, 'd')}
                </span>
                {count > 0 && DAYS.includes(dayOfWeek as typeof DAYS[number]) && (
                  <div className="mt-1">
                    <Badge variant="secondary" className="text-[10px]">
                      {count} mësime
                    </Badge>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground">Duke ngarkuar kalendarin...</p>
        </div>
      </div>
    );
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b bg-gradient-to-r from-card to-muted/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary" />
            Kalendari i Orarit
          </CardTitle>

          <div className="flex flex-wrap items-center gap-2">
            <Select value={selectedClass} onValueChange={setSelectedClass}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Zgjidhni klasën" />
              </SelectTrigger>
              <SelectContent>
                {classes.map(cls => (
                  <SelectItem key={cls.id} value={cls.id}>{cls.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex items-center border rounded-lg overflow-hidden">
              <Button variant="ghost" size="sm" className={viewMode === 'day' ? 'bg-muted' : ''} onClick={() => setViewMode('day')}>
                <Calendar className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className={viewMode === 'week' ? 'bg-muted' : ''} onClick={() => setViewMode('week')}>
                <CalendarDays className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className={viewMode === 'month' ? 'bg-muted' : ''} onClick={() => setViewMode('month')}>
                <Grid3X3 className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex items-center gap-1">
              <Button variant="outline" size="icon" onClick={() => navigate('prev')}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>
                Sot
              </Button>
              <Button variant="outline" size="icon" onClick={() => navigate('next')}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-2 mt-4">
          {Object.entries(LESSON_TYPE_LABELS).map(([type, label]) => (
            <Badge key={type} variant="outline" className={LESSON_TYPE_COLORS[type]}>
              {label}
            </Badge>
          ))}
        </div>
      </CardHeader>

      <CardContent className="p-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${viewMode}-${currentDate.toISOString()}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {viewMode === 'day' && renderDayView()}
            {viewMode === 'week' && renderWeekView()}
            {viewMode === 'month' && renderMonthView()}
          </motion.div>
        </AnimatePresence>
      </CardContent>

      {/* Conflict Dialog */}
      <Dialog open={conflictDialog.open} onOpenChange={(open) => !open && setConflictDialog({ open: false, conflict: null, pendingMove: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-warning">
              <AlertTriangle className="w-5 h-5" />
              Konflikt Detektuar
            </DialogTitle>
          </DialogHeader>
          <Alert variant="destructive">
            <AlertTriangle className="w-4 h-4" />
            <AlertDescription>{conflictDialog.conflict?.message}</AlertDescription>
          </Alert>
          <p className="text-sm text-muted-foreground">
            Dëshironi të zëvendësoni mësimin ekzistues me këtë?
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConflictDialog({ open: false, conflict: null, pendingMove: null })}>
              <X className="w-4 h-4 mr-2" />
              Anulo
            </Button>
            <Button variant="destructive" onClick={forceMove}>
              <Check className="w-4 h-4 mr-2" />
              Zëvendëso
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default DragDropCalendar;