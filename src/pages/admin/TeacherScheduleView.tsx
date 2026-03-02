import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, User, Calendar, Printer, Download } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';
type LessonType = 'theory' | 'practice' | 'practice_split';

interface Profile {
  teacher_id: number;
  full_name: string;
}

interface Class {
  id: string;
  name: string;
}

interface ScheduleEntry {
  id: string;
  day: DayOfWeek;
  period: number;
  teacher_id: number | null;
  teacher_id_2: number | null;
  lesson_type: LessonType;
  class_id: string;
  classes?: { name: string };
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

const TeacherScheduleView = () => {
  const { userRole } = useAuth();
  const navigate = useNavigate();
  const [teachers, setTeachers] = useState<Profile[]>([]);
  const [selectedTeacher, setSelectedTeacher] = useState<string>('');
  const [scheduleEntries, setScheduleEntries] = useState<ScheduleEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userRole !== 'admin') {
      navigate('/dashboard');
      return;
    }
    fetchTeachers();
  }, [userRole, navigate]);

  useEffect(() => {
    if (selectedTeacher) {
      fetchTeacherSchedule();
    }
  }, [selectedTeacher]);

  const fetchTeachers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('teacher_id, full_name')
        .order('teacher_id');

      if (error) throw error;
      setTeachers(data || []);
    } catch (err) {
      toast.error('Gabim në ngarkimin e mësuesve');
    } finally {
      setLoading(false);
    }
  };

  const fetchTeacherSchedule = async () => {
    const teacherId = parseInt(selectedTeacher);
    
    const { data, error } = await supabase
      .from('schedule_entries')
      .select('*, classes(name)')
      .or(`teacher_id.eq.${teacherId},teacher_id_2.eq.${teacherId}`);

    if (error) {
      toast.error('Gabim në ngarkimin e orarit');
      return;
    }
    setScheduleEntries(data || []);
  };

  const getEntry = (day: DayOfWeek, period: number) => {
    return scheduleEntries.find(e => e.day === day && e.period === period);
  };

  const selectedTeacherName = teachers.find(t => t.teacher_id.toString() === selectedTeacher)?.full_name || '';

  const totalHours = scheduleEntries.length;

  const handlePrint = () => {
    const printContent = document.getElementById('teacher-schedule-table');
    if (!printContent) return;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Orari - ${selectedTeacherName}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #000; padding: 8px; text-align: center; }
            th { background-color: #f3f4f6; }
            h1, h2 { text-align: center; }
            .stats { margin: 20px 0; text-align: center; }
          </style>
        </head>
        <body>
          <h1>Shkolla Profesionale Elbasan</h1>
          <h2>Orari Javor - ${selectedTeacherName}</h2>
          <div class="stats">Total orësh në javë: ${totalHours}</div>
          ${printContent.outerHTML}
        </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => printWindow.print(), 500);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/admin/schedule-management')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-foreground">Orari sipas Mësuesit</h1>
            <p className="text-sm text-muted-foreground">Shiko orarin individual të çdo mësuesi</p>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Zgjidhni Mësuesin
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={selectedTeacher} onValueChange={setSelectedTeacher}>
              <SelectTrigger className="max-w-md">
                <SelectValue placeholder="Zgjidhni mësuesin..." />
              </SelectTrigger>
              <SelectContent>
                {teachers.map(teacher => (
                  <SelectItem key={teacher.teacher_id} value={teacher.teacher_id.toString()}>
                    #{teacher.teacher_id} - {teacher.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {selectedTeacher && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Orari: {selectedTeacherName}
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Total: {totalHours} orë në javë
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={handlePrint}>
                <Printer className="w-4 h-4 mr-2" />
                Printo
              </Button>
            </CardHeader>
            <CardContent>
              <div id="teacher-schedule-table" className="overflow-x-auto">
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
                          const teacherId = parseInt(selectedTeacher);
                          const isPrimaryTeacher = entry?.teacher_id === teacherId;
                          const isSecondaryTeacher = entry?.teacher_id_2 === teacherId;
                          
                          return (
                            <td
                              key={`${day}-${period}`}
                              className="border p-1 h-20"
                            >
                              {entry && (
                                <div className={`h-full rounded p-2 text-xs ${
                                  entry.lesson_type === 'theory' 
                                    ? 'bg-blue-100 dark:bg-blue-900/30 border-l-4 border-blue-500'
                                    : entry.lesson_type === 'practice'
                                    ? 'bg-green-100 dark:bg-green-900/30 border-l-4 border-green-500'
                                    : 'bg-orange-100 dark:bg-orange-900/30 border-l-4 border-orange-500'
                                }`}>
                                  <Badge variant="outline" className="text-[10px] mb-1">
                                    {lessonTypeLabels[entry.lesson_type].substring(0, 1)}
                                  </Badge>
                                  <p className="font-semibold text-primary truncate">
                                    {entry.classes?.name}
                                  </p>
                                  {isSecondaryTeacher && (
                                    <p className="text-muted-foreground text-[10px]">
                                      (Grupi 2)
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
              </div>
              
              <div className="mt-4 flex gap-4 flex-wrap text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-blue-100 dark:bg-blue-900/30 border-l-4 border-blue-500 rounded"></div>
                  <span>Teorike</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-green-100 dark:bg-green-900/30 border-l-4 border-green-500 rounded"></div>
                  <span>Praktike</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-orange-100 dark:bg-orange-900/30 border-l-4 border-orange-500 rounded"></div>
                  <span>Praktike e Ndarë</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {!selectedTeacher && (
          <Card>
            <CardContent className="py-12 text-center">
              <User className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">
                Zgjidhni mësuesin për të parë orarin e tij/saj
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default TeacherScheduleView;
