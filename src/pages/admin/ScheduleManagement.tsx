import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Calendar, Download, Printer, Users, PenLine, Upload, Grid3X3 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { ScheduleGrid } from '@/components/schedule/ScheduleGrid';
import { ScheduleImport } from '@/components/schedule/ScheduleImport';
import { BulkScheduleImport } from '@/components/schedule/BulkScheduleImport';
import { BulkPrint } from '@/components/schedule/BulkPrint';
import { ManualScheduleForm } from '@/components/schedule/ManualScheduleForm';
import { exportScheduleToExcel, printSchedule } from '@/lib/exportUtils';

type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';
type LessonType = 'theory' | 'practice' | 'practice_split';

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
}

interface Profile {
  teacher_id: number;
  full_name: string;
}

// Extract department from class name
const getDepartmentFromClassName = (name: string): string => {
  const departments = ['TIK', 'EKONOMIK', 'TERMOHIDRAULIKË', 'KONFEKSIONE', 'HOTELERI-TURIZËM', 'SHMT', 'MEKANIKE', 'ELEKTROTEKNIKE'];
  for (const dept of departments) {
    if (name.toUpperCase().includes(dept)) {
      return dept;
    }
  }
  return 'TË TJERA';
};

const ScheduleManagement = () => {
  const { userRole } = useAuth();
  const navigate = useNavigate();
  const [classes, setClasses] = useState<Class[]>([]);
  const [profiles, setProfiles] = useState<Map<number, Profile>>(new Map());
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [scheduleEntries, setScheduleEntries] = useState<ScheduleEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const departments = ['TIK', 'EKONOMIK', 'TERMOHIDRAULIKË', 'KONFEKSIONE', 'HOTELERI-TURIZËM', 'SHMT', 'MEKANIKE', 'ELEKTROTEKNIKE'];

  useEffect(() => {
    if (userRole !== 'admin') {
      navigate('/dashboard');
      return;
    }
    fetchInitialData();
  }, [userRole, navigate]);

  useEffect(() => {
    if (selectedClass) {
      fetchScheduleEntries();
    }
  }, [selectedClass]);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [classRes, profileRes] = await Promise.all([
        supabase.from('classes').select('id, name').order('name'),
        supabase.from('profiles').select('teacher_id, full_name'),
      ]);

      if (classRes.error) throw classRes.error;
      if (profileRes.error) throw profileRes.error;

      setClasses(classRes.data || []);
      
      const profileMap = new Map<number, Profile>();
      profileRes.data?.forEach(p => profileMap.set(p.teacher_id, p));
      setProfiles(profileMap);
    } catch (err) {
      toast.error('Gabim në ngarkimin e të dhënave');
    } finally {
      setLoading(false);
    }
  };

  const fetchScheduleEntries = async () => {
    const { data, error } = await supabase
      .from('schedule_entries')
      .select('*')
      .eq('class_id', selectedClass);

    if (error) {
      toast.error('Gabim në ngarkimin e orarit');
      return;
    }
    setScheduleEntries(data || []);
  };

  const filteredClasses = selectedDepartment === 'all' 
    ? classes 
    : classes.filter(c => getDepartmentFromClassName(c.name) === selectedDepartment);

  const selectedClassName = classes.find(c => c.id === selectedClass)?.name || '';

  const handleExport = () => {
    if (!selectedClass) return;
    exportScheduleToExcel(
      scheduleEntries,
      selectedClassName,
      ['E Hënë', 'E Martë', 'E Mërkurë', 'E Enjte', 'E Premte'],
      [1, 2, 3, 4, 5, 6, 7, 8]
    );
  };

  const handlePrint = () => {
    if (!selectedClass) return;
    const tableEl = document.getElementById('schedule-grid-table');
    if (tableEl) {
      printSchedule(selectedClassName, tableEl.outerHTML);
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
          <Button variant="ghost" size="icon" onClick={() => navigate('/admin')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-foreground">Menaxhimi i Orarit</h1>
            <p className="text-sm text-muted-foreground">Editor me detektim konfliktesh dhe drag-and-drop</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" onClick={() => navigate('/admin/teacher-schedule')}>
              <Users className="w-4 h-4 mr-2" />
              Sipas Mësuesit
            </Button>
            <BulkPrint classes={classes} profiles={profiles} />
            <BulkScheduleImport classes={classes} onImportComplete={fetchScheduleEntries} />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        <Tabs defaultValue="grid" className="w-full">
          <TabsList className="grid w-full grid-cols-3 max-w-md">
            <TabsTrigger value="grid" className="flex items-center gap-2">
              <Grid3X3 className="w-4 h-4" />
              Tabelë
            </TabsTrigger>
            <TabsTrigger value="manual" className="flex items-center gap-2">
              <PenLine className="w-4 h-4" />
              Manual
            </TabsTrigger>
            <TabsTrigger value="import" className="flex items-center gap-2">
              <Upload className="w-4 h-4" />
              Import
            </TabsTrigger>
          </TabsList>

          {/* Grid View Tab */}
          <TabsContent value="grid" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Zgjidhni Klasën
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Drejtimi</label>
                    <Select value={selectedDepartment} onValueChange={(v) => {
                      setSelectedDepartment(v);
                      setSelectedClass('');
                    }}>
                      <SelectTrigger>
                        <SelectValue placeholder="Të gjitha drejtimet" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Të gjitha drejtimet</SelectItem>
                        {departments.map(dept => (
                          <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Klasa</label>
                    <Select value={selectedClass} onValueChange={setSelectedClass}>
                      <SelectTrigger>
                        <SelectValue placeholder="Zgjidhni klasën..." />
                      </SelectTrigger>
                      <SelectContent>
                        {filteredClasses.map(cls => (
                          <SelectItem key={cls.id} value={cls.id}>{cls.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {selectedClass && (
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Orari: {selectedClassName}</CardTitle>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleExport}>
                      <Download className="w-4 h-4 mr-2" />
                      Excel
                    </Button>
                    <Button variant="outline" size="sm" onClick={handlePrint}>
                      <Printer className="w-4 h-4 mr-2" />
                      Printo
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div id="schedule-grid-table">
                    <ScheduleGrid
                      classId={selectedClass}
                      className={selectedClassName}
                      entries={scheduleEntries}
                      profiles={profiles}
                      onUpdate={fetchScheduleEntries}
                    />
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

            {!selectedClass && (
              <Card>
                <CardContent className="py-12 text-center">
                  <Calendar className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">
                    Zgjidhni klasën për të parë dhe modifikuar orarin
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Manual Entry Tab */}
          <TabsContent value="manual">
            <ManualScheduleForm
              classes={classes}
              profiles={profiles}
              onScheduleUpdated={() => {
                if (selectedClass) fetchScheduleEntries();
              }}
            />
          </TabsContent>

          {/* Import Tab */}
          <TabsContent value="import">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="w-5 h-5" />
                  Importo Orarin nga Excel
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  Ngarkoni skedarin Excel me orarin e plotë të shkollës në formatin standard.
                  Sistemi do të njohë automatikisht klasat dhe do të importojë të gjitha orët.
                </p>
                <BulkScheduleImport 
                  classes={classes} 
                  onImportComplete={() => {
                    if (selectedClass) fetchScheduleEntries();
                  }} 
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default ScheduleManagement;
