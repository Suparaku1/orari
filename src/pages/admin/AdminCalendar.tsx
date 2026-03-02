import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  ArrowLeft, 
  CalendarDays, 
  Clock, 
  Users,
  CheckCircle,
  XCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  UserX,
  Filter
} from 'lucide-react';
import { toast } from 'sonner';
import Footer from '@/components/Footer';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { format, parseISO, isWithinInterval, startOfMonth, endOfMonth, eachDayOfInterval, getDay, addMonths, subMonths } from 'date-fns';
import { sq } from 'date-fns/locale';

interface Teacher {
  teacher_id: number;
  full_name: string;
  department: string | null;
}

interface LeaveRequest {
  id: string;
  start_date: string;
  end_date: string;
  status: string;
  reason: string;
  teacher_id: number;
  leave_type: string | null;
}

interface AvailabilityEntry {
  id: string;
  date: string;
  is_available: boolean;
  notes: string | null;
  teacher_id: number;
}

interface Substitution {
  id: string;
  substitution_date: string;
  status: string;
  notes: string | null;
  original_teacher_id: number | null;
  substitute_teacher_id: number | null;
  schedule_entry: {
    period: number;
    day: string;
    classes: { name: string } | null;
  } | null;
}

interface ScheduleEntry {
  id: string;
  day: string;
  period: number;
  teacher_id: number;
}

const DAYS_MAP: Record<string, number> = {
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
};

const AdminCalendar = () => {
  const navigate = useNavigate();
  const { userRole } = useAuth();
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [selectedTeacher, setSelectedTeacher] = useState<string>('all');
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [availability, setAvailability] = useState<AvailabilityEntry[]>([]);
  const [substitutions, setSubstitutions] = useState<Substitution[]>([]);
  const [scheduleEntries, setScheduleEntries] = useState<ScheduleEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');

  useEffect(() => {
    if (userRole !== 'admin') {
      navigate('/dashboard');
      return;
    }
    fetchAllData();
  }, [userRole]);

  const fetchAllData = async () => {
    setLoading(true);
    await Promise.all([
      fetchTeachers(),
      fetchLeaves(),
      fetchAvailability(),
      fetchSubstitutions(),
      fetchScheduleEntries(),
    ]);
    setLoading(false);
  };

  const fetchTeachers = async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('teacher_id, full_name, department')
      .order('full_name');
    if (!error && data) setTeachers(data);
  };

  const fetchLeaves = async () => {
    const { data, error } = await supabase
      .from('leave_requests')
      .select('*')
      .order('start_date', { ascending: false });
    if (!error && data) setLeaves(data);
  };

  const fetchAvailability = async () => {
    const { data, error } = await supabase
      .from('teacher_availability')
      .select('*');
    if (!error && data) setAvailability(data);
  };

  const fetchSubstitutions = async () => {
    const { data, error } = await supabase
      .from('substitutions')
      .select(`
        id,
        substitution_date,
        status,
        notes,
        original_teacher_id,
        substitute_teacher_id,
        schedule_entry:schedule_entry_id (
          period,
          day,
          classes:class_id (name)
        )
      `)
      .order('substitution_date', { ascending: false });
    if (!error && data) setSubstitutions(data as any);
  };

  const fetchScheduleEntries = async () => {
    const { data, error } = await supabase
      .from('schedule_entries')
      .select('id, day, period, teacher_id');
    if (!error && data) setScheduleEntries(data);
  };

  const departments = useMemo(() => {
    const depts = new Set(teachers.map(t => t.department).filter(Boolean));
    return Array.from(depts) as string[];
  }, [teachers]);

  const filteredTeachers = useMemo(() => {
    let result = teachers;
    if (departmentFilter !== 'all') {
      result = result.filter(t => t.department === departmentFilter);
    }
    return result;
  }, [teachers, departmentFilter]);

  const getTeacherName = (teacherId: number | null) => {
    if (!teacherId) return 'N/A';
    return teachers.find(t => t.teacher_id === teacherId)?.full_name || 'N/A';
  };

  // Get status summary for selected date
  const getDateSummary = () => {
    if (!selectedDate) return { onLeave: [], unavailable: [], available: [], hasSubstitution: [] };

    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const dayOfWeek = getDay(selectedDate);

    const onLeave = leaves.filter(l => {
      if (selectedTeacher !== 'all' && l.teacher_id !== parseInt(selectedTeacher)) return false;
      const start = parseISO(l.start_date);
      const end = parseISO(l.end_date);
      return l.status === 'approved' && isWithinInterval(selectedDate, { start, end });
    }).map(l => l.teacher_id);

    const unavailable = availability.filter(a => {
      if (selectedTeacher !== 'all' && a.teacher_id !== parseInt(selectedTeacher)) return false;
      return a.date === dateStr && !a.is_available;
    }).map(a => a.teacher_id);

    const available = availability.filter(a => {
      if (selectedTeacher !== 'all' && a.teacher_id !== parseInt(selectedTeacher)) return false;
      return a.date === dateStr && a.is_available;
    }).map(a => a.teacher_id);

    const hasSubstitution = substitutions.filter(s => {
      return s.substitution_date === dateStr;
    });

    return { onLeave, unavailable, available, hasSubstitution };
  };

  // Calendar modifiers based on all teachers or selected teacher
  const calendarModifiers = useMemo(() => {
    const leaveDates: Date[] = [];
    const substitutionDates: Date[] = [];
    const unavailableDates: Date[] = [];

    const teacherIds = selectedTeacher === 'all' 
      ? filteredTeachers.map(t => t.teacher_id) 
      : [parseInt(selectedTeacher)];

    leaves.filter(l => teacherIds.includes(l.teacher_id) && l.status === 'approved').forEach(l => {
      const start = parseISO(l.start_date);
      const end = parseISO(l.end_date);
      eachDayOfInterval({ start, end }).forEach(d => leaveDates.push(d));
    });

    substitutions.filter(s => 
      s.status === 'pending' || s.status === 'confirmed'
    ).forEach(s => {
      substitutionDates.push(parseISO(s.substitution_date));
    });

    availability.filter(a => !a.is_available && teacherIds.includes(a.teacher_id)).forEach(a => {
      unavailableDates.push(parseISO(a.date));
    });

    return { leave: leaveDates, substitution: substitutionDates, unavailable: unavailableDates };
  }, [leaves, substitutions, availability, selectedTeacher, filteredTeachers]);

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentMonth(prev => direction === 'prev' ? subMonths(prev, 1) : addMonths(prev, 1));
  };

  const { onLeave, unavailable, available, hasSubstitution } = getDateSummary();

  const getTeacherStatusForDate = (teacherId: number) => {
    if (!selectedDate) return 'normal';
    const dateStr = format(selectedDate, 'yyyy-MM-dd');

    // Check leave
    const hasLeave = leaves.some(l => {
      if (l.teacher_id !== teacherId || l.status !== 'approved') return false;
      const start = parseISO(l.start_date);
      const end = parseISO(l.end_date);
      return isWithinInterval(selectedDate, { start, end });
    });
    if (hasLeave) return 'leave';

    // Check availability
    const avail = availability.find(a => a.teacher_id === teacherId && a.date === dateStr);
    if (avail) return avail.is_available ? 'available' : 'unavailable';

    // Check if has classes on this day
    const dayOfWeek = getDay(selectedDate);
    const dayName = Object.entries(DAYS_MAP).find(([_, num]) => num === dayOfWeek)?.[0];
    if (dayName) {
      const hasSchedule = scheduleEntries.some(s => s.teacher_id === teacherId && s.day === dayName);
      if (hasSchedule) return 'working';
    }

    return 'normal';
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
      leave: { variant: "destructive", label: "Në Leje" },
      unavailable: { variant: "secondary", label: "Jo i Disponueshëm" },
      available: { variant: "default", label: "I Disponueshëm" },
      working: { variant: "outline", label: "Ka Orë" },
      normal: { variant: "outline", label: "Normal" },
    };
    const c = config[status] || { variant: "outline", label: status };
    return <Badge variant={c.variant}>{c.label}</Badge>;
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="min-h-screen flex flex-col">
        <header className="border-b bg-card">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate('/admin')}>
                  <ArrowLeft className="w-5 h-5" />
                </Button>
                <div>
                  <h1 className="text-2xl font-bold text-foreground">Kalendari i Mësuesve</h1>
                  <p className="text-sm text-muted-foreground">Shikoni lejet, disponueshmërinë dhe zëvendësimet për të gjithë mësuesit</p>
                </div>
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
                  <Users className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{filteredTeachers.length}</p>
                  <p className="text-xs text-muted-foreground">Mësues Gjithsej</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-destructive/10 to-destructive/5">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 rounded-full bg-destructive/20">
                  <UserX className="w-5 h-5 text-destructive" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{onLeave.length}</p>
                  <p className="text-xs text-muted-foreground">Në Leje Sot</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-success/10 to-success/5">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 rounded-full bg-success/20">
                  <UserCheck className="w-5 h-5 text-success" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{available.length}</p>
                  <p className="text-xs text-muted-foreground">Të Disponueshëm</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-warning/10 to-warning/5">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 rounded-full bg-warning/20">
                  <AlertCircle className="w-5 h-5 text-warning" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{hasSubstitution.filter(s => s.status === 'pending').length}</p>
                  <p className="text-xs text-muted-foreground">Zëvendësime në Pritje</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <Card className="mb-6">
            <CardContent className="p-4">
              <div className="flex flex-wrap gap-4 items-center">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Filtro:</span>
                </div>
                <Select value={selectedTeacher} onValueChange={setSelectedTeacher}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Zgjidhni Mësuesin" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Të Gjithë Mësuesit</SelectItem>
                    {filteredTeachers.map(t => (
                      <SelectItem key={t.teacher_id} value={t.teacher_id.toString()}>
                        {t.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Departamenti" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Të Gjitha</SelectItem>
                    {departments.map(d => (
                      <SelectItem key={d} value={d}>{d}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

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
                    substitution: calendarModifiers.substitution,
                    unavailable: calendarModifiers.unavailable,
                  }}
                  modifiersClassNames={{
                    leave: 'bg-destructive/30 font-bold',
                    substitution: 'ring-2 ring-warning',
                    unavailable: 'bg-muted line-through',
                  }}
                />
                
                {/* Legend */}
                <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-destructive/30 rounded" />
                    <span>Leje</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-warning rounded" />
                    <span>Zëvendësim</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-muted rounded line-through" />
                    <span>Jo i disponueshëm</span>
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
                <Tabs defaultValue="teachers">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="teachers">Mësuesit</TabsTrigger>
                    <TabsTrigger value="leaves">Lejet</TabsTrigger>
                    <TabsTrigger value="substitutions">Zëvendësimet</TabsTrigger>
                  </TabsList>

                  <TabsContent value="teachers" className="space-y-4 mt-4">
                    <div className="max-h-[400px] overflow-y-auto space-y-2">
                      {filteredTeachers.map(teacher => {
                        const status = getTeacherStatusForDate(teacher.teacher_id);
                        return (
                          <div 
                            key={teacher.teacher_id} 
                            className={`p-3 border rounded-lg flex items-center justify-between hover:bg-muted/50 transition-colors ${
                              status === 'leave' ? 'bg-destructive/10 border-destructive/20' :
                              status === 'unavailable' ? 'bg-muted/50' :
                              status === 'available' ? 'bg-success/10 border-success/20' : ''
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-2 h-2 rounded-full ${
                                status === 'leave' ? 'bg-destructive' :
                                status === 'unavailable' ? 'bg-muted-foreground' :
                                status === 'available' ? 'bg-success' :
                                status === 'working' ? 'bg-primary' : 'bg-muted-foreground'
                              }`} />
                              <div>
                                <p className="font-medium">{teacher.full_name}</p>
                                {teacher.department && (
                                  <p className="text-xs text-muted-foreground">{teacher.department}</p>
                                )}
                              </div>
                            </div>
                            {getStatusBadge(status)}
                          </div>
                        );
                      })}
                    </div>
                  </TabsContent>

                  <TabsContent value="leaves" className="space-y-4 mt-4">
                    {leaves.filter(l => {
                      if (!selectedDate) return false;
                      const start = parseISO(l.start_date);
                      const end = parseISO(l.end_date);
                      return isWithinInterval(selectedDate, { start, end });
                    }).length === 0 ? (
                      <p className="text-center text-muted-foreground py-8">Nuk ka leje për këtë datë</p>
                    ) : (
                      <div className="space-y-2 max-h-[400px] overflow-y-auto">
                        {leaves.filter(l => {
                          if (!selectedDate) return false;
                          const start = parseISO(l.start_date);
                          const end = parseISO(l.end_date);
                          return isWithinInterval(selectedDate, { start, end });
                        }).map(leave => (
                          <div key={leave.id} className="p-4 border rounded-lg bg-muted/30">
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-medium">{getTeacherName(leave.teacher_id)}</span>
                              <Badge variant={leave.status === 'approved' ? 'default' : leave.status === 'pending' ? 'secondary' : 'destructive'}>
                                {leave.status === 'approved' ? 'Aprovuar' : leave.status === 'pending' ? 'Në Pritje' : 'Refuzuar'}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">{leave.reason}</p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {format(parseISO(leave.start_date), 'd MMM')} - {format(parseISO(leave.end_date), 'd MMM yyyy')}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="substitutions" className="space-y-4 mt-4">
                    {hasSubstitution.length === 0 ? (
                      <p className="text-center text-muted-foreground py-8">Nuk ka zëvendësime për këtë datë</p>
                    ) : (
                      <div className="space-y-2 max-h-[400px] overflow-y-auto">
                        {hasSubstitution.map(sub => (
                          <div key={sub.id} className="p-4 border rounded-lg bg-warning/10 border-warning/20">
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-medium">
                                {sub.schedule_entry?.classes?.name || 'Klasë'} - Ora {sub.schedule_entry?.period || '?'}
                              </span>
                              <Badge variant={sub.status === 'confirmed' ? 'default' : sub.status === 'pending' ? 'secondary' : 'destructive'}>
                                {sub.status === 'confirmed' ? 'Konfirmuar' : sub.status === 'pending' ? 'Në Pritje' : 'Anuluar'}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Mungon: {getTeacherName(sub.original_teacher_id)}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Zëvendësues: {getTeacherName(sub.substitute_teacher_id)}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </main>

        <Footer />
      </div>
    </DashboardLayout>
  );
};

export default AdminCalendar;
