import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { UserCheck, Clock, Calendar, CheckCircle, User, Loader2, Mail, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { sq } from 'date-fns/locale';
import { notifySubstituteTeacher } from '@/lib/notifications';

interface LeaveRequest {
  id: string;
  teacher_id: number;
  teacher_name: string;
  start_date: string;
  end_date: string;
  start_period: number | null;
  end_period: number | null;
  reason: string;
}

interface ScheduleSlot {
  schedule_entry_id: string;
  class_id: string;
  class_name: string;
  day: string;
  period: number;
  date: string;
}

interface SubstituteSuggestion {
  teacher_id: number;
  teacher_name: string;
  reason: string;
  priority: number;
  original_period: number;
}

interface PendingSubstitution {
  leave: LeaveRequest;
  slots: ScheduleSlot[];
  suggestions: Map<string, SubstituteSuggestion[]>;
}

const dayLabels: Record<string, string> = {
  monday: 'E Hënë',
  tuesday: 'E Martë',
  wednesday: 'E Mërkurë',
  thursday: 'E Enjte',
  friday: 'E Premte',
};

export const AutoSubstitutionSuggestions = () => {
  const [pendingSubstitutions, setPendingSubstitutions] = useState<PendingSubstitution[]>([]);
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState<string | null>(null);

  useEffect(() => {
    fetchPendingSubstitutions();
  }, []);

  const fetchPendingSubstitutions = async () => {
    setLoading(true);

    // Get approved leaves that need substitutions
    const today = new Date().toISOString().split('T')[0];
    const { data: leaves } = await supabase
      .from('leave_requests')
      .select('*')
      .eq('status', 'approved')
      .gte('end_date', today);

    if (!leaves || leaves.length === 0) {
      setPendingSubstitutions([]);
      setLoading(false);
      return;
    }

    // Get all schedule entries
    const { data: allEntries } = await supabase
      .from('schedule_entries')
      .select('*, classes!inner(id, name)');

    // Get existing substitutions
    const { data: existingSubstitutions } = await supabase
      .from('substitutions')
      .select('schedule_entry_id, substitution_date')
      .in('status', ['pending', 'confirmed']);

    const substitutionSet = new Set(
      existingSubstitutions?.map(s => `${s.schedule_entry_id}-${s.substitution_date}`) || []
    );

    // Get all teacher profiles
    const { data: profiles } = await supabase
      .from('profiles')
      .select('teacher_id, full_name');

    const profileMap = new Map(profiles?.map(p => [p.teacher_id, p.full_name]) || []);

    // Get teacher availability
    const { data: availability } = await supabase
      .from('teacher_availability')
      .select('*')
      .eq('is_available', false);

    const unavailableSet = new Set(
      availability?.map(a => `${a.teacher_id}-${a.date}`) || []
    );

    const result: PendingSubstitution[] = [];

    for (const leave of leaves) {
      const teacherId = leave.teacher_id;
      const teacherProfile = profiles?.find(p => p.teacher_id === teacherId);
      const teacherName = teacherProfile?.full_name || `#${teacherId}`;

      // Find schedule entries for this teacher
      const teacherEntries = allEntries?.filter(
        e => e.teacher_id === teacherId || e.teacher_id_2 === teacherId
      ) || [];

      // Generate dates between start and end
      const startDate = new Date(leave.start_date);
      const endDate = new Date(leave.end_date);
      const dates: Date[] = [];
      
      for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        dates.push(new Date(d));
      }

      const slots: ScheduleSlot[] = [];
      const suggestions = new Map<string, SubstituteSuggestion[]>();

      for (const date of dates) {
        const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][date.getDay()];
        if (dayOfWeek === 'sunday' || dayOfWeek === 'saturday') continue;

        const dateStr = format(date, 'yyyy-MM-dd');
        
        for (const entry of teacherEntries) {
          if (entry.day !== dayOfWeek) continue;

          // Check if substitution already exists
          if (substitutionSet.has(`${entry.id}-${dateStr}`)) continue;

          // Check period constraints - if specific period, only include that period
          if (leave.start_period !== null && leave.end_period !== null) {
            if (entry.period !== leave.start_period) continue;
          }

          const slotKey = `${entry.id}-${dateStr}`;
          slots.push({
            schedule_entry_id: entry.id,
            class_id: entry.class_id,
            class_name: entry.classes.name,
            day: entry.day,
            period: entry.period,
            date: dateStr,
          });

          // Find eligible substitutes with new logic
          const eligibleTeachers = findEligibleSubstitutes(
            entry,
            dateStr,
            teacherId,
            allEntries || [],
            profileMap,
            unavailableSet
          );

          suggestions.set(slotKey, eligibleTeachers);
        }
      }

      if (slots.length > 0) {
        result.push({
          leave: {
            id: leave.id,
            teacher_id: teacherId,
            teacher_name: teacherName,
            start_date: leave.start_date,
            end_date: leave.end_date,
            start_period: leave.start_period,
            end_period: leave.end_period,
            reason: leave.reason,
          },
          slots,
          suggestions,
        });
      }
    }

    setPendingSubstitutions(result);
    setLoading(false);
  };

  /**
   * Finds eligible substitute teachers based on strict constraints:
   * 1. Must teach in the SAME CLASS on the SAME DAY
   * 2. Must NOT be busy at the needed period (no conflict)
   * 3. Must NOT have already taught their lesson in that class (no teachers from earlier periods)
   * 4. Start from the LAST period teacher, then second-to-last, etc.
   */
  const findEligibleSubstitutes = (
    entry: any,
    date: string,
    absentTeacherId: number,
    allEntries: any[],
    profileMap: Map<number, string>,
    unavailableSet: Set<string>
  ): SubstituteSuggestion[] => {
    const dayOfWeek = entry.day;
    const neededPeriod = entry.period;
    const classId = entry.class_id;

    // Step 1: Find all teachers who teach in THIS CLASS on THIS DAY
    const classTeachersOnSameDay = allEntries
      .filter(e => e.class_id === classId && e.day === dayOfWeek)
      .filter(e => e.teacher_id !== absentTeacherId && e.teacher_id_2 !== absentTeacherId);

    // Build a map of teacher_id -> their period in this class on this day
    const teacherPeriodMap = new Map<number, number>();
    classTeachersOnSameDay.forEach(e => {
      if (e.teacher_id && e.teacher_id !== absentTeacherId) {
        teacherPeriodMap.set(e.teacher_id, e.period);
      }
      if (e.teacher_id_2 && e.teacher_id_2 !== absentTeacherId) {
        teacherPeriodMap.set(e.teacher_id_2, e.period);
      }
    });

    // Step 2: Find teachers who are busy at the needed period (conflict check)
    const busyTeachersAtNeededPeriod = new Set<number>();
    allEntries
      .filter(e => e.day === dayOfWeek && e.period === neededPeriod)
      .forEach(e => {
        if (e.teacher_id) busyTeachersAtNeededPeriod.add(e.teacher_id);
        if (e.teacher_id_2) busyTeachersAtNeededPeriod.add(e.teacher_id_2);
      });

    // Step 3: Filter eligible teachers
    // - Must be from classTeachersOnSameDay
    // - Must NOT be busy at needed period
    // - Must NOT have already taught their lesson (period < neededPeriod)
    const eligibleTeachers: { teacherId: number; originalPeriod: number }[] = [];

    teacherPeriodMap.forEach((teacherOriginalPeriod, teacherId) => {
      // Skip if teacher is busy at the needed period
      if (busyTeachersAtNeededPeriod.has(teacherId)) return;

      // Skip if teacher marked unavailable
      if (unavailableSet.has(`${teacherId}-${date}`)) return;

      // Skip if teacher has ALREADY taught their lesson (earlier period)
      // Only consider teachers whose lesson is AFTER the needed period
      if (teacherOriginalPeriod < neededPeriod) return;

      eligibleTeachers.push({
        teacherId,
        originalPeriod: teacherOriginalPeriod,
      });
    });

    // Step 4: Sort by original period DESCENDING (last period first)
    eligibleTeachers.sort((a, b) => b.originalPeriod - a.originalPeriod);

    // Convert to SubstituteSuggestion format
    const suggestions: SubstituteSuggestion[] = eligibleTeachers.map((t, index) => ({
      teacher_id: t.teacherId,
      teacher_name: profileMap.get(t.teacherId) || `#${t.teacherId}`,
      reason: `Jep orën ${t.originalPeriod} në këtë klasë`,
      priority: index + 1, // Lower = better (first is best)
      original_period: t.originalPeriod,
    }));

    return suggestions.slice(0, 5); // Limit to top 5
  };

  const assignSubstitute = async (
    scheduleEntryId: string,
    date: string,
    originalTeacherId: number,
    substituteTeacherId: number,
    className: string,
    period: number
  ) => {
    setAssigning(`${scheduleEntryId}-${date}`);

    const { error } = await supabase.from('substitutions').insert({
      schedule_entry_id: scheduleEntryId,
      substitution_date: date,
      original_teacher_id: originalTeacherId,
      substitute_teacher_id: substituteTeacherId,
      status: 'confirmed',
      confirmed_at: new Date().toISOString(),
    });

    setAssigning(null);

    if (error) {
      toast.error('Gabim në caktimin e zëvendësuesit');
      return;
    }

    // Send email notification to substitute teacher
    try {
      await notifySubstituteTeacher(substituteTeacherId, date, className, period);
      toast.success('Zëvendësuesi u caktua dhe u njoftua me email');
    } catch (err) {
      console.error('Error sending notification:', err);
      toast.success('Zëvendësuesi u caktua (njoftimi dështoi)');
    }

    fetchPendingSubstitutions();
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Loader2 className="w-8 h-8 mx-auto animate-spin text-muted-foreground" />
          <p className="mt-2 text-muted-foreground">Duke ngarkuar zëvendësimet...</p>
        </CardContent>
      </Card>
    );
  }

  if (pendingSubstitutions.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <CheckCircle className="w-12 h-12 mx-auto text-success mb-4" />
          <h3 className="text-lg font-semibold">Të gjitha zëvendësimet janë caktuar</h3>
          <p className="text-muted-foreground">Nuk ka orë që kërkojnë zëvendësim</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <UserCheck className="w-5 h-5 text-primary" />
        <h2 className="text-xl font-semibold">Sugjerime Automatike për Zëvendësim</h2>
        <Badge variant="secondary">{pendingSubstitutions.reduce((acc, p) => acc + p.slots.length, 0)} orë</Badge>
      </div>

      {pendingSubstitutions.map((pending) => (
        <Card key={pending.leave.id}>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between text-lg">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5" />
                {pending.leave.teacher_name}
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline">
                  {format(new Date(pending.leave.start_date), 'd MMM', { locale: sq })}
                  {pending.leave.start_date !== pending.leave.end_date && ` - ${format(new Date(pending.leave.end_date), 'd MMM', { locale: sq })}`}
                </Badge>
                {pending.leave.start_period && (
                  <Badge variant="secondary">Ora {pending.leave.start_period}</Badge>
                )}
              </div>
            </CardTitle>
            <p className="text-sm text-muted-foreground">{pending.leave.reason}</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {pending.slots.map((slot) => {
                const slotKey = `${slot.schedule_entry_id}-${slot.date}`;
                const slotSuggestions = pending.suggestions.get(slotKey) || [];
                const isAssigning = assigning === slotKey;

                return (
                  <div key={slotKey} className="border rounded-lg p-4">
                    <div className="flex items-center gap-4 mb-3">
                      <Calendar className="w-4 h-4 text-muted-foreground" />
                      <span className="font-medium">
                        {format(new Date(slot.date), 'EEEE, d MMMM', { locale: sq })}
                      </span>
                      <Badge variant="outline">{slot.class_name}</Badge>
                      <Badge variant="secondary">Ora {slot.period}</Badge>
                    </div>

                    {slotSuggestions.length === 0 ? (
                      <div className="flex items-center gap-2 text-amber-600 bg-amber-50 dark:bg-amber-950/20 p-3 rounded-lg">
                        <AlertTriangle className="w-4 h-4" />
                        <p className="text-sm">
                          Nuk ka mësues të përshtatshëm. Vetëm mësues që japin mësim në këtë klasë, në këtë ditë, 
                          dhe që nuk e kanë dhënë ende orën e tyre, mund të sugjerohën.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-sm font-medium">
                          Mësues të sugjeruar (duke filluar nga ora e fundit):
                        </p>
                        <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
                          {slotSuggestions.map((suggestion, idx) => (
                            <div 
                              key={suggestion.teacher_id}
                              className={`flex items-center justify-between p-2 rounded-lg border ${
                                idx === 0 
                                  ? 'bg-success/10 border-success/20' 
                                  : 'bg-muted/50'
                              }`}
                            >
                              <div>
                                <p className="font-medium text-sm">{suggestion.teacher_name}</p>
                                <p className="text-xs text-muted-foreground">{suggestion.reason}</p>
                              </div>
                              <Button
                                size="sm"
                                variant={idx === 0 ? "default" : "outline"}
                                onClick={() => assignSubstitute(
                                  slot.schedule_entry_id,
                                  slot.date,
                                  pending.leave.teacher_id,
                                  suggestion.teacher_id,
                                  slot.class_name,
                                  slot.period
                                )}
                                disabled={isAssigning}
                              >
                                {isAssigning ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <>
                                    <Mail className="w-3 h-3 mr-1" />
                                    Cakto
                                  </>
                                )}
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
