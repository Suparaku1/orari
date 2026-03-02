import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface Class {
  id: string;
  name: string;
}

interface ScheduleEntry {
  id: string;
  day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';
  period: number;
  teacher_id: number | null;
  teacher_id_2: number | null;
  lesson_type: 'theory' | 'practice' | 'practice_split';
}

interface Profile {
  teacher_id: number;
  full_name: string;
}

const daysMap = {
  monday: 'E Hënë',
  tuesday: 'E Martë',
  wednesday: 'E Mërkurë',
  thursday: 'E Enjte',
  friday: 'E Premte',
};

const lessonTypeMap = {
  theory: 'Teorike',
  practice: 'Praktike',
  practice_split: 'Praktike e Ndarë',
};

const Schedule = () => {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [scheduleEntries, setScheduleEntries] = useState<ScheduleEntry[]>([]);
  const [profiles, setProfiles] = useState<Map<number, Profile>>(new Map());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedClass) {
      fetchSchedule();
    }
  }, [selectedClass]);

  const fetchData = async () => {
    try {
      // Fetch classes
      const { data: classesData, error: classesError } = await supabase
        .from('classes')
        .select('id, name')
        .order('name');

      if (classesError) throw classesError;

      // Fetch profiles
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('teacher_id, full_name');

      if (profilesError) throw profilesError;

      const profileMap = new Map<number, Profile>();
      profilesData?.forEach((profile) => {
        profileMap.set(profile.teacher_id, profile);
      });

      setClasses(classesData || []);
      setProfiles(profileMap);

      // Select first class by default
      if (classesData && classesData.length > 0) {
        setSelectedClass(classesData[0].id);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: 'Gabim',
        description: 'Nuk u arrit të ngarkohen të dhënat.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchSchedule = async () => {
    try {
      const { data, error } = await supabase
        .from('schedule_entries')
        .select('*')
        .eq('class_id', selectedClass);

      if (error) throw error;
      setScheduleEntries(data || []);
    } catch (error) {
      console.error('Error fetching schedule:', error);
      toast({
        title: 'Gabim',
        description: 'Nuk u arrit të ngarkohet orari.',
        variant: 'destructive',
      });
    }
  };

  const getEntryForDayAndPeriod = (day: string, period: number): ScheduleEntry | undefined => {
    return scheduleEntries.find((entry) => entry.day === day && entry.period === period);
  };

  const getTeacherName = (teacherId: number | null): string => {
    if (!teacherId) return '-';
    const profile = profiles.get(teacherId);
    return profile?.full_name || `Mësuesi #${teacherId}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-muted-foreground">Duke ngarkuar...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Orari Javor</h1>
            <p className="text-muted-foreground">Shiko orarin e klasave</p>
          </div>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Zgjedh Klasën</CardTitle>
            <CardDescription>Zgjidhni klasën për të parë orarin</CardDescription>
          </CardHeader>
          <CardContent>
            <Select value={selectedClass} onValueChange={setSelectedClass}>
              <SelectTrigger className="w-full md:w-[300px]">
                <SelectValue placeholder="Zgjidhni klasën" />
              </SelectTrigger>
              <SelectContent>
                {classes.map((cls) => (
                  <SelectItem key={cls.id} value={cls.id}>
                    {cls.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {selectedClass && (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="p-3 text-left font-semibold min-w-[80px]">Ora</th>
                      {Object.values(daysMap).map((day) => (
                        <th key={day} className="p-3 text-left font-semibold min-w-[180px]">
                          {day}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((period) => (
                      <tr key={period} className="border-b hover:bg-muted/30 transition-colors">
                        <td className="p-3 font-medium">{period}</td>
                        {Object.keys(daysMap).map((day) => {
                          const entry = getEntryForDayAndPeriod(day, period);
                          return (
                            <td key={day} className="p-3">
                              {entry ? (
                                <div className="space-y-1">
                                  <Badge variant="outline" className="mb-1">
                                    {lessonTypeMap[entry.lesson_type]}
                                  </Badge>
                                  <p className="text-sm font-medium">
                                    {getTeacherName(entry.teacher_id)}
                                  </p>
                                  {entry.lesson_type === 'practice_split' && entry.teacher_id_2 && (
                                    <p className="text-sm text-muted-foreground">
                                      {getTeacherName(entry.teacher_id_2)}
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Schedule;
