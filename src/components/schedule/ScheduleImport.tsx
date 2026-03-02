import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';

interface Class {
  id: string;
  name: string;
}

interface ScheduleImportProps {
  classes: Class[];
  onImportComplete: () => void;
}

type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';
type LessonType = 'theory' | 'practice' | 'practice_split';

const dayMapping: Record<string, DayOfWeek> = {
  'e hënë': 'monday',
  'e hene': 'monday',
  'monday': 'monday',
  'hene': 'monday',
  'e martë': 'tuesday',
  'e marte': 'tuesday',
  'tuesday': 'tuesday',
  'marte': 'tuesday',
  'e mërkurë': 'wednesday',
  'e merkure': 'wednesday',
  'wednesday': 'wednesday',
  'merkure': 'wednesday',
  'e enjte': 'thursday',
  'thursday': 'thursday',
  'enjte': 'thursday',
  'e premte': 'friday',
  'friday': 'friday',
  'premte': 'friday',
};

export const ScheduleImport = ({ classes, onImportComplete }: ScheduleImportProps) => {
  const [open, setOpen] = useState(false);
  const [selectedClass, setSelectedClass] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [preview, setPreview] = useState<any[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setErrors([]);

    try {
      const data = await selectedFile.arrayBuffer();
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
      // Parse the schedule data
      const parsed = parseScheduleData(jsonData as any[][]);
      setPreview(parsed.entries);
      setErrors(parsed.errors);
    } catch (err) {
      toast.error('Gabim në leximin e skedarit');
      setErrors(['Skedari nuk është i vlefshëm Excel']);
    }
  };

  const parseScheduleData = (data: any[][]) => {
    const entries: any[] = [];
    const errors: string[] = [];

    // Expected format:
    // Row 0: Headers (Ora, E Hënë, E Martë, E Mërkurë, E Enjte, E Premte)
    // Row 1+: Period data
    
    if (data.length < 2) {
      errors.push('Skedari duhet të ketë të paktën 2 rreshta (header dhe të dhëna)');
      return { entries, errors };
    }

    const headers = data[0].map((h: any) => h?.toString().toLowerCase().trim());
    
    // Find day columns
    const dayColumns: { day: DayOfWeek; col: number }[] = [];
    headers.forEach((header: string, index: number) => {
      if (header && dayMapping[header]) {
        dayColumns.push({ day: dayMapping[header], col: index });
      }
    });

    if (dayColumns.length === 0) {
      errors.push('Nuk u gjetën kolonat e ditëve. Sigurohuni që headers janë: E Hënë, E Martë, E Mërkurë, E Enjte, E Premte');
      return { entries, errors };
    }

    // Parse each row
    for (let rowIndex = 1; rowIndex < data.length && rowIndex <= 8; rowIndex++) {
      const row = data[rowIndex];
      const period = rowIndex;

      for (const { day, col } of dayColumns) {
        const cellValue = row[col]?.toString().trim();
        if (!cellValue || cellValue === '-' || cellValue === '') continue;

        const parsed = parseCellValue(cellValue);
        if (parsed) {
          entries.push({
            day,
            period,
            ...parsed
          });
        } else {
          errors.push(`Rreshti ${rowIndex + 1}, Kolona ${col + 1}: Vlera "${cellValue}" nuk u njoh`);
        }
      }
    }

    return { entries, errors };
  };

  const parseCellValue = (value: string): { lesson_type: LessonType; teacher_id: number | null; teacher_id_2: number | null } | null => {
    // Formats supported:
    // "T" or "nr" = theory with no teacher
    // "T[23]" or "nr[23]" = theory with teacher 23
    // "P" = practice with no teacher
    // "P[45]" = practice with teacher 45
    // "P[23]/[45]" or "P[23/45]" = practice split with teachers 23 and 45
    
    const cleanValue = value.toUpperCase().trim();
    
    // Theory
    if (cleanValue.startsWith('T') || cleanValue.toLowerCase().startsWith('nr')) {
      const match = cleanValue.match(/\[(\d+)\]/);
      return {
        lesson_type: 'theory',
        teacher_id: match ? parseInt(match[1]) : null,
        teacher_id_2: null
      };
    }
    
    // Practice split
    if (cleanValue.includes('/')) {
      const matches = cleanValue.match(/\[(\d+)\].*\[(\d+)\]/);
      if (matches) {
        return {
          lesson_type: 'practice_split',
          teacher_id: parseInt(matches[1]),
          teacher_id_2: parseInt(matches[2])
        };
      }
      const altMatch = cleanValue.match(/\[(\d+)\/(\d+)\]/);
      if (altMatch) {
        return {
          lesson_type: 'practice_split',
          teacher_id: parseInt(altMatch[1]),
          teacher_id_2: parseInt(altMatch[2])
        };
      }
    }
    
    // Practice
    if (cleanValue.startsWith('P')) {
      const match = cleanValue.match(/\[(\d+)\]/);
      return {
        lesson_type: 'practice',
        teacher_id: match ? parseInt(match[1]) : null,
        teacher_id_2: null
      };
    }

    // Try to parse just numbers
    const numMatch = value.match(/^(\d+)$/);
    if (numMatch) {
      return {
        lesson_type: 'theory',
        teacher_id: parseInt(numMatch[1]),
        teacher_id_2: null
      };
    }

    return null;
  };

  const handleImport = async () => {
    if (!selectedClass || preview.length === 0) {
      toast.error('Zgjidhni klasën dhe ngarkoni skedarin');
      return;
    }

    setImporting(true);

    try {
      // Delete existing entries for this class
      await supabase
        .from('schedule_entries')
        .delete()
        .eq('class_id', selectedClass);

      // Insert new entries
      const entriesToInsert = preview.map(entry => ({
        class_id: selectedClass,
        day: entry.day,
        period: entry.period,
        teacher_id: entry.teacher_id,
        teacher_id_2: entry.teacher_id_2,
        lesson_type: entry.lesson_type,
      }));

      const { error } = await supabase
        .from('schedule_entries')
        .insert(entriesToInsert);

      if (error) throw error;

      toast.success(`U importuan ${preview.length} orë me sukses`);
      setOpen(false);
      setFile(null);
      setPreview([]);
      setSelectedClass('');
      onImportComplete();
    } catch (err) {
      toast.error('Gabim gjatë importimit');
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = () => {
    const template = [
      ['Ora', 'E Hënë', 'E Martë', 'E Mërkurë', 'E Enjte', 'E Premte'],
      [1, 'T[1]', 'P[2]', 'T[3]', 'P[4]/[5]', '-'],
      [2, '-', 'T[1]', 'P[2]', '-', 'T[3]'],
      [3, 'P[4]', '-', '-', 'T[1]', 'P[2]/[3]'],
      [4, '-', '-', '-', '-', '-'],
      [5, '-', '-', '-', '-', '-'],
      [6, '-', '-', '-', '-', '-'],
      [7, '-', '-', '-', '-', '-'],
      [8, '-', '-', '-', '-', '-'],
    ];

    const ws = XLSX.utils.aoa_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    XLSX.writeFile(wb, 'template_orari.xlsx');
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Upload className="w-4 h-4 mr-2" />
          Importo nga Excel
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5" />
            Importo Orarin nga Excel
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Zgjidhni Klasën</Label>
            <Select value={selectedClass} onValueChange={setSelectedClass}>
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

          <div className="space-y-2">
            <Label>Skedari Excel</Label>
            <div className="border-2 border-dashed rounded-lg p-6 text-center">
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
                className="hidden"
                id="schedule-file"
              />
              <label htmlFor="schedule-file" className="cursor-pointer">
                <Upload className="w-10 h-10 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  {file ? file.name : 'Klikoni për të ngarkuar skedarin Excel'}
                </p>
              </label>
            </div>
          </div>

          <Button variant="link" onClick={downloadTemplate} className="p-0 h-auto">
            <FileSpreadsheet className="w-4 h-4 mr-2" />
            Shkarko Template
          </Button>

          <div className="bg-muted/50 rounded-lg p-4 text-sm">
            <p className="font-medium mb-2">Formati i Pranueshëm:</p>
            <ul className="space-y-1 text-muted-foreground">
              <li>• <code className="bg-muted px-1 rounded">T[ID]</code> - Orë teorike me mësuesin ID</li>
              <li>• <code className="bg-muted px-1 rounded">P[ID]</code> - Orë praktike me mësuesin ID</li>
              <li>• <code className="bg-muted px-1 rounded">P[ID1]/[ID2]</code> - Praktike e ndarë me 2 mësues</li>
              <li>• <code className="bg-muted px-1 rounded">-</code> - Ora bosh</li>
            </ul>
          </div>

          {errors.length > 0 && (
            <div className="bg-destructive/10 border border-destructive rounded-lg p-3">
              <div className="flex items-center gap-2 text-destructive mb-2">
                <AlertCircle className="w-4 h-4" />
                <span className="font-medium">Gabime:</span>
              </div>
              <ul className="text-sm space-y-1">
                {errors.slice(0, 5).map((err, i) => (
                  <li key={i}>• {err}</li>
                ))}
                {errors.length > 5 && (
                  <li className="text-muted-foreground">... dhe {errors.length - 5} gabime të tjera</li>
                )}
              </ul>
            </div>
          )}

          {preview.length > 0 && (
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
              <div className="flex items-center gap-2 text-primary mb-2">
                <CheckCircle2 className="w-4 h-4" />
                <span className="font-medium">Parapamje: {preview.length} orë të gjetura</span>
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setOpen(false)} className="flex-1">
              Anulo
            </Button>
            <Button 
              onClick={handleImport} 
              disabled={!selectedClass || preview.length === 0 || importing}
              className="flex-1"
            >
              {importing ? 'Duke importuar...' : 'Importo'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
