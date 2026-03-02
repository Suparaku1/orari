import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  ArrowLeft, 
  CalendarDays, 
  Clock, 
  Save, 
  FileText,
  CheckCircle,
  XCircle,
  AlertCircle,
  User,
  Download,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Users,
  MessageSquare
} from 'lucide-react';
import { toast } from 'sonner';
import Footer from '@/components/Footer';
import SubstitutionActions from '@/components/calendar/SubstitutionActions';
import ContactAdminForm from '@/components/admin/ContactAdminForm';
import { format, parseISO, isWithinInterval, startOfMonth, endOfMonth, eachDayOfInterval, getDay, addMonths, subMonths } from 'date-fns';
import { sq } from 'date-fns/locale';
import DashboardLayout from '@/components/layout/DashboardLayout';

interface LeaveRequest {
  id: string;
  start_date: string;
  end_date: string;
  status: string;
  reason: string;
  start_period: number | null;
  end_period: number | null;
  leave_type: string | null;
}

interface AvailabilityEntry {
  id: string;
  date: string;
  is_available: boolean;
  notes: string | null;
}

interface Substitution {
  id: string;
  substitution_date: string;
  status: string;
  notes: string | null;
  schedule_entry: {
    period: number;
    day: string;
    lesson_type: string;
    classes: { name: string } | null;
  } | null;
  original_teacher: {
    full_name: string;
    id?: string;
  } | null;
}

interface ScheduleEntry {
  id: string;
  day: string;
  period: number;
  lesson_type: string;
  classes: { name: string } | null;
}

const DAYS_MAP: Record<string, number> = {
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
};

const DAY_NAMES: Record<string, string> = {
  monday: 'E Hënë',
  tuesday: 'E Martë',
  wednesday: 'E Mërkurë',
  thursday: 'E Enjte',
  friday: 'E Premte',
};

const PERIOD_TIMES = [
  '08:00 - 08:45',
  '08:50 - 09:35',
  '09:50 - 10:35',
  '10:40 - 11:25',
  '11:35 - 12:20',
  '12:25 - 13:10',
  '13:15 - 14:00',
];

const TeacherCalendar = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [availability, setAvailability] = useState<AvailabilityEntry[]>([]);
  const [substitutions, setSubstitutions] = useState<Substitution[]>([]);
  const [schedule, setSchedule] = useState<ScheduleEntry[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Availability form state
  const [currentAvailability, setCurrentAvailability] = useState<{
    is_available: boolean;
    notes: string;
  }>({ is_available: true, notes: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile?.teacher_id) {
      fetchAllData();
    }
  }, [profile]);

  useEffect(() => {
    if (selectedDate && availability.length > 0) {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      const existing = availability.find(a => a.date === dateStr);
      if (existing) {
        setCurrentAvailability({
          is_available: existing.is_available,
          notes: existing.notes || '',
        });
      } else {
        setCurrentAvailability({ is_available: true, notes: '' });
      }
    }
  }, [selectedDate, availability]);

  const fetchAllData = async () => {
    setLoading(true);
    await Promise.all([
      fetchLeaves(),
      fetchAvailability(),
      fetchSubstitutions(),
      fetchSchedule(),
    ]);
    setLoading(false);
  };

  const fetchLeaves = async () => {
    const { data, error } = await supabase
      .from('leave_requests')
      .select('*')
      .eq('teacher_id', profile?.teacher_id)
      .order('start_date', { ascending: false });

    if (!error && data) {
      setLeaves(data);
    }
  };

  const fetchAvailability = async () => {
    const { data, error } = await supabase
      .from('teacher_availability')
      .select('*')
      .eq('teacher_id', profile?.teacher_id);

    if (!error && data) {
      setAvailability(data);
    }
  };

  const fetchSubstitutions = async () => {
    const { data, error } = await supabase
      .from('substitutions')
      .select(`
        id,
        substitution_date,
        status,
        notes,
        schedule_entry:schedule_entry_id (
          period,
          day,
          lesson_type,
          classes:class_id (name)
        ),
        original_teacher:original_teacher_id (full_name, id)
      `)
      .eq('substitute_teacher_id', profile?.teacher_id)
      .order('substitution_date', { ascending: false });

    if (!error && data) {
      setSubstitutions(data as any);
    }
  };

  const fetchSchedule = async () => {
    const { data, error } = await supabase
      .from('schedule_entries')
      .select(`
        id,
        day,
        period,
        lesson_type,
        classes:class_id (name)
      `)
      .eq('teacher_id', profile?.teacher_id)
      .order('period');

    if (!error && data) {
      setSchedule(data as any);
    }
  };

  const handleSaveAvailability = async () => {
    if (!selectedDate || !profile?.teacher_id) return;

    setSaving(true);
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const existing = availability.find(a => a.date === dateStr);

    if (existing) {
      const { error } = await supabase
        .from('teacher_availability')
        .update({
          is_available: currentAvailability.is_available,
          notes: currentAvailability.notes || null,
        })
        .eq('id', existing.id);

      if (error) {
        toast.error('Gabim në përditësim');
      } else {
        toast.success('Disponueshmëria u përditësua');
        fetchAvailability();
      }
    } else {
      const { error } = await supabase
        .from('teacher_availability')
        .insert({
          teacher_id: profile.teacher_id,
          date: dateStr,
          is_available: currentAvailability.is_available,
          notes: currentAvailability.notes || null,
        });

      if (error) {
        toast.error('Gabim në ruajtje');
      } else {
        toast.success('Disponueshmëria u ruajt');
        fetchAvailability();
      }
    }
    setSaving(false);
  };

  // Get schedule for a specific day of week
  const getScheduleForDay = (dayOfWeek: number) => {
    const dayName = Object.entries(DAYS_MAP).find(([_, num]) => num === dayOfWeek)?.[0];
    if (!dayName) return [];
    return schedule.filter(s => s.day === dayName).sort((a, b) => a.period - b.period);
  };

  // Get info for selected date
  const getSelectedDateInfo = () => {
    if (!selectedDate) return { leaves: [], availability: null, substitutions: [], schedule: [] };

    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const dayOfWeek = getDay(selectedDate);
    
    const dayLeaves = leaves.filter(l => {
      const start = parseISO(l.start_date);
      const end = parseISO(l.end_date);
      return isWithinInterval(selectedDate, { start, end });
    });

    const dayAvailability = availability.find(a => a.date === dateStr);
    const daySubstitutions = substitutions.filter(s => s.substitution_date === dateStr);
    const daySchedule = getScheduleForDay(dayOfWeek);

    return { leaves: dayLeaves, availability: dayAvailability, substitutions: daySubstitutions, schedule: daySchedule };
  };

  // Compute dates with events for calendar modifiers
  const calendarModifiers = useMemo(() => {
    const leaveDates: Date[] = [];
    leaves.forEach(l => {
      const start = parseISO(l.start_date);
      const end = parseISO(l.end_date);
      eachDayOfInterval({ start, end }).forEach(d => leaveDates.push(d));
    });

    const unavailableDates = availability.filter(a => !a.is_available).map(a => parseISO(a.date));
    const availableDates = availability.filter(a => a.is_available).map(a => parseISO(a.date));
    const substitutionDates = substitutions.map(s => parseISO(s.substitution_date));

    // Days with regular schedule (Monday-Friday)
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const scheduleDates = eachDayOfInterval({ start: monthStart, end: monthEnd })
      .filter(d => {
        const dow = getDay(d);
        return dow >= 1 && dow <= 5 && getScheduleForDay(dow).length > 0;
      });

    return {
      leave: leaveDates,
      unavailable: unavailableDates,
      available: availableDates,
      substitution: substitutionDates,
      hasSchedule: scheduleDates,
    };
  }, [leaves, availability, substitutions, schedule, currentMonth]);

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
      approved: { variant: "default", label: "Aprovuar" },
      pending: { variant: "secondary", label: "Në Pritje" },
      rejected: { variant: "destructive", label: "Refuzuar" },
      confirmed: { variant: "default", label: "Konfirmuar" },
    };
    const c = config[status] || { variant: "outline", label: status };
    return <Badge variant={c.variant}>{c.label}</Badge>;
  };

  const getLessonTypeBadge = (type: string) => {
    const config: Record<string, { className: string; label: string }> = {
      theory: { className: 'bg-blue-500/20 text-blue-700 dark:text-blue-300', label: 'Teori' },
      practice: { className: 'bg-green-500/20 text-green-700 dark:text-green-300', label: 'Praktikë' },
      practice_split: { className: 'bg-purple-500/20 text-purple-700 dark:text-purple-300', label: 'Praktikë e Ndarë' },
    };
    const c = config[type] || { className: 'bg-muted', label: type };
    return <Badge variant="outline" className={c.className}>{c.label}</Badge>;
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentMonth(prev => direction === 'prev' ? subMonths(prev, 1) : addMonths(prev, 1));
  };

  const exportCalendar = () => {
    let icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//School Schedule//AL
CALSCALE:GREGORIAN
METHOD:PUBLISH
`;

    // Add leaves
    leaves.forEach(leave => {
      const startStr = format(parseISO(leave.start_date), 'yyyyMMdd');
      const endStr = format(parseISO(leave.end_date), 'yyyyMMdd');
      icsContent += `BEGIN:VEVENT
DTSTART;VALUE=DATE:${startStr}
DTEND;VALUE=DATE:${endStr}
SUMMARY:Leje - ${leave.leave_type || 'Tjetër'}
DESCRIPTION:${leave.reason}
UID:leave-${leave.id}@school
END:VEVENT
`;
    });

    // Add substitutions
    substitutions.forEach(sub => {
      const dateStr = format(parseISO(sub.substitution_date), 'yyyyMMdd');
      icsContent += `BEGIN:VEVENT
DTSTART;VALUE=DATE:${dateStr}
DTEND;VALUE=DATE:${dateStr}
SUMMARY:Zëvendësim - ${sub.schedule_entry?.classes?.name || 'Klasë'}
DESCRIPTION:Ora ${sub.schedule_entry?.period || '?'}${sub.notes ? ' - ' + sub.notes : ''}
UID:sub-${sub.id}@school
END:VEVENT
`;
    });

    icsContent += 'END:VCALENDAR';

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kalendari_${profile?.full_name?.replace(/\s+/g, '_') || 'mesues'}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const { leaves: dayLeaves, availability: dayAvailability, substitutions: daySubstitutions, schedule: daySchedule } = getSelectedDateInfo();
  const isWeekday = selectedDate ? getDay(selectedDate) >= 1 && getDay(selectedDate) <= 5 : false;

  return (
    <DashboardLayout>
      <div className="min-h-screen flex flex-col">
        <header className="border-b bg-card">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')}>
                  <ArrowLeft className="w-5 h-5" />
                </Button>
                <div>
                  <h1 className="text-2xl font-bold text-foreground">Kalendari Im</h1>
                  <p className="text-sm text-muted-foreground">Lejet, orari, disponueshmëria dhe zëvendësimet në një vend</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <ContactAdminForm 
                  trigger={
                    <Button variant="outline" className="gap-2">
                      <MessageSquare className="w-4 h-4" />
                      Raporto Problem
                    </Button>
                  }
                />
                <Button variant="outline" onClick={exportCalendar}>
                  <Download className="w-4 h-4 mr-2" />
                  Eksporto ICS
                </Button>
              </div>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8 flex-1">
          {/* Stats Summary */}
          <div className="grid gap-4 md:grid-cols-4 mb-6">
            <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 rounded-full bg-primary/20">
                  <BookOpen className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{schedule.length}</p>
                  <p className="text-xs text-muted-foreground">Orë/Javë</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-accent/10 to-accent/5">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 rounded-full bg-accent/20">
                  <FileText className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{leaves.filter(l => l.status === 'approved').length}</p>
                  <p className="text-xs text-muted-foreground">Leje të Aprovuara</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-warning/10 to-warning/5">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 rounded-full bg-warning/20">
                  <Users className="w-5 h-5 text-warning" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{substitutions.filter(s => s.status === 'confirmed').length}</p>
                  <p className="text-xs text-muted-foreground">Zëvendësime</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-success/10 to-success/5">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 rounded-full bg-success/20">
                  <CheckCircle className="w-5 h-5 text-success" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{availability.filter(a => a.is_available).length}</p>
                  <p className="text-xs text-muted-foreground">Ditë të Disponueshme</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Calendar */}
            <Card className="lg:col-span-1">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <CalendarDays className="w-5 h-5" />
                    Kalendari
                  </CardTitle>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <Button variant="ghost" size="icon" onClick={() => navigateMonth('prev')}>
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <span className="font-medium">{format(currentMonth, 'MMMM yyyy', { locale: sq })}</span>
                  <Button variant="ghost" size="icon" onClick={() => navigateMonth('next')}>
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  month={currentMonth}
                  onMonthChange={setCurrentMonth}
                  locale={sq}
                  className="rounded-md border pointer-events-auto"
                  modifiers={{
                    leave: calendarModifiers.leave,
                    unavailable: calendarModifiers.unavailable,
                    available: calendarModifiers.available,
                    substitution: calendarModifiers.substitution,
                    hasSchedule: calendarModifiers.hasSchedule,
                  }}
                  modifiersClassNames={{
                    leave: 'bg-destructive/30 font-bold',
                    unavailable: 'bg-destructive/20 line-through',
                    available: 'bg-success/20',
                    substitution: 'ring-2 ring-warning',
                    hasSchedule: 'font-semibold',
                  }}
                />
                
                {/* Legend */}
                <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-destructive/30 rounded" />
                    <span>Leje</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-destructive/20 rounded line-through" />
                    <span>Jo i disponueshëm</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-success/20 rounded" />
                    <span>I disponueshëm</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-warning rounded" />
                    <span>Zëvendësim</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Day Details */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  {selectedDate ? format(selectedDate, 'EEEE, d MMMM yyyy', { locale: sq }) : 'Zgjidhni një datë'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="overview">
                  <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="overview">Përmbledhje</TabsTrigger>
                    <TabsTrigger value="schedule">Orari</TabsTrigger>
                    <TabsTrigger value="availability">Disponueshmëria</TabsTrigger>
                    <TabsTrigger value="substitutions">Zëvendësimet</TabsTrigger>
                  </TabsList>

                  <TabsContent value="overview" className="space-y-4 mt-4">
                    {/* Schedule for this day */}
                    {isWeekday && daySchedule.length > 0 && (
                      <div>
                        <h3 className="font-medium flex items-center gap-2 mb-2">
                          <BookOpen className="w-4 h-4" />
                          Orari i Ditës
                        </h3>
                        <div className="space-y-2">
                          {daySchedule.map(entry => (
                            <div key={entry.id} className="p-3 border rounded-lg bg-muted/30 flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <span className="text-lg font-bold text-primary">Ora {entry.period}</span>
                                <span className="text-sm text-muted-foreground">{PERIOD_TIMES[entry.period - 1]}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{entry.classes?.name || 'Klasë'}</span>
                                {getLessonTypeBadge(entry.lesson_type)}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {isWeekday && daySchedule.length === 0 && (
                      <div className="p-4 border rounded-lg bg-muted/20 text-center">
                        <p className="text-muted-foreground">Nuk keni orë të planifikuara për këtë ditë</p>
                      </div>
                    )}

                    {!isWeekday && (
                      <div className="p-4 border rounded-lg bg-muted/20 text-center">
                        <p className="text-muted-foreground">Fundjavë - Nuk ka mësim</p>
                      </div>
                    )}

                    {/* Leaves for this day */}
                    <div>
                      <h3 className="font-medium flex items-center gap-2 mb-2">
                        <FileText className="w-4 h-4" />
                        Lejet
                      </h3>
                      {dayLeaves.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Nuk ka leje për këtë datë</p>
                      ) : (
                        <div className="space-y-2">
                          {dayLeaves.map(leave => (
                            <div key={leave.id} className="p-3 border rounded-lg bg-destructive/10 border-destructive/20">
                              <div className="flex items-center justify-between">
                                <span className="text-sm">
                                  {format(parseISO(leave.start_date), 'd MMM')} - {format(parseISO(leave.end_date), 'd MMM')}
                                </span>
                                {getStatusBadge(leave.status)}
                              </div>
                              <p className="text-sm text-muted-foreground mt-1">{leave.reason}</p>
                              {leave.start_period && leave.end_period && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  Orët: {leave.start_period} - {leave.end_period}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Availability status */}
                    <div>
                      <h3 className="font-medium flex items-center gap-2 mb-2">
                        <User className="w-4 h-4" />
                        Disponueshmëria
                      </h3>
                      {dayAvailability ? (
                        <div className={`p-3 border rounded-lg ${
                          dayAvailability.is_available 
                            ? 'bg-success/10 border-success/20' 
                            : 'bg-destructive/10 border-destructive/20'
                        }`}>
                          <div className="flex items-center gap-2">
                            {dayAvailability.is_available ? (
                              <CheckCircle className="w-4 h-4 text-success" />
                            ) : (
                              <XCircle className="w-4 h-4 text-destructive" />
                            )}
                            <span className="font-medium">
                              {dayAvailability.is_available ? 'I Disponueshëm' : 'Jo i Disponueshëm'}
                            </span>
                          </div>
                          {dayAvailability.notes && (
                            <p className="text-sm text-muted-foreground mt-1">{dayAvailability.notes}</p>
                          )}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">Nuk keni vendosur disponueshmërinë për këtë datë</p>
                      )}
                    </div>

                    {/* Substitutions for this day */}
                    {daySubstitutions.length > 0 && (
                      <div>
                        <h3 className="font-medium flex items-center gap-2 mb-2">
                          <AlertCircle className="w-4 h-4" />
                          Zëvendësimet e Ditës
                        </h3>
                        <div className="space-y-2">
                          {daySubstitutions.map(sub => (
                            <div key={sub.id} className="p-3 border rounded-lg bg-warning/10 border-warning/20">
                              <div className="flex items-center justify-between">
                                <span className="font-medium">
                                  {sub.schedule_entry?.classes?.name || 'Klasë'} - Ora {sub.schedule_entry?.period || '?'}
                                </span>
                                {getStatusBadge(sub.status)}
                              </div>
                              {sub.original_teacher && (
                                <p className="text-sm text-muted-foreground mt-1">
                                  Zëvendëson: {sub.original_teacher.full_name}
                                </p>
                              )}
                              {sub.notes && (
                                <p className="text-xs text-muted-foreground mt-1">{sub.notes}</p>
                              )}
                              <SubstitutionActions 
                                substitution={sub}
                                onUpdate={fetchSubstitutions}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="schedule" className="space-y-4 mt-4">
                    <h3 className="font-medium">Orari për {selectedDate ? format(selectedDate, 'EEEE', { locale: sq }) : 'ditën'}</h3>
                    {!isWeekday ? (
                      <div className="p-8 text-center border rounded-lg bg-muted/20">
                        <p className="text-muted-foreground">Fundjavë - Nuk ka mësim</p>
                      </div>
                    ) : daySchedule.length === 0 ? (
                      <div className="p-8 text-center border rounded-lg bg-muted/20">
                        <p className="text-muted-foreground">Nuk keni orë të planifikuara për këtë ditë</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {daySchedule.map(entry => (
                          <div key={entry.id} className="p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className="text-center min-w-[60px]">
                                  <p className="text-2xl font-bold text-primary">{entry.period}</p>
                                  <p className="text-xs text-muted-foreground">Ora</p>
                                </div>
                                <div className="h-12 w-px bg-border" />
                                <div>
                                  <p className="font-medium text-lg">{entry.classes?.name || 'Klasë'}</p>
                                  <p className="text-sm text-muted-foreground">{PERIOD_TIMES[entry.period - 1]}</p>
                                </div>
                              </div>
                              {getLessonTypeBadge(entry.lesson_type)}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="availability" className="space-y-4 mt-4">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="availability" className="text-base">
                        Jam i disponueshëm për orë shtesë
                      </Label>
                      <Switch
                        id="availability"
                        checked={currentAvailability.is_available}
                        onCheckedChange={(checked) => 
                          setCurrentAvailability(prev => ({ ...prev, is_available: checked }))
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Shënime (opsionale)</Label>
                      <Textarea
                        placeholder="P.sh. Jam i disponueshëm vetëm pas orës 10:00..."
                        value={currentAvailability.notes}
                        onChange={(e) => 
                          setCurrentAvailability(prev => ({ ...prev, notes: e.target.value }))
                        }
                        rows={4}
                      />
                    </div>

                    <Button onClick={handleSaveAvailability} disabled={saving} className="w-full">
                      <Save className="w-4 h-4 mr-2" />
                      Ruaj Disponueshmërinë
                    </Button>
                  </TabsContent>

                  <TabsContent value="substitutions" className="space-y-4 mt-4">
                    <h3 className="font-medium">Të Gjitha Zëvendësimet e Mia</h3>
                    {substitutions.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-8">
                        Nuk keni asnjë zëvendësim të caktuar
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-80 overflow-y-auto">
                        {substitutions.map(sub => (
                          <div key={sub.id} className="p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium">
                                  {format(parseISO(sub.substitution_date), 'EEEE, d MMMM', { locale: sq })}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  {sub.schedule_entry?.classes?.name || 'Klasë'} - Ora {sub.schedule_entry?.period || '?'}
                                </p>
                                {sub.original_teacher && (
                                  <p className="text-xs text-muted-foreground">
                                    Zëvendëson: {sub.original_teacher.full_name}
                                  </p>
                                )}
                              </div>
                              {getStatusBadge(sub.status)}
                            </div>
                            <SubstitutionActions 
                              substitution={sub}
                              onUpdate={fetchSubstitutions}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>

          {/* Recent Leaves */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Lejet e Mia të Fundit
              </CardTitle>
            </CardHeader>
            <CardContent>
              {leaves.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Nuk keni bërë ende kërkesa për leje</p>
                  <Button className="mt-4" onClick={() => navigate('/leave-request')}>
                    Krijo Kërkesë
                  </Button>
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {leaves.slice(0, 6).map(leave => (
                    <div key={leave.id} className="p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium">
                          {format(parseISO(leave.start_date), 'd MMM')} - {format(parseISO(leave.end_date), 'd MMM yyyy')}
                        </span>
                        {getStatusBadge(leave.status)}
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">{leave.reason}</p>
                      {leave.leave_type && (
                        <Badge variant="outline" className="mt-2 text-xs">{leave.leave_type}</Badge>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </main>

        <Footer />
      </div>
    </DashboardLayout>
  );
};

export default TeacherCalendar;
