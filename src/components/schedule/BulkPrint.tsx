import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Printer, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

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

interface ScheduleEntry {
  id: string;
  day: DayOfWeek;
  period: number;
  teacher_id: number | null;
  teacher_id_2: number | null;
  lesson_type: LessonType;
  class_id: string;
}

interface BulkPrintProps {
  classes: Class[];
  profiles: Map<number, Profile>;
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
  theory: 'T',
  practice: 'P',
  practice_split: 'PN',
};

export const BulkPrint = ({ classes, profiles }: BulkPrintProps) => {
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const toggleClass = (classId: string) => {
    setSelectedClasses(prev => 
      prev.includes(classId) 
        ? prev.filter(id => id !== classId)
        : [...prev, classId]
    );
  };

  const selectAll = () => {
    setSelectedClasses(classes.map(c => c.id));
  };

  const deselectAll = () => {
    setSelectedClasses([]);
  };

  const getTeacherName = (teacherId: number | null) => {
    if (!teacherId) return '';
    return profiles.get(teacherId)?.full_name || `#${teacherId}`;
  };

  const generateScheduleHTML = (entries: ScheduleEntry[], className: string) => {
    const getEntry = (day: DayOfWeek, period: number) => 
      entries.find(e => e.day === day && e.period === period);

    let html = `
      <div style="page-break-after: always; padding: 20px;">
        <h2 style="text-align: center; margin-bottom: 10px;">Shkolla Profesionale Elbasan</h2>
        <h3 style="text-align: center; margin-bottom: 20px;">Orari Javor - ${className}</h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
          <thead>
            <tr style="background-color: #f3f4f6;">
              <th style="border: 1px solid #000; padding: 8px; width: 50px;">Ora</th>
              ${days.map(d => `<th style="border: 1px solid #000; padding: 8px;">${dayLabels[d]}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
    `;

    periods.forEach(period => {
      html += `<tr>
        <td style="border: 1px solid #000; padding: 6px; text-align: center; font-weight: bold;">${period}</td>`;
      
      days.forEach(day => {
        const entry = getEntry(day, period);
        if (entry) {
          html += `
            <td style="border: 1px solid #000; padding: 4px; font-size: 10px;">
              <div style="font-weight: bold;">[${lessonTypeLabels[entry.lesson_type]}]</div>
              <div>${getTeacherName(entry.teacher_id)}</div>
              ${entry.teacher_id_2 ? `<div style="color: #666;">${getTeacherName(entry.teacher_id_2)}</div>` : ''}
            </td>
          `;
        } else {
          html += `<td style="border: 1px solid #000; padding: 4px;">-</td>`;
        }
      });
      
      html += `</tr>`;
    });

    html += `
          </tbody>
        </table>
        <p style="text-align: center; margin-top: 15px; font-size: 10px; color: #666;">
          T = Teorike | P = Praktike | PN = Praktike e Ndarë
        </p>
      </div>
    `;

    return html;
  };

  const handleBulkPrint = async () => {
    if (selectedClasses.length === 0) {
      toast.error('Zgjidhni të paktën një klasë');
      return;
    }

    setLoading(true);

    try {
      // Fetch all schedule entries for selected classes
      const { data: entries, error } = await supabase
        .from('schedule_entries')
        .select('*')
        .in('class_id', selectedClasses);

      if (error) throw error;

      // Generate HTML for each class
      let fullHTML = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Oraret Javore</title>
          <style>
            @media print {
              body { margin: 0; }
              div { page-break-inside: avoid; }
            }
            body { font-family: Arial, sans-serif; }
          </style>
        </head>
        <body>
      `;

      selectedClasses.forEach(classId => {
        const className = classes.find(c => c.id === classId)?.name || '';
        const classEntries = (entries || []).filter(e => e.class_id === classId) as ScheduleEntry[];
        fullHTML += generateScheduleHTML(classEntries, className);
      });

      fullHTML += `</body></html>`;

      // Open print window
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(fullHTML);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
          printWindow.print();
        }, 500);
      }

      toast.success(`Printimi i ${selectedClasses.length} orareve u përgatit`);
      setOpen(false);
    } catch (error) {
      toast.error('Gabim në përgatitjen e printimit');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Printer className="w-4 h-4 mr-2" />
          Printo Masiv
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Printim Masiv i Orareve</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={selectAll}>
              Zgjedh të gjitha
            </Button>
            <Button variant="outline" size="sm" onClick={deselectAll}>
              Fshi zgjedhjen
            </Button>
          </div>

          <div className="text-sm text-muted-foreground">
            {selectedClasses.length} nga {classes.length} klasa të zgjedhura
          </div>

          <ScrollArea className="h-[300px] border rounded-md p-2">
            <div className="space-y-2">
              {classes.map(cls => (
                <div key={cls.id} className="flex items-center gap-2">
                  <Checkbox
                    id={cls.id}
                    checked={selectedClasses.includes(cls.id)}
                    onCheckedChange={() => toggleClass(cls.id)}
                  />
                  <label htmlFor={cls.id} className="text-sm cursor-pointer flex-1">
                    {cls.name}
                  </label>
                </div>
              ))}
            </div>
          </ScrollArea>

          <Button 
            onClick={handleBulkPrint} 
            disabled={loading || selectedClasses.length === 0}
            className="w-full"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Duke përgatitur...
              </>
            ) : (
              <>
                <Printer className="w-4 h-4 mr-2" />
                Printo {selectedClasses.length} Orare
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
