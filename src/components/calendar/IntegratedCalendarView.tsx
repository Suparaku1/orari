import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from 'date-fns';
import { sq } from 'date-fns/locale';
import { CalendarDays, ChevronLeft, ChevronRight, Download } from 'lucide-react';

interface CalendarEvent {
  id: string;
  date: Date;
  type: 'leave' | 'substitution' | 'schedule' | 'booking';
  title: string;
  details?: string;
  status?: string;
}

const IntegratedCalendarView = () => {
  const { profile } = useAuth();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'month' | 'week'>('month');

  useEffect(() => {
    if (profile?.teacher_id) {
      fetchEvents();
    }
  }, [profile, currentMonth]);

  const fetchEvents = async () => {
    if (!profile?.teacher_id) return;
    
    setLoading(true);
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const startStr = format(monthStart, 'yyyy-MM-dd');
    const endStr = format(monthEnd, 'yyyy-MM-dd');

    const allEvents: CalendarEvent[] = [];

    // Fetch leave requests
    const { data: leaves } = await supabase
      .from('leave_requests')
      .select('*')
      .eq('teacher_id', profile.teacher_id)
      .gte('start_date', startStr)
      .lte('end_date', endStr);

    if (leaves) {
      leaves.forEach(leave => {
        const start = new Date(leave.start_date);
        const end = new Date(leave.end_date);
        const days = eachDayOfInterval({ start, end });
        
        days.forEach(day => {
          allEvents.push({
            id: `leave-${leave.id}-${format(day, 'yyyy-MM-dd')}`,
            date: day,
            type: 'leave',
            title: 'Leje',
            details: leave.reason,
            status: leave.status ?? undefined,
          });
        });
      });
    }

    // Fetch substitutions
    const { data: subs } = await supabase
      .from('substitutions')
      .select(`
        *,
        schedule_entry:schedule_entry_id(period, classes:class_id(name))
      `)
      .eq('substitute_teacher_id', profile.teacher_id)
      .gte('substitution_date', startStr)
      .lte('substitution_date', endStr);

    if (subs) {
      subs.forEach(sub => {
        const entry = sub.schedule_entry as any;
        allEvents.push({
          id: `sub-${sub.id}`,
          date: new Date(sub.substitution_date),
          type: 'substitution',
          title: `Zëvendësim: ${entry?.classes?.name || 'Klasë'}`,
          details: `Ora ${entry?.period || '?'}`,
          status: sub.status ?? undefined,
        });
      });
    }

    // Fetch room bookings
    const { data: bookings } = await supabase
      .from('room_bookings')
      .select(`
        *,
        room:room_id(name)
      `)
      .eq('teacher_id', profile.teacher_id)
      .gte('booking_date', startStr)
      .lte('booking_date', endStr);

    if (bookings) {
      bookings.forEach(booking => {
        allEvents.push({
          id: `booking-${booking.id}`,
          date: new Date(booking.booking_date),
          type: 'booking',
          title: `Rezervim: ${(booking.room as any)?.name || 'Dhomë'}`,
          details: `Ora ${booking.start_period}-${booking.end_period}`,
          status: booking.status ?? undefined,
        });
      });
    }

    setEvents(allEvents);
    setLoading(false);
  };

  const getEventsForDate = (date: Date) => {
    return events.filter(e => isSameDay(e.date, date));
  };

  const getEventColor = (type: string, status?: string) => {
    if (status === 'rejected') return 'bg-muted text-muted-foreground line-through';
    if (status === 'pending') return 'bg-warning/20 text-warning border-warning';
    
    switch (type) {
      case 'leave': return 'bg-destructive/20 text-destructive border-destructive';
      case 'substitution': return 'bg-primary/20 text-primary border-primary';
      case 'booking': return 'bg-success/20 text-success border-success';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    const newMonth = new Date(currentMonth);
    if (direction === 'prev') {
      newMonth.setMonth(newMonth.getMonth() - 1);
    } else {
      newMonth.setMonth(newMonth.getMonth() + 1);
    }
    setCurrentMonth(newMonth);
  };

  const exportCalendar = () => {
    const icsContent = generateICS();
    const blob = new Blob([icsContent], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kalendar_${format(currentMonth, 'yyyy-MM')}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const generateICS = () => {
    let ics = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//School Schedule//AL
CALSCALE:GREGORIAN
METHOD:PUBLISH
`;
    
    events.forEach(event => {
      const dateStr = format(event.date, 'yyyyMMdd');
      ics += `BEGIN:VEVENT
DTSTART;VALUE=DATE:${dateStr}
DTEND;VALUE=DATE:${dateStr}
SUMMARY:${event.title}
DESCRIPTION:${event.details || ''}
UID:${event.id}@school
END:VEVENT
`;
    });
    
    ics += 'END:VCALENDAR';
    return ics;
  };

  const selectedDateEvents = selectedDate ? getEventsForDate(selectedDate) : [];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <CalendarDays className="w-5 h-5" />
          Kalendari i Integruar
        </CardTitle>
        <div className="flex items-center gap-2">
          <Select value={view} onValueChange={(v) => setView(v as any)}>
            <SelectTrigger className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="month">Mujor</SelectItem>
              <SelectItem value="week">Javor</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={exportCalendar}>
            <Download className="w-4 h-4 mr-2" />
            Eksporto
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigateMonth('prev')}>
            <ChevronLeft className="w-5 h-5" />
          </Button>
          <h3 className="text-lg font-semibold">
            {format(currentMonth, 'MMMM yyyy', { locale: sq })}
          </h3>
          <Button variant="ghost" size="icon" onClick={() => navigateMonth('next')}>
            <ChevronRight className="w-5 h-5" />
          </Button>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
              month={currentMonth}
              onMonthChange={setCurrentMonth}
              modifiers={{
                hasEvents: (date) => getEventsForDate(date).length > 0,
              }}
              modifiersStyles={{
                hasEvents: { fontWeight: 'bold', textDecoration: 'underline' },
              }}
              className="rounded-md border pointer-events-auto"
            />
            
            <div className="flex flex-wrap gap-2 mt-4">
              <Badge variant="outline" className="bg-destructive/20 text-destructive">
                Leje
              </Badge>
              <Badge variant="outline" className="bg-primary/20 text-primary">
                Zëvendësim
              </Badge>
              <Badge variant="outline" className="bg-success/20 text-success">
                Rezervim
              </Badge>
              <Badge variant="outline" className="bg-warning/20 text-warning">
                Në Pritje
              </Badge>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-medium">
              {selectedDate ? format(selectedDate, 'EEEE, d MMMM yyyy', { locale: sq }) : 'Zgjidhni një datë'}
            </h4>
            
            {loading ? (
              <p className="text-muted-foreground">Duke ngarkuar...</p>
            ) : selectedDateEvents.length === 0 ? (
              <p className="text-muted-foreground">Asnjë ngjarje për këtë ditë</p>
            ) : (
              <div className="space-y-2">
                {selectedDateEvents.map(event => (
                  <div
                    key={event.id}
                    className={`p-3 rounded-lg border ${getEventColor(event.type, event.status)}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{event.title}</span>
                      {event.status && (
                        <Badge variant="outline" className="text-xs">
                          {event.status === 'pending' ? 'Pritje' : 
                           event.status === 'approved' ? 'Aprovuar' :
                           event.status === 'rejected' ? 'Refuzuar' : event.status}
                        </Badge>
                      )}
                    </div>
                    {event.details && (
                      <p className="text-sm mt-1 opacity-80">{event.details}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default IntegratedCalendarView;
