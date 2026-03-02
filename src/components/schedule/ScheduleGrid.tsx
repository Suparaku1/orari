import { useState, DragEvent } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, AlertTriangle, GripVertical } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';
type LessonType = 'theory' | 'practice' | 'practice_split';

interface ScheduleEntry {
  id: string;
  day: DayOfWeek;
  period: number;
  teacher_id: number | null;
  teacher_id_2: number | null;
  lesson_type: LessonType;
  class_id: string;
}

interface Profile {
  teacher_id: number;
  full_name: string;
}

interface ScheduleGridProps {
  classId: string;
  className: string;
  entries: ScheduleEntry[];
  profiles: Map<number, Profile>;
  onUpdate: () => void;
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

const lessonTypeLabels: Record<LessonType, string> = {
  theory: 'Teorike',
  practice: 'Praktike',
  practice_split: 'Praktike e Ndarë',
};

export const ScheduleGrid = ({ classId, className, entries, profiles, onUpdate }: ScheduleGridProps) => {
  const [selectedCell, setSelectedCell] = useState<{ day: DayOfWeek; period: number } | null>(null);
  const [lessonType, setLessonType] = useState<LessonType>('theory');
  const [teacherId, setTeacherId] = useState('');
  const [teacherId2, setTeacherId2] = useState('');
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [conflicts, setConflicts] = useState<string[]>([]);
  const [draggedEntry, setDraggedEntry] = useState<ScheduleEntry | null>(null);
  const [dropTarget, setDropTarget] = useState<{ day: DayOfWeek; period: number } | null>(null);

  const getEntry = (day: DayOfWeek, period: number) => {
    return entries.find(e => e.day === day && e.period === period);
  };

  const getTeacherName = (teacherId: number | null) => {
    if (!teacherId) return '';
    return profiles.get(teacherId)?.full_name || `#${teacherId}`;
  };

  const checkConflicts = async (day: DayOfWeek, period: number, teacher1: number, teacher2?: number) => {
    const conflictMessages: string[] = [];
    
    if (teacher1) {
      const { data: existingEntries } = await supabase
        .from('schedule_entries')
        .select('*, classes!inner(name)')
        .eq('day', day)
        .eq('period', period)
        .neq('class_id', classId)
        .or(`teacher_id.eq.${teacher1},teacher_id_2.eq.${teacher1}`);

      if (existingEntries && existingEntries.length > 0) {
        const classNames = existingEntries.map((e: any) => e.classes.name).join(', ');
        conflictMessages.push(`Mësuesi ${teacher1} ka orë në klasën ${classNames} në të njëjtën kohë!`);
      }
    }

    if (teacher2) {
      const { data: existingEntries } = await supabase
        .from('schedule_entries')
        .select('*, classes!inner(name)')
        .eq('day', day)
        .eq('period', period)
        .neq('class_id', classId)
        .or(`teacher_id.eq.${teacher2},teacher_id_2.eq.${teacher2}`);

      if (existingEntries && existingEntries.length > 0) {
        const classNames = existingEntries.map((e: any) => e.classes.name).join(', ');
        conflictMessages.push(`Mësuesi ${teacher2} ka orë në klasën ${classNames} në të njëjtën kohë!`);
      }
    }

    return conflictMessages;
  };

  const handleCellClick = (day: DayOfWeek, period: number) => {
    const existingEntry = getEntry(day, period);
    setSelectedCell({ day, period });
    
    if (existingEntry) {
      setLessonType(existingEntry.lesson_type);
      setTeacherId(existingEntry.teacher_id?.toString() || '');
      setTeacherId2(existingEntry.teacher_id_2?.toString() || '');
    } else {
      setLessonType('theory');
      setTeacherId('');
      setTeacherId2('');
    }
    
    setConflicts([]);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!selectedCell) return;
    
    setLoading(true);
    const teacher1 = teacherId ? parseInt(teacherId) : null;
    const teacher2 = lessonType === 'practice_split' && teacherId2 ? parseInt(teacherId2) : null;

    if (teacher1 || teacher2) {
      const conflictMessages = await checkConflicts(
        selectedCell.day,
        selectedCell.period,
        teacher1 || 0,
        teacher2 || undefined
      );
      
      if (conflictMessages.length > 0) {
        setConflicts(conflictMessages);
        setLoading(false);
        return;
      }
    }

    const existingEntry = getEntry(selectedCell.day, selectedCell.period);
    if (existingEntry) {
      await supabase.from('schedule_entries').delete().eq('id', existingEntry.id);
    }

    const { error } = await supabase.from('schedule_entries').insert({
      class_id: classId,
      day: selectedCell.day,
      period: selectedCell.period,
      teacher_id: teacher1,
      teacher_id_2: teacher2,
      lesson_type: lessonType,
    });

    setLoading(false);

    if (error) {
      toast.error('Gabim në ruajtjen e orës');
      return;
    }

    toast.success('Ora u ruajt me sukses');
    setDialogOpen(false);
    onUpdate();
  };

  const handleDelete = async () => {
    if (!selectedCell) return;
    
    const existingEntry = getEntry(selectedCell.day, selectedCell.period);
    if (!existingEntry) return;

    setLoading(true);
    const { error } = await supabase.from('schedule_entries').delete().eq('id', existingEntry.id);
    setLoading(false);

    if (error) {
      toast.error('Gabim në fshirjen e orës');
      return;
    }

    toast.success('Ora u fshi me sukses');
    setDialogOpen(false);
    onUpdate();
  };

  const forceAdd = async () => {
    if (!selectedCell) return;
    
    setLoading(true);
    const teacher1 = teacherId ? parseInt(teacherId) : null;
    const teacher2 = lessonType === 'practice_split' && teacherId2 ? parseInt(teacherId2) : null;

    const existingEntry = getEntry(selectedCell.day, selectedCell.period);
    if (existingEntry) {
      await supabase.from('schedule_entries').delete().eq('id', existingEntry.id);
    }

    const { error } = await supabase.from('schedule_entries').insert({
      class_id: classId,
      day: selectedCell.day,
      period: selectedCell.period,
      teacher_id: teacher1,
      teacher_id_2: teacher2,
      lesson_type: lessonType,
    });

    setLoading(false);

    if (error) {
      toast.error('Gabim në ruajtjen e orës');
      return;
    }

    toast.success('Ora u ruajt me sukses (me konflikt)');
    setDialogOpen(false);
    setConflicts([]);
    onUpdate();
  };

  // Drag and Drop handlers
  const handleDragStart = (e: DragEvent<HTMLDivElement>, entry: ScheduleEntry) => {
    setDraggedEntry(entry);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', entry.id);
  };

  const handleDragOver = (e: DragEvent<HTMLTableCellElement>, day: DayOfWeek, period: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDropTarget({ day, period });
  };

  const handleDragLeave = () => {
    setDropTarget(null);
  };

  const handleDrop = async (e: DragEvent<HTMLTableCellElement>, targetDay: DayOfWeek, targetPeriod: number) => {
    e.preventDefault();
    setDropTarget(null);

    if (!draggedEntry) return;

    // Don't do anything if dropping on the same cell
    if (draggedEntry.day === targetDay && draggedEntry.period === targetPeriod) {
      setDraggedEntry(null);
      return;
    }

    // Check if target cell already has an entry
    const targetEntry = getEntry(targetDay, targetPeriod);

    // Check for conflicts
    const conflictMessages = await checkConflicts(
      targetDay,
      targetPeriod,
      draggedEntry.teacher_id || 0,
      draggedEntry.teacher_id_2 || undefined
    );

    if (conflictMessages.length > 0) {
      toast.error(conflictMessages[0]);
      setDraggedEntry(null);
      return;
    }

    // If target has an entry, swap them
    if (targetEntry) {
      // Update the dragged entry to target position
      await supabase
        .from('schedule_entries')
        .update({ day: targetDay, period: targetPeriod })
        .eq('id', draggedEntry.id);

      // Update the target entry to dragged position
      await supabase
        .from('schedule_entries')
        .update({ day: draggedEntry.day, period: draggedEntry.period })
        .eq('id', targetEntry.id);

      toast.success('Orët u ndërruan me sukses');
    } else {
      // Just move the entry
      await supabase
        .from('schedule_entries')
        .update({ day: targetDay, period: targetPeriod })
        .eq('id', draggedEntry.id);

      toast.success('Ora u lëviz me sukses');
    }

    setDraggedEntry(null);
    onUpdate();
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse min-w-[800px]">
        <thead>
          <tr className="bg-muted/50">
            <th className="border p-2 text-sm font-semibold w-16">Ora</th>
            {days.map(day => (
              <th key={day} className="border p-2 text-sm font-semibold">
                {dayLabels[day]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {periods.map(period => (
            <tr key={period}>
              <td className="border p-2 text-center font-medium bg-muted/30">{period}</td>
              {days.map(day => {
                const entry = getEntry(day, period);
                const isDropTarget = dropTarget?.day === day && dropTarget?.period === period;
                
                return (
                  <td
                    key={`${day}-${period}`}
                    className={`border p-1 h-20 cursor-pointer transition-colors ${
                      isDropTarget 
                        ? 'bg-primary/20 ring-2 ring-primary ring-inset' 
                        : 'hover:bg-primary/5'
                    }`}
                    onClick={() => !entry && handleCellClick(day, period)}
                    onDragOver={(e) => handleDragOver(e, day, period)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, day, period)}
                  >
                    {entry && (
                      <div
                        draggable
                        onDragStart={(e) => handleDragStart(e, entry)}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCellClick(day, period);
                        }}
                        className={`h-full rounded p-1 text-xs cursor-grab active:cursor-grabbing ${
                          entry.lesson_type === 'theory' 
                            ? 'bg-blue-100 dark:bg-blue-900/30 border-l-4 border-blue-500'
                            : entry.lesson_type === 'practice'
                            ? 'bg-green-100 dark:bg-green-900/30 border-l-4 border-green-500'
                            : 'bg-orange-100 dark:bg-orange-900/30 border-l-4 border-orange-500'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Badge variant="outline" className="text-[10px]">
                            {lessonTypeLabels[entry.lesson_type].substring(0, 1)}
                          </Badge>
                          <GripVertical className="w-3 h-3 text-muted-foreground" />
                        </div>
                        <p className="font-medium truncate mt-1">
                          {getTeacherName(entry.teacher_id)}
                        </p>
                        {entry.teacher_id_2 && (
                          <p className="text-muted-foreground truncate">
                            {getTeacherName(entry.teacher_id_2)}
                          </p>
                        )}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {selectedCell && `${dayLabels[selectedCell.day]} - Ora ${selectedCell.period}`}
            </DialogTitle>
          </DialogHeader>
          
          {conflicts.length > 0 && (
            <div className="bg-destructive/10 border border-destructive rounded-lg p-3 space-y-2">
              <div className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="w-5 h-5" />
                <span className="font-semibold">Konflikte të Detektuara!</span>
              </div>
              <ul className="text-sm space-y-1">
                {conflicts.map((c, i) => (
                  <li key={i}>• {c}</li>
                ))}
              </ul>
              <div className="flex gap-2 mt-2">
                <Button variant="outline" onClick={() => setConflicts([])}>
                  Anulo
                </Button>
                <Button variant="destructive" onClick={forceAdd}>
                  Ruaj Megjithatë
                </Button>
              </div>
            </div>
          )}

          {conflicts.length === 0 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Lloji i Orës</Label>
                <Select value={lessonType} onValueChange={(v) => setLessonType(v as LessonType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="theory">Teorike</SelectItem>
                    <SelectItem value="practice">Praktike</SelectItem>
                    <SelectItem value="practice_split">Praktike e Ndarë</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>ID e Mësuesit {lessonType === 'practice_split' ? '(Grupi 1)' : ''}</Label>
                <Input
                  type="number"
                  placeholder="1-118"
                  value={teacherId}
                  onChange={(e) => setTeacherId(e.target.value)}
                />
              </div>

              {lessonType === 'practice_split' && (
                <div className="space-y-2">
                  <Label>ID e Mësuesit (Grupi 2)</Label>
                  <Input
                    type="number"
                    placeholder="1-118"
                    value={teacherId2}
                    onChange={(e) => setTeacherId2(e.target.value)}
                  />
                </div>
              )}

              <div className="flex gap-2">
                {getEntry(selectedCell?.day!, selectedCell?.period!) && (
                  <Button variant="destructive" onClick={handleDelete} disabled={loading}>
                    <Trash2 className="w-4 h-4 mr-2" />
                    Fshi
                  </Button>
                )}
                <Button onClick={handleSave} disabled={loading} className="flex-1">
                  <Plus className="w-4 h-4 mr-2" />
                  Ruaj
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
