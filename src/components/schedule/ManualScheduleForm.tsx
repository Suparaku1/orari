import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Plus, Trash2, Save, AlertTriangle, CheckCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';
type LessonType = 'theory' | 'practice' | 'practice_split';

interface Class {
  id: string;
  name: string;
}

interface Profile {
  teacher_id: number;
  full_name: string;
}

interface ManualScheduleFormProps {
  classes: Class[];
  profiles: Map<number, Profile>;
  onScheduleUpdated: () => void;
}

const days: DayOfWeek[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
const periods = [1, 2, 3, 4, 5, 6, 7, 8];

const dayLabels: Record<DayOfWeek, string> = {
  monday: 'E Hënë',
  tuesday: 'E Martë',
  wednesday: 'E Mërkurë',
  thursday: 'E Enjte',
  friday: 'E Premte',
};

export const ManualScheduleForm = ({ classes, profiles, onScheduleUpdated }: ManualScheduleFormProps) => {
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('monday');
  const [selectedPeriod, setSelectedPeriod] = useState<number>(1);
  const [lessonType, setLessonType] = useState<LessonType>('theory');
  const [teacherId, setTeacherId] = useState('');
  const [teacherId2, setTeacherId2] = useState('');
  const [loading, setLoading] = useState(false);
  const [conflicts, setConflicts] = useState<string[]>([]);
  const [existingEntry, setExistingEntry] = useState<any>(null);
  const [recentEntries, setRecentEntries] = useState<any[]>([]);

  useEffect(() => {
    if (selectedClass && selectedDay && selectedPeriod) {
      checkExistingEntry();
    }
  }, [selectedClass, selectedDay, selectedPeriod]);

  useEffect(() => {
    if (selectedClass) {
      fetchRecentEntries();
    }
  }, [selectedClass]);

  const checkExistingEntry = async () => {
    const { data } = await supabase
      .from('schedule_entries')
      .select('*')
      .eq('class_id', selectedClass)
      .eq('day', selectedDay)
      .eq('period', selectedPeriod)
      .single();

    if (data) {
      setExistingEntry(data);
      setLessonType(data.lesson_type);
      setTeacherId(data.teacher_id?.toString() || '');
      setTeacherId2(data.teacher_id_2?.toString() || '');
    } else {
      setExistingEntry(null);
      setTeacherId('');
      setTeacherId2('');
    }
  };

  const fetchRecentEntries = async () => {
    const { data } = await supabase
      .from('schedule_entries')
      .select('*')
      .eq('class_id', selectedClass)
      .order('day')
      .order('period');

    setRecentEntries(data || []);
  };

  const checkConflicts = async (): Promise<string[]> => {
    const conflictMessages: string[] = [];
    const teacher1 = teacherId ? parseInt(teacherId) : null;
    const teacher2 = lessonType === 'practice_split' && teacherId2 ? parseInt(teacherId2) : null;

    if (teacher1) {
      const { data } = await supabase
        .from('schedule_entries')
        .select('*, classes!inner(name)')
        .eq('day', selectedDay)
        .eq('period', selectedPeriod)
        .neq('class_id', selectedClass)
        .or(`teacher_id.eq.${teacher1},teacher_id_2.eq.${teacher1}`);

      if (data && data.length > 0) {
        const teacherName = profiles.get(teacher1)?.full_name || `#${teacher1}`;
        const classNames = data.map((e: any) => e.classes.name).join(', ');
        conflictMessages.push(`${teacherName} ka orë në ${classNames} në ${dayLabels[selectedDay]}, ora ${selectedPeriod}`);
      }
    }

    if (teacher2) {
      const { data } = await supabase
        .from('schedule_entries')
        .select('*, classes!inner(name)')
        .eq('day', selectedDay)
        .eq('period', selectedPeriod)
        .neq('class_id', selectedClass)
        .or(`teacher_id.eq.${teacher2},teacher_id_2.eq.${teacher2}`);

      if (data && data.length > 0) {
        const teacherName = profiles.get(teacher2)?.full_name || `#${teacher2}`;
        const classNames = data.map((e: any) => e.classes.name).join(', ');
        conflictMessages.push(`${teacherName} ka orë në ${classNames} në ${dayLabels[selectedDay]}, ora ${selectedPeriod}`);
      }
    }

    return conflictMessages;
  };

  const handleSave = async (force: boolean = false) => {
    if (!selectedClass) {
      toast.error('Zgjidhni një klasë');
      return;
    }

    if (!teacherId) {
      toast.error('Vendosni ID e mësuesit');
      return;
    }

    setLoading(true);

    if (!force) {
      const conflictMsgs = await checkConflicts();
      if (conflictMsgs.length > 0) {
        setConflicts(conflictMsgs);
        setLoading(false);
        return;
      }
    }

    const teacher1 = parseInt(teacherId);
    const teacher2 = lessonType === 'practice_split' && teacherId2 ? parseInt(teacherId2) : null;

    // Delete existing if present
    if (existingEntry) {
      await supabase.from('schedule_entries').delete().eq('id', existingEntry.id);
    }

    const { error } = await supabase.from('schedule_entries').insert({
      class_id: selectedClass,
      day: selectedDay,
      period: selectedPeriod,
      teacher_id: teacher1,
      teacher_id_2: teacher2,
      lesson_type: lessonType,
    });

    setLoading(false);
    setConflicts([]);

    if (error) {
      toast.error('Gabim në ruajtjen e orës');
      return;
    }

    toast.success('Ora u regjistrua me sukses');
    
    // Auto-advance to next period/day
    if (selectedPeriod < 8) {
      setSelectedPeriod(selectedPeriod + 1);
    } else if (selectedDay !== 'friday') {
      const dayIndex = days.indexOf(selectedDay);
      setSelectedDay(days[dayIndex + 1]);
      setSelectedPeriod(1);
    }

    setTeacherId('');
    setTeacherId2('');
    setExistingEntry(null);
    fetchRecentEntries();
    onScheduleUpdated();
  };

  const handleDelete = async () => {
    if (!existingEntry) return;

    setLoading(true);
    const { error } = await supabase.from('schedule_entries').delete().eq('id', existingEntry.id);
    setLoading(false);

    if (error) {
      toast.error('Gabim në fshirjen e orës');
      return;
    }

    toast.success('Ora u fshi');
    setExistingEntry(null);
    setTeacherId('');
    setTeacherId2('');
    fetchRecentEntries();
    onScheduleUpdated();
  };

  const getTeacherName = (id: number | null) => {
    if (!id) return '-';
    return profiles.get(id)?.full_name || `#${id}`;
  };

  const getClassName = () => {
    return classes.find(c => c.id === selectedClass)?.name || '';
  };

  const filledCount = recentEntries.length;
  const totalSlots = 40; // 8 periods x 5 days
  const progressPercent = Math.round((filledCount / totalSlots) * 100);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Plus className="w-5 h-5" />
          Regjistrimi Manual i Orarit
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Class Selection */}
        <div className="space-y-2">
          <Label>Zgjidhni Klasën</Label>
          <Select value={selectedClass} onValueChange={(v) => {
            setSelectedClass(v);
            setSelectedPeriod(1);
            setSelectedDay('monday');
          }}>
            <SelectTrigger>
              <SelectValue placeholder="Zgjidhni klasën..." />
            </SelectTrigger>
            <SelectContent>
              {classes.map(cls => (
                <SelectItem key={cls.id} value={cls.id}>{cls.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedClass && (
          <>
            {/* Progress */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Progresi për {getClassName()}</span>
                <span className="font-medium">{filledCount}/{totalSlots} orë ({progressPercent}%)</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-primary transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {/* Day Selection */}
              <div className="space-y-2">
                <Label>Dita</Label>
                <Select value={selectedDay} onValueChange={(v) => setSelectedDay(v as DayOfWeek)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {days.map(day => (
                      <SelectItem key={day} value={day}>{dayLabels[day]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Period Selection */}
              <div className="space-y-2">
                <Label>Ora</Label>
                <Select value={selectedPeriod.toString()} onValueChange={(v) => setSelectedPeriod(parseInt(v))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {periods.map(p => {
                      const hasEntry = recentEntries.some(e => e.day === selectedDay && e.period === p);
                      return (
                        <SelectItem key={p} value={p.toString()}>
                          <div className="flex items-center gap-2">
                            <span>Ora {p}</span>
                            {hasEntry && <CheckCircle className="w-3 h-3 text-success" />}
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Lesson Type */}
            <div className="space-y-2">
              <Label>Lloji i Orës</Label>
              <Select value={lessonType} onValueChange={(v) => setLessonType(v as LessonType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="theory">Teorike (nr[ID])</SelectItem>
                  <SelectItem value="practice">Praktike (P[ID])</SelectItem>
                  <SelectItem value="practice_split">Praktike e Ndarë (P[ID]/[ID])</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Teacher ID */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>ID e Mësuesit {lessonType === 'practice_split' && '(Grupi 1)'}</Label>
                <Input
                  type="number"
                  placeholder="1-118"
                  value={teacherId}
                  onChange={(e) => setTeacherId(e.target.value)}
                  min={1}
                  max={118}
                />
                {teacherId && profiles.get(parseInt(teacherId)) && (
                  <p className="text-sm text-muted-foreground">
                    {profiles.get(parseInt(teacherId))?.full_name}
                  </p>
                )}
              </div>

              {lessonType === 'practice_split' && (
                <div className="space-y-2">
                  <Label>ID e Mësuesit (Grupi 2)</Label>
                  <Input
                    type="number"
                    placeholder="1-118"
                    value={teacherId2}
                    onChange={(e) => setTeacherId2(e.target.value)}
                    min={1}
                    max={118}
                  />
                  {teacherId2 && profiles.get(parseInt(teacherId2)) && (
                    <p className="text-sm text-muted-foreground">
                      {profiles.get(parseInt(teacherId2))?.full_name}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Conflicts */}
            {conflicts.length > 0 && (
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                <div className="flex items-center gap-2 text-destructive mb-2">
                  <AlertTriangle className="w-5 h-5" />
                  <span className="font-semibold">Konflikt i Detektuar!</span>
                </div>
                <ul className="text-sm space-y-1 mb-4">
                  {conflicts.map((c, i) => (
                    <li key={i}>• {c}</li>
                  ))}
                </ul>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setConflicts([])}>
                    Anulo
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => handleSave(true)}>
                    Ruaj Megjithatë
                  </Button>
                </div>
              </div>
            )}

            {/* Actions */}
            {conflicts.length === 0 && (
              <div className="flex gap-2">
                {existingEntry && (
                  <Button variant="destructive" onClick={handleDelete} disabled={loading}>
                    <Trash2 className="w-4 h-4 mr-2" />
                    Fshi Orën
                  </Button>
                )}
                <Button onClick={() => handleSave(false)} disabled={loading} className="flex-1">
                  <Save className="w-4 h-4 mr-2" />
                  {existingEntry ? 'Përditëso' : 'Regjistro'} Orën
                </Button>
              </div>
            )}

            {/* Quick Preview of Day */}
            <div className="border rounded-lg p-4">
              <h4 className="font-medium mb-3">{dayLabels[selectedDay]} - Pamje e Shpejtë</h4>
              <div className="grid grid-cols-8 gap-2">
                {periods.map(p => {
                  const entry = recentEntries.find(e => e.day === selectedDay && e.period === p);
                  return (
                    <div 
                      key={p} 
                      className={`p-2 rounded text-center text-xs border ${
                        p === selectedPeriod 
                          ? 'ring-2 ring-primary' 
                          : entry 
                            ? 'bg-success/10 border-success/20' 
                            : 'bg-muted/50'
                      }`}
                    >
                      <div className="font-medium">Ora {p}</div>
                      {entry && (
                        <div className="text-muted-foreground truncate">
                          {getTeacherName(entry.teacher_id)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};
