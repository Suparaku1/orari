import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Download, FileSpreadsheet, Calendar, TrendingUp, Users, Clock } from 'lucide-react';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import * as XLSX from 'xlsx';

interface DepartmentStats {
  department: string;
  totalLeaves: number;
  approved: number;
  rejected: number;
  pending: number;
  substitutions: number;
  teacherCount: number;
}

interface TeacherMonthlyStats {
  teacherId: number;
  fullName: string;
  department: string;
  totalLeaves: number;
  approvedLeaves: number;
  substitutionsDone: number;
  totalPeriods: number;
}

const MonthlyStatsReport = () => {
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [departmentStats, setDepartmentStats] = useState<DepartmentStats[]>([]);
  const [teacherStats, setTeacherStats] = useState<TeacherMonthlyStats[]>([]);
  const [loading, setLoading] = useState(true);

  const months = Array.from({ length: 12 }, (_, i) => {
    const date = subMonths(new Date(), i);
    return {
      value: format(date, 'yyyy-MM'),
      label: format(date, 'MMMM yyyy'),
    };
  });

  useEffect(() => {
    fetchStats();
  }, [selectedMonth]);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const [year, month] = selectedMonth.split('-').map(Number);
      const startDate = startOfMonth(new Date(year, month - 1));
      const endDate = endOfMonth(new Date(year, month - 1));

      // Fetch all relevant data
      const [leavesResult, substitutionsResult, profilesResult, scheduleResult] = await Promise.all([
        supabase
          .from('leave_requests')
          .select('*')
          .gte('start_date', startDate.toISOString().split('T')[0])
          .lte('start_date', endDate.toISOString().split('T')[0]),
        supabase
          .from('substitutions')
          .select('*')
          .gte('substitution_date', startDate.toISOString().split('T')[0])
          .lte('substitution_date', endDate.toISOString().split('T')[0]),
        supabase.from('profiles').select('*'),
        supabase.from('schedule_entries').select('*'),
      ]);

      const leaves = leavesResult.data || [];
      const substitutions = substitutionsResult.data || [];
      const profiles = profilesResult.data || [];
      const scheduleEntries = scheduleResult.data || [];

      // Calculate department stats
      const deptMap = new Map<string, DepartmentStats>();
      
      profiles.forEach(profile => {
        const dept = profile.department || 'Pa departament';
        if (!deptMap.has(dept)) {
          deptMap.set(dept, {
            department: dept,
            totalLeaves: 0,
            approved: 0,
            rejected: 0,
            pending: 0,
            substitutions: 0,
            teacherCount: 0,
          });
        }
        deptMap.get(dept)!.teacherCount++;
      });

      leaves.forEach(leave => {
        const profile = profiles.find(p => p.teacher_id === leave.teacher_id);
        const dept = profile?.department || 'Pa departament';
        const stats = deptMap.get(dept);
        if (stats) {
          stats.totalLeaves++;
          if (leave.status === 'approved') stats.approved++;
          else if (leave.status === 'rejected') stats.rejected++;
          else stats.pending++;
        }
      });

      substitutions.forEach(sub => {
        const profile = profiles.find(p => p.teacher_id === sub.substitute_teacher_id);
        const dept = profile?.department || 'Pa departament';
        const stats = deptMap.get(dept);
        if (stats) stats.substitutions++;
      });

      setDepartmentStats(Array.from(deptMap.values()));

      // Calculate teacher stats
      const teacherStatsData: TeacherMonthlyStats[] = profiles.map(profile => {
        const teacherLeaves = leaves.filter(l => l.teacher_id === profile.teacher_id);
        const teacherSubstitutions = substitutions.filter(s => s.substitute_teacher_id === profile.teacher_id);
        const teacherPeriods = scheduleEntries.filter(
          e => e.teacher_id === profile.teacher_id || e.teacher_id_2 === profile.teacher_id
        );

        return {
          teacherId: profile.teacher_id,
          fullName: profile.full_name,
          department: profile.department || 'Pa departament',
          totalLeaves: teacherLeaves.length,
          approvedLeaves: teacherLeaves.filter(l => l.status === 'approved').length,
          substitutionsDone: teacherSubstitutions.filter(s => s.status === 'confirmed').length,
          totalPeriods: teacherPeriods.length,
        };
      });

      setTeacherStats(teacherStatsData);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = () => {
    const wb = XLSX.utils.book_new();

    // Department stats sheet
    const deptData = departmentStats.map(d => ({
      'Departamenti': d.department,
      'Numri Mësuesve': d.teacherCount,
      'Leje Gjithsej': d.totalLeaves,
      'Aprovuar': d.approved,
      'Refuzuar': d.rejected,
      'Në Pritje': d.pending,
      'Zëvendësime': d.substitutions,
    }));
    const deptSheet = XLSX.utils.json_to_sheet(deptData);
    XLSX.utils.book_append_sheet(wb, deptSheet, 'Departamentet');

    // Teacher stats sheet
    const teacherData = teacherStats.map(t => ({
      'ID': t.teacherId,
      'Emri': t.fullName,
      'Departamenti': t.department,
      'Leje Gjithsej': t.totalLeaves,
      'Leje Aprovuar': t.approvedLeaves,
      'Zëvendësime': t.substitutionsDone,
      'Orë Javore': t.totalPeriods,
    }));
    const teacherSheet = XLSX.utils.json_to_sheet(teacherData);
    XLSX.utils.book_append_sheet(wb, teacherSheet, 'Mësuesit');

    XLSX.writeFile(wb, `raport-mujor-${selectedMonth}.xlsx`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-primary" />
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {months.map(month => (
                <SelectItem key={month.value} value={month.value}>
                  {month.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={exportToExcel} className="gap-2">
          <FileSpreadsheet className="h-4 w-4" />
          Eksporto në Excel
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : (
        <>
          {/* Department Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Statistika sipas Departamentit
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={departmentStats}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="department" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                      }}
                    />
                    <Legend />
                    <Bar dataKey="approved" fill="hsl(var(--success))" name="Aprovuar" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="rejected" fill="hsl(var(--destructive))" name="Refuzuar" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="substitutions" fill="hsl(var(--primary))" name="Zëvendësime" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Department Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Përmbledhje Departamentesh
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Departamenti</TableHead>
                    <TableHead className="text-center">Mësues</TableHead>
                    <TableHead className="text-center">Leje</TableHead>
                    <TableHead className="text-center">Aprovuar</TableHead>
                    <TableHead className="text-center">Refuzuar</TableHead>
                    <TableHead className="text-center">Pritje</TableHead>
                    <TableHead className="text-center">Zëvendësime</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {departmentStats.map((dept, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{dept.department}</TableCell>
                      <TableCell className="text-center">{dept.teacherCount}</TableCell>
                      <TableCell className="text-center">{dept.totalLeaves}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant="default" className="bg-success">{dept.approved}</Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="destructive">{dept.rejected}</Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="secondary">{dept.pending}</Badge>
                      </TableCell>
                      <TableCell className="text-center">{dept.substitutions}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Teacher Stats Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Statistika Mësuesve
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Emri</TableHead>
                      <TableHead>Departamenti</TableHead>
                      <TableHead className="text-center">Leje</TableHead>
                      <TableHead className="text-center">Aprovuar</TableHead>
                      <TableHead className="text-center">Zëvendësime</TableHead>
                      <TableHead className="text-center">Orë/Javë</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {teacherStats.slice(0, 20).map((teacher) => (
                      <TableRow key={teacher.teacherId}>
                        <TableCell>{teacher.teacherId}</TableCell>
                        <TableCell className="font-medium">{teacher.fullName}</TableCell>
                        <TableCell>{teacher.department}</TableCell>
                        <TableCell className="text-center">{teacher.totalLeaves}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant="default" className="bg-success">{teacher.approvedLeaves}</Badge>
                        </TableCell>
                        <TableCell className="text-center">{teacher.substitutionsDone}</TableCell>
                        <TableCell className="text-center">{teacher.totalPeriods}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default MonthlyStatsReport;
