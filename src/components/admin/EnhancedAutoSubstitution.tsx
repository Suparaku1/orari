import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { UserCheck, Star, Clock, AlertTriangle, CheckCircle, Sparkles } from 'lucide-react';
import { format } from 'date-fns';

interface SubstitutionNeed {
  id: string;
  date: string;
  period: number;
  className: string;
  originalTeacher: string;
  originalTeacherId: number;
  scheduleEntryId: string;
}

interface SubstituteCandidate {
  teacherId: number;
  fullName: string;
  department: string;
  score: number;
  reasons: string[];
  isFree: boolean;
  substitutionCount: number;
  weeklyPeriods: number;
}

const EnhancedAutoSubstitution = () => {
  const [substitutionNeeds, setSubstitutionNeeds] = useState<SubstitutionNeed[]>([]);
  const [candidates, setCandidates] = useState<Map<string, SubstituteCandidate[]>>(new Map());
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState<string | null>(null);

  useEffect(() => {
    fetchSubstitutionNeeds();
  }, []);

  const fetchSubstitutionNeeds = async () => {
    try {
      // Get pending substitutions
      const { data: subs, error: subsError } = await supabase
        .from('substitutions')
        .select(`
          id,
          substitution_date,
          original_teacher_id,
          schedule_entry_id
        `)
        .eq('status', 'pending')
        .is('substitute_teacher_id', null)
        .order('substitution_date');

      if (subsError) throw subsError;
      if (!subs || subs.length === 0) {
        setLoading(false);
        return;
      }

      // Get schedule entries for these substitutions
      const scheduleIds = subs.map(s => s.schedule_entry_id).filter(Boolean);
      const { data: scheduleEntries } = await supabase
        .from('schedule_entries')
        .select('id, period, day, class_id')
        .in('id', scheduleIds);

      // Get classes
      const classIds = scheduleEntries?.map(s => s.class_id).filter(Boolean) || [];
      const { data: classes } = await supabase
        .from('classes')
        .select('id, name')
        .in('id', classIds);

      // Get teacher profiles
      const teacherIds = subs.map(s => s.original_teacher_id).filter(Boolean);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('teacher_id, full_name');

      // Map substitution needs
      const needs: SubstitutionNeed[] = subs.map(sub => {
        const schedule = scheduleEntries?.find(s => s.id === sub.schedule_entry_id);
        const classInfo = classes?.find(c => c.id === schedule?.class_id);
        const teacher = profiles?.find(p => p.teacher_id === sub.original_teacher_id);

        return {
          id: sub.id,
          date: sub.substitution_date,
          period: schedule?.period || 0,
          className: classInfo?.name || 'N/A',
          originalTeacher: teacher?.full_name || 'N/A',
          originalTeacherId: sub.original_teacher_id || 0,
          scheduleEntryId: sub.schedule_entry_id || '',
        };
      });

      setSubstitutionNeeds(needs);

      // Find candidates for each need
      await findCandidatesForAll(needs, scheduleEntries || []);
    } catch (error) {
      console.error('Error fetching substitution needs:', error);
    } finally {
      setLoading(false);
    }
  };

  const findCandidatesForAll = async (needs: SubstitutionNeed[], scheduleEntries: any[]) => {
    const candidatesMap = new Map<string, SubstituteCandidate[]>();

    // Get all teachers
    const { data: allTeachers } = await supabase
      .from('profiles')
      .select('teacher_id, full_name, department');

    // Get all schedule entries
    const { data: allSchedule } = await supabase
      .from('schedule_entries')
      .select('*');

    // Get substitution counts
    const { data: allSubstitutions } = await supabase
      .from('substitutions')
      .select('substitute_teacher_id')
      .eq('status', 'confirmed');

    const substitutionCounts = new Map<number, number>();
    allSubstitutions?.forEach(sub => {
      const count = substitutionCounts.get(sub.substitute_teacher_id || 0) || 0;
      substitutionCounts.set(sub.substitute_teacher_id || 0, count + 1);
    });

    // Get teacher availability
    const { data: availability } = await supabase
      .from('teacher_availability')
      .select('*')
      .eq('is_available', true);

    for (const need of needs) {
      const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][new Date(need.date).getDay()];
      
      const candidatesList: SubstituteCandidate[] = [];

      for (const teacher of allTeachers || []) {
        // Skip original teacher
        if (teacher.teacher_id === need.originalTeacherId) continue;

        // Check if teacher is free at this time
        const hasClassAtTime = allSchedule?.some(
          s => (s.teacher_id === teacher.teacher_id || s.teacher_id_2 === teacher.teacher_id) &&
               s.day === dayOfWeek &&
               s.period === need.period
        );

        // Calculate weekly periods
        const weeklyPeriods = allSchedule?.filter(
          s => s.teacher_id === teacher.teacher_id || s.teacher_id_2 === teacher.teacher_id
        ).length || 0;

        // Calculate score
        let score = 0;
        const reasons: string[] = [];

        // Free at this time (+40 points)
        if (!hasClassAtTime) {
          score += 40;
          reasons.push('I lirë në këtë orë');
        } else {
          continue; // Skip busy teachers
        }

        // Has marked availability (+20 points)
        const hasAvailability = availability?.some(
          a => a.teacher_id === teacher.teacher_id && a.date === need.date
        );
        if (hasAvailability) {
          score += 20;
          reasons.push('Ka shënuar disponueshmëri');
        }

        // Lower substitution count is better (+15 points for 0-2 subs)
        const subCount = substitutionCounts.get(teacher.teacher_id) || 0;
        if (subCount <= 2) {
          score += 15;
          reasons.push('Pak zëvendësime');
        } else if (subCount <= 5) {
          score += 5;
        }

        // Lower weekly periods is better (+10 points for < 20)
        if (weeklyPeriods < 20) {
          score += 10;
          reasons.push('Ngarkesë e ulët');
        } else if (weeklyPeriods < 25) {
          score += 5;
        }

        // Same department bonus (+15 points)
        // Note: Would need original teacher's department for this

        candidatesList.push({
          teacherId: teacher.teacher_id,
          fullName: teacher.full_name,
          department: teacher.department || 'N/A',
          score,
          reasons,
          isFree: !hasClassAtTime,
          substitutionCount: subCount,
          weeklyPeriods,
        });
      }

      // Sort by score descending
      candidatesList.sort((a, b) => b.score - a.score);
      candidatesMap.set(need.id, candidatesList.slice(0, 5)); // Top 5 candidates
    }

    setCandidates(candidatesMap);
  };

  const assignSubstitute = async (substitutionId: string, teacherId: number) => {
    setAssigning(substitutionId);
    try {
      const { error } = await supabase
        .from('substitutions')
        .update({
          substitute_teacher_id: teacherId,
          status: 'confirmed',
          confirmed_at: new Date().toISOString(),
        })
        .eq('id', substitutionId);

      if (error) throw error;

      toast({
        title: 'Sukses',
        description: 'Zëvendësuesi u caktua me sukses.',
      });

      // Refresh data
      fetchSubstitutionNeeds();
    } catch (error) {
      console.error('Error assigning substitute:', error);
      toast({
        title: 'Gabim',
        description: 'Nuk u arrit të caktohet zëvendësuesi.',
        variant: 'destructive',
      });
    } finally {
      setAssigning(null);
    }
  };

  const autoAssignBest = async (substitutionId: string) => {
    const candidatesList = candidates.get(substitutionId);
    if (!candidatesList || candidatesList.length === 0) {
      toast({
        title: 'Nuk ka kandidatë',
        description: 'Nuk u gjetën kandidatë të përshtatshëm.',
        variant: 'destructive',
      });
      return;
    }

    await assignSubstitute(substitutionId, candidatesList[0].teacherId);
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-48">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </CardContent>
      </Card>
    );
  }

  if (substitutionNeeds.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-success" />
            Sugjerime Automatike Zëvendësimi
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <CheckCircle className="h-12 w-12 mx-auto text-success mb-4" />
          <p className="text-muted-foreground">Të gjitha zëvendësimet janë caktuar!</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-warning" />
          Sugjerime Automatike Zëvendësimi ({substitutionNeeds.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {substitutionNeeds.map((need) => (
          <div key={need.id} className="border rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{format(new Date(need.date), 'dd/MM/yyyy')}</Badge>
                  <Badge variant="secondary">Ora {need.period}</Badge>
                  <Badge>{need.className}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  Zëvendësim për: <span className="font-medium">{need.originalTeacher}</span>
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => autoAssignBest(need.id)}
                disabled={assigning === need.id}
                className="gap-2"
              >
                <Sparkles className="h-4 w-4" />
                Cakto Automatikisht
              </Button>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Kandidatët më të mirë:</p>
              <div className="grid gap-2">
                {(candidates.get(need.id) || []).map((candidate, index) => (
                  <div
                    key={candidate.teacherId}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className={index === 0 ? 'bg-success text-success-foreground' : ''}>
                            {candidate.fullName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        {index === 0 && (
                          <Star className="absolute -top-1 -right-1 h-4 w-4 text-warning fill-warning" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium">{candidate.fullName}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>{candidate.department}</span>
                          <span>•</span>
                          <span>{candidate.weeklyPeriods} orë/javë</span>
                          <span>•</span>
                          <span>{candidate.substitutionCount} zëv.</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="flex items-center gap-1">
                          <span className="text-lg font-bold text-primary">{candidate.score}</span>
                          <span className="text-xs text-muted-foreground">pikë</span>
                        </div>
                        <div className="flex flex-wrap gap-1 justify-end max-w-[200px]">
                          {candidate.reasons.slice(0, 2).map((reason, i) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              {reason}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant={index === 0 ? 'default' : 'outline'}
                        onClick={() => assignSubstitute(need.id, candidate.teacherId)}
                        disabled={assigning === need.id}
                      >
                        <UserCheck className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

export default EnhancedAutoSubstitution;
