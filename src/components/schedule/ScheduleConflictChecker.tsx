import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { AlertTriangle, CheckCircle, RefreshCw } from 'lucide-react';

interface Conflict {
  id: string;
  teacher_id: number;
  teacher_name: string;
  day: string;
  period: number;
  classes: string[];
}

interface TeacherOverload {
  teacher_id: number;
  teacher_name: string;
  total_hours: number;
  max_recommended: number;
}

const dayLabels: Record<string, string> = {
  monday: 'E Hënë',
  tuesday: 'E Martë',
  wednesday: 'E Mërkurë',
  thursday: 'E Enjte',
  friday: 'E Premte',
};

const ScheduleConflictChecker = () => {
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [overloads, setOverloads] = useState<TeacherOverload[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkConflicts();
  }, []);

  const checkConflicts = async () => {
    setLoading(true);
    
    // Get all schedule entries with class and teacher info
    const { data: entries, error } = await supabase
      .from('schedule_entries')
      .select(`
        id,
        day,
        period,
        teacher_id,
        teacher_id_2,
        classes!inner(name)
      `);

    if (error || !entries) {
      setLoading(false);
      return;
    }

    // Get teacher profiles
    const { data: profiles } = await supabase
      .from('profiles')
      .select('teacher_id, full_name');

    const teacherNames = new Map(profiles?.map(p => [p.teacher_id, p.full_name]) || []);

    // Find conflicts - same teacher in multiple classes at same time
    const teacherSlots = new Map<string, { class: string; entryId: string }[]>();
    
    entries.forEach(entry => {
      const teachers = [entry.teacher_id, entry.teacher_id_2].filter(Boolean);
      
      teachers.forEach(teacherId => {
        const key = `${teacherId}-${entry.day}-${entry.period}`;
        if (!teacherSlots.has(key)) {
          teacherSlots.set(key, []);
        }
        teacherSlots.get(key)!.push({
          class: (entry.classes as any).name,
          entryId: entry.id
        });
      });
    });

    const detectedConflicts: Conflict[] = [];
    
    teacherSlots.forEach((slots, key) => {
      if (slots.length > 1) {
        const [teacherId, day, period] = key.split('-');
        detectedConflicts.push({
          id: key,
          teacher_id: parseInt(teacherId),
          teacher_name: teacherNames.get(parseInt(teacherId)) || `Mësues ${teacherId}`,
          day,
          period: parseInt(period),
          classes: slots.map(s => s.class),
        });
      }
    });

    setConflicts(detectedConflicts);

    // Calculate teacher workloads
    const teacherHours = new Map<number, number>();
    
    entries.forEach(entry => {
      const teachers = [entry.teacher_id, entry.teacher_id_2].filter(Boolean);
      teachers.forEach(teacherId => {
        teacherHours.set(teacherId!, (teacherHours.get(teacherId!) || 0) + 1);
      });
    });

    const detectedOverloads: TeacherOverload[] = [];
    const MAX_RECOMMENDED_HOURS = 35;

    teacherHours.forEach((hours, teacherId) => {
      if (hours > MAX_RECOMMENDED_HOURS) {
        detectedOverloads.push({
          teacher_id: teacherId,
          teacher_name: teacherNames.get(teacherId) || `Mësues ${teacherId}`,
          total_hours: hours,
          max_recommended: MAX_RECOMMENDED_HOURS,
        });
      }
    });

    setOverloads(detectedOverloads);
    setLoading(false);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-warning" />
          Kontrolli i Konflikteve të Orarit
        </CardTitle>
        <Button variant="outline" size="sm" onClick={checkConflicts} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Kontrollo
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <p className="text-center py-4 text-muted-foreground">Duke kontrolluar...</p>
        ) : (
          <>
            {conflicts.length === 0 && overloads.length === 0 ? (
              <Alert className="border-success bg-success/10">
                <CheckCircle className="h-4 w-4 text-success" />
                <AlertTitle>Asnjë konflikt</AlertTitle>
                <AlertDescription>
                  Orari është i konfiguruar mirë pa konflikte.
                </AlertDescription>
              </Alert>
            ) : (
              <>
                {conflicts.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-medium text-destructive">
                      Konflikte të Orarit ({conflicts.length})
                    </h4>
                    {conflicts.map((conflict) => (
                      <Alert key={conflict.id} variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Mësues në 2 klasa njëkohësisht</AlertTitle>
                        <AlertDescription>
                          <strong>{conflict.teacher_name}</strong> ka orë në klasat{' '}
                          <span className="font-medium">{conflict.classes.join(' dhe ')}</span>{' '}
                          {dayLabels[conflict.day]} ora {conflict.period}
                        </AlertDescription>
                      </Alert>
                    ))}
                  </div>
                )}

                {overloads.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-medium text-warning">
                      Mësues të mbingarkuar ({overloads.length})
                    </h4>
                    {overloads.map((overload) => (
                      <Alert key={overload.teacher_id} className="border-warning bg-warning/10">
                        <AlertTriangle className="h-4 w-4 text-warning" />
                        <AlertTitle className="text-warning">Ngarkesë e lartë</AlertTitle>
                        <AlertDescription>
                          <strong>{overload.teacher_name}</strong> ka{' '}
                          <Badge variant="outline" className="mx-1">
                            {overload.total_hours} orë/javë
                          </Badge>
                          (rekomanduar: max {overload.max_recommended})
                        </AlertDescription>
                      </Alert>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default ScheduleConflictChecker;
