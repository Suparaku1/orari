import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { Clock, Download, RefreshCw } from 'lucide-react';
import * as XLSX from 'xlsx';

interface TeacherHours {
  teacher_id: number;
  full_name: string;
  department?: string;
  total_periods: number;
  theory_periods: number;
  practice_periods: number;
  classes_count: number;
}

const TeacherHoursReport = () => {
  const [teacherHours, setTeacherHours] = useState<TeacherHours[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTeacherHours();
  }, []);

  const fetchTeacherHours = async () => {
    setLoading(true);

    // Get all teachers with their profiles
    const { data: profiles } = await supabase
      .from('profiles')
      .select('teacher_id, full_name, department');

    if (!profiles) {
      setLoading(false);
      return;
    }

    // Get all schedule entries
    const { data: entries } = await supabase
      .from('schedule_entries')
      .select('teacher_id, teacher_id_2, lesson_type, class_id');

    if (!entries) {
      setLoading(false);
      return;
    }

    // Calculate hours per teacher
    const hoursMap = new Map<number, {
      total: number;
      theory: number;
      practice: number;
      classes: Set<string>;
    }>();

    entries.forEach(entry => {
      const teachers = [entry.teacher_id, entry.teacher_id_2].filter(Boolean) as number[];
      
      teachers.forEach(teacherId => {
        if (!hoursMap.has(teacherId)) {
          hoursMap.set(teacherId, { total: 0, theory: 0, practice: 0, classes: new Set() });
        }
        const stats = hoursMap.get(teacherId)!;
        stats.total++;
        if (entry.lesson_type === 'theory') {
          stats.theory++;
        } else {
          stats.practice++;
        }
        if (entry.class_id) {
          stats.classes.add(entry.class_id);
        }
      });
    });

    // Combine with profiles
    const result: TeacherHours[] = profiles.map(profile => {
      const hours = hoursMap.get(profile.teacher_id) || { total: 0, theory: 0, practice: 0, classes: new Set() };
      return {
        teacher_id: profile.teacher_id,
        full_name: profile.full_name,
        department: profile.department ?? undefined,
        total_periods: hours.total,
        theory_periods: hours.theory,
        practice_periods: hours.practice,
        classes_count: hours.classes.size,
      };
    }).sort((a, b) => b.total_periods - a.total_periods);

    setTeacherHours(result);
    setLoading(false);
  };

  const exportToExcel = () => {
    const exportData = teacherHours.map(t => ({
      'ID': t.teacher_id,
      'Emri': t.full_name,
      'Departamenti': t.department || '-',
      'Orë Totale': t.total_periods,
      'Orë Teori': t.theory_periods,
      'Orë Praktikë': t.practice_periods,
      'Numri i Klasave': t.classes_count,
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(exportData);
    XLSX.utils.book_append_sheet(wb, ws, 'Orët e Mësuesve');
    XLSX.writeFile(wb, `ore_mesuesve_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const getLoadStatus = (hours: number) => {
    if (hours > 35) return { label: 'Mbingarkuar', variant: 'destructive' as const };
    if (hours >= 25) return { label: 'Normal', variant: 'secondary' as const };
    if (hours >= 15) return { label: 'Mesatar', variant: 'outline' as const };
    return { label: 'Pak', variant: 'outline' as const };
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Clock className="w-5 h-5" />
          Raporti i Orëve të Mësuesve
        </CardTitle>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchTeacherHours}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Rifresko
          </Button>
          <Button size="sm" onClick={exportToExcel}>
            <Download className="w-4 h-4 mr-2" />
            Eksporto
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-center py-8 text-muted-foreground">Duke ngarkuar...</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Mësuesi</TableHead>
                <TableHead>Departamenti</TableHead>
                <TableHead className="text-center">Orë/Javë</TableHead>
                <TableHead className="text-center">Teori</TableHead>
                <TableHead className="text-center">Praktikë</TableHead>
                <TableHead className="text-center">Klasa</TableHead>
                <TableHead className="text-center">Ngarkesa</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {teacherHours.map((teacher) => {
                const status = getLoadStatus(teacher.total_periods);
                return (
                  <TableRow key={teacher.teacher_id}>
                    <TableCell>{teacher.teacher_id}</TableCell>
                    <TableCell className="font-medium">{teacher.full_name}</TableCell>
                    <TableCell>{teacher.department || '-'}</TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{teacher.total_periods}</span>
                        <Progress 
                          value={Math.min((teacher.total_periods / 40) * 100, 100)} 
                          className="w-16 h-2"
                        />
                      </div>
                    </TableCell>
                    <TableCell className="text-center">{teacher.theory_periods}</TableCell>
                    <TableCell className="text-center">{teacher.practice_periods}</TableCell>
                    <TableCell className="text-center">{teacher.classes_count}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

export default TeacherHoursReport;
