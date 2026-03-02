import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import { Upload, FileSpreadsheet, AlertTriangle, CheckCircle, Download } from 'lucide-react';

interface ImportRow {
  class_name: string;
  day: string;
  period: number;
  teacher_id: number;
  teacher_id_2?: number;
  lesson_type: string;
  status: 'pending' | 'success' | 'error' | 'conflict';
  message?: string;
}

interface TeacherImportRow {
  teacher_id: number;
  full_name: string;
  department?: string;
  email?: string;
  status: 'pending' | 'success' | 'error' | 'exists';
  message?: string;
}

const EnhancedScheduleImport = () => {
  const [scheduleFile, setScheduleFile] = useState<File | null>(null);
  const [teachersFile, setTeachersFile] = useState<File | null>(null);
  const [scheduleData, setScheduleData] = useState<ImportRow[]>([]);
  const [teachersData, setTeachersData] = useState<TeacherImportRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);

  const dayMapping: Record<string, string> = {
    'e hene': 'monday',
    'e hënë': 'monday',
    'hene': 'monday',
    'e marte': 'tuesday',
    'e martë': 'tuesday',
    'marte': 'tuesday',
    'e merkure': 'wednesday',
    'e mërkurë': 'wednesday',
    'merkure': 'wednesday',
    'e enjte': 'thursday',
    'enjte': 'thursday',
    'e premte': 'friday',
    'premte': 'friday',
    'monday': 'monday',
    'tuesday': 'tuesday',
    'wednesday': 'wednesday',
    'thursday': 'thursday',
    'friday': 'friday',
  };

  const lessonTypeMapping: Record<string, string> = {
    'teori': 'theory',
    'theory': 'theory',
    'praktike': 'practice',
    'praktikë': 'practice',
    'practice': 'practice',
    'praktike_ndarje': 'practice_split',
    'split': 'practice_split',
  };

  const parseScheduleFile = async (file: File) => {
    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data);
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const jsonData = XLSX.utils.sheet_to_json(worksheet);

    const parsed: ImportRow[] = jsonData.map((row: any) => {
      const dayRaw = String(row['Dita'] || row['Day'] || row['dita'] || '').toLowerCase().trim();
      const day = dayMapping[dayRaw] || dayRaw;
      const lessonRaw = String(row['Lloji'] || row['Type'] || row['lloji'] || 'theory').toLowerCase().trim();
      const lessonType = lessonTypeMapping[lessonRaw] || 'theory';

      return {
        class_name: String(row['Klasa'] || row['Class'] || row['klasa'] || '').trim(),
        day,
        period: parseInt(row['Ora'] || row['Period'] || row['ora']) || 1,
        teacher_id: parseInt(row['Mesues_ID'] || row['Teacher_ID'] || row['mesues_id']) || 0,
        teacher_id_2: row['Mesues_ID_2'] || row['Teacher_ID_2'] ? parseInt(row['Mesues_ID_2'] || row['Teacher_ID_2']) : undefined,
        lesson_type: lessonType,
        status: 'pending' as const,
      };
    }).filter(row => row.class_name && row.teacher_id);

    setScheduleData(parsed);
    toast.success(`${parsed.length} rreshta u lexuan nga file`);
  };

  const parseTeachersFile = async (file: File) => {
    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data);
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const jsonData = XLSX.utils.sheet_to_json(worksheet);

    const parsed: TeacherImportRow[] = jsonData.map((row: any) => ({
      teacher_id: parseInt(row['ID'] || row['teacher_id'] || row['id']) || 0,
      full_name: String(row['Emri'] || row['Name'] || row['full_name'] || row['emri'] || '').trim(),
      department: row['Departamenti'] || row['Department'] || row['department'],
      email: row['Email'] || row['email'],
      status: 'pending' as const,
    })).filter(row => row.teacher_id && row.full_name);

    setTeachersData(parsed);
    toast.success(`${parsed.length} mësues u lexuan nga file`);
  };

  const importSchedule = async () => {
    if (scheduleData.length === 0) return;
    
    setImporting(true);
    setProgress(0);

    // Get existing classes
    const { data: classes } = await supabase.from('classes').select('id, name');
    const classMap = new Map(classes?.map(c => [c.name.toLowerCase(), c.id]) || []);

    const updatedData = [...scheduleData];

    for (let i = 0; i < updatedData.length; i++) {
      const row = updatedData[i];
      setProgress(((i + 1) / updatedData.length) * 100);

      try {
        // Get or create class
        let classId = classMap.get(row.class_name.toLowerCase());
        
        if (!classId) {
          const { data: newClass, error: classError } = await supabase
            .from('classes')
            .insert({ name: row.class_name })
            .select('id')
            .single();

          if (classError) {
            updatedData[i] = { ...row, status: 'error', message: 'Gabim në krijimin e klasës' };
            continue;
          }
          classId = newClass.id;
          classMap.set(row.class_name.toLowerCase(), classId);
        }

        // Check for conflicts
        const validDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'] as const;
        const dayValue = validDays.includes(row.day as any) ? row.day as typeof validDays[number] : 'monday';
        const { data: existing } = await supabase
          .from('schedule_entries')
          .select('id')
          .eq('class_id', classId)
          .eq('day', dayValue)
          .eq('period', row.period)
          .single();

        if (existing) {
          // Update existing
          const { error } = await supabase
            .from('schedule_entries')
            .update({
              teacher_id: row.teacher_id,
              teacher_id_2: row.teacher_id_2 || null,
              lesson_type: row.lesson_type as 'theory' | 'practice' | 'practice_split',
            })
            .eq('id', existing.id);

          if (error) {
            updatedData[i] = { ...row, status: 'error', message: error.message };
          } else {
            updatedData[i] = { ...row, status: 'success', message: 'U përditësua' };
          }
        } else {
          // Insert new - use dayValue from above
          const { error } = await supabase
            .from('schedule_entries')
            .insert({
              class_id: classId,
              day: dayValue,
              period: row.period,
              teacher_id: row.teacher_id,
              teacher_id_2: row.teacher_id_2 || null,
              lesson_type: row.lesson_type as 'theory' | 'practice' | 'practice_split',
            });

          if (error) {
            updatedData[i] = { ...row, status: 'error', message: error.message };
          } else {
            updatedData[i] = { ...row, status: 'success', message: 'U shtua' };
          }
        }
      } catch (err: any) {
        updatedData[i] = { ...row, status: 'error', message: err.message };
      }

      setScheduleData([...updatedData]);
    }

    setImporting(false);
    const successCount = updatedData.filter(r => r.status === 'success').length;
    toast.success(`Importimi përfundoi: ${successCount}/${updatedData.length} me sukses`);
  };

  const importTeachers = async () => {
    if (teachersData.length === 0) return;
    
    setImporting(true);
    setProgress(0);

    const updatedData = [...teachersData];

    for (let i = 0; i < updatedData.length; i++) {
      const row = updatedData[i];
      setProgress(((i + 1) / updatedData.length) * 100);

      try {
        // Check if exists
        const { data: existing } = await supabase
          .from('profiles')
          .select('id')
          .eq('teacher_id', row.teacher_id)
          .single();

        if (existing) {
          // Update
          const { error } = await supabase
            .from('profiles')
            .update({
              full_name: row.full_name,
              department: row.department || null,
              email: row.email || null,
            })
            .eq('teacher_id', row.teacher_id);

          if (error) {
            updatedData[i] = { ...row, status: 'error', message: error.message };
          } else {
            updatedData[i] = { ...row, status: 'exists', message: 'U përditësua' };
          }
        } else {
          // Create auth user and profile
          const email = row.email || `teacher${row.teacher_id}@school.local`;
          const password = `teacher${row.teacher_id}`;

          const { error: authError } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: {
                teacher_id: row.teacher_id,
                full_name: row.full_name,
                department: row.department,
              },
              emailRedirectTo: `${window.location.origin}/`,
            },
          });

          if (authError) {
            updatedData[i] = { ...row, status: 'error', message: authError.message };
          } else {
            updatedData[i] = { ...row, status: 'success', message: 'U krijua' };
          }
        }
      } catch (err: any) {
        updatedData[i] = { ...row, status: 'error', message: err.message };
      }

      setTeachersData([...updatedData]);
    }

    setImporting(false);
    const successCount = updatedData.filter(r => r.status === 'success' || r.status === 'exists').length;
    toast.success(`Importimi përfundoi: ${successCount}/${updatedData.length} me sukses`);
  };

  const downloadScheduleTemplate = () => {
    const template = [
      { Klasa: 'TIK-1A', Dita: 'E Hënë', Ora: 1, Mesues_ID: 1, Mesues_ID_2: '', Lloji: 'teori' },
      { Klasa: 'TIK-1A', Dita: 'E Hënë', Ora: 2, Mesues_ID: 2, Mesues_ID_2: 3, Lloji: 'praktike_ndarje' },
    ];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(template);
    XLSX.utils.book_append_sheet(wb, ws, 'Orari');
    XLSX.writeFile(wb, 'template_orari.xlsx');
  };

  const downloadTeachersTemplate = () => {
    const template = [
      { ID: 1, Emri: 'Filan Fisteku', Departamenti: 'TIK', Email: 'filan@school.com' },
      { ID: 2, Emri: 'Gjon Gjonaj', Departamenti: 'Elektro', Email: '' },
    ];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(template);
    XLSX.utils.book_append_sheet(wb, ws, 'Mësuesit');
    XLSX.writeFile(wb, 'template_mesues.xlsx');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success': return <Badge className="bg-success text-success-foreground">Sukses</Badge>;
      case 'error': return <Badge variant="destructive">Gabim</Badge>;
      case 'exists': return <Badge variant="secondary">Ekziston</Badge>;
      case 'conflict': return <Badge className="bg-warning text-warning-foreground">Konflikt</Badge>;
      default: return <Badge variant="outline">Pritje</Badge>;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="w-5 h-5" />
          Importimi i Avancuar nga Excel
        </CardTitle>
        <CardDescription>
          Importoni orare dhe mësues nga skedarë Excel
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="schedule">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="schedule">Orari</TabsTrigger>
            <TabsTrigger value="teachers">Mësuesit</TabsTrigger>
          </TabsList>

          <TabsContent value="schedule" className="space-y-4">
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={downloadScheduleTemplate}>
                <Download className="w-4 h-4 mr-2" />
                Shkarko Template
              </Button>
            </div>

            <div className="space-y-2">
              <Label>Zgjidh Skedarin e Orarit</Label>
              <Input
                type="file"
                accept=".xlsx,.xls"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setScheduleFile(file);
                    parseScheduleFile(file);
                  }
                }}
              />
            </div>

            {scheduleData.length > 0 && (
              <>
                {importing && (
                  <div className="space-y-2">
                    <Progress value={progress} />
                    <p className="text-sm text-muted-foreground text-center">
                      Duke importuar... {Math.round(progress)}%
                    </p>
                  </div>
                )}

                <div className="max-h-[300px] overflow-auto border rounded">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Klasa</TableHead>
                        <TableHead>Dita</TableHead>
                        <TableHead>Ora</TableHead>
                        <TableHead>Mësues</TableHead>
                        <TableHead>Lloji</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {scheduleData.slice(0, 50).map((row, idx) => (
                        <TableRow key={idx}>
                          <TableCell>{row.class_name}</TableCell>
                          <TableCell>{row.day}</TableCell>
                          <TableCell>{row.period}</TableCell>
                          <TableCell>
                            {row.teacher_id}
                            {row.teacher_id_2 && `, ${row.teacher_id_2}`}
                          </TableCell>
                          <TableCell>{row.lesson_type}</TableCell>
                          <TableCell>
                            {getStatusBadge(row.status)}
                            {row.message && (
                              <span className="text-xs text-muted-foreground ml-2">{row.message}</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <Button onClick={importSchedule} disabled={importing} className="w-full">
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  Importo {scheduleData.length} Orë
                </Button>
              </>
            )}
          </TabsContent>

          <TabsContent value="teachers" className="space-y-4">
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={downloadTeachersTemplate}>
                <Download className="w-4 h-4 mr-2" />
                Shkarko Template
              </Button>
            </div>

            <div className="space-y-2">
              <Label>Zgjidh Skedarin e Mësuesve</Label>
              <Input
                type="file"
                accept=".xlsx,.xls"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setTeachersFile(file);
                    parseTeachersFile(file);
                  }
                }}
              />
            </div>

            {teachersData.length > 0 && (
              <>
                {importing && (
                  <div className="space-y-2">
                    <Progress value={progress} />
                    <p className="text-sm text-muted-foreground text-center">
                      Duke importuar... {Math.round(progress)}%
                    </p>
                  </div>
                )}

                <div className="max-h-[300px] overflow-auto border rounded">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Emri</TableHead>
                        <TableHead>Departamenti</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {teachersData.slice(0, 50).map((row, idx) => (
                        <TableRow key={idx}>
                          <TableCell>{row.teacher_id}</TableCell>
                          <TableCell>{row.full_name}</TableCell>
                          <TableCell>{row.department || '-'}</TableCell>
                          <TableCell>{row.email || '-'}</TableCell>
                          <TableCell>
                            {getStatusBadge(row.status)}
                            {row.message && (
                              <span className="text-xs text-muted-foreground ml-2">{row.message}</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <Button onClick={importTeachers} disabled={importing} className="w-full">
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  Importo {teachersData.length} Mësues
                </Button>
              </>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default EnhancedScheduleImport;
