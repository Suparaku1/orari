import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/integrations/supabase/client';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell, LineChart, Line
} from 'recharts';
import { FileSpreadsheet, Calendar, TrendingUp, Users, UserCheck, Clock, Printer } from 'lucide-react';
import { format, startOfMonth, endOfMonth, subMonths, eachWeekOfInterval, startOfWeek, endOfWeek } from 'date-fns';
import { sq } from 'date-fns/locale';
import * as XLSX from 'xlsx';
import { exportToPDF } from '@/lib/pdfExport';

interface SubstitutionStats {
  totalSubstitutions: number;
  confirmed: number;
  pending: number;
  cancelled: number;
  rejected: number;
}

interface TeacherWorkload {
  teacherId: number;
  fullName: string;
  department: string;
  regularPeriods: number;
  substitutionsDone: number;
  totalWorkload: number;
  leaveDays: number;
}

interface WeeklyTrend {
  week: string;
  substitutions: number;
  confirmed: number;
}

const COLORS = ['hsl(var(--success))', 'hsl(var(--warning))', 'hsl(var(--destructive))', 'hsl(var(--muted))'];

const SubstitutionMonthlyReport = () => {
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [stats, setStats] = useState<SubstitutionStats | null>(null);
  const [teacherWorkloads, setTeacherWorkloads] = useState<TeacherWorkload[]>([]);
  const [weeklyTrends, setWeeklyTrends] = useState<WeeklyTrend[]>([]);
  const [loading, setLoading] = useState(true);

  const months = Array.from({ length: 12 }, (_, i) => {
    const date = subMonths(new Date(), i);
    return {
      value: format(date, 'yyyy-MM'),
      label: format(date, 'MMMM yyyy', { locale: sq }),
    };
  });

  useEffect(() => {
    fetchData();
  }, [selectedMonth]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [year, month] = selectedMonth.split('-').map(Number);
      const startDate = startOfMonth(new Date(year, month - 1));
      const endDate = endOfMonth(new Date(year, month - 1));

      const [substitutionsResult, profilesResult, scheduleResult, leavesResult] = await Promise.all([
        supabase
          .from('substitutions')
          .select('*')
          .gte('substitution_date', startDate.toISOString().split('T')[0])
          .lte('substitution_date', endDate.toISOString().split('T')[0]),
        supabase.from('profiles').select('*'),
        supabase.from('schedule_entries').select('*'),
        supabase
          .from('leave_requests')
          .select('*')
          .gte('start_date', startDate.toISOString().split('T')[0])
          .lte('start_date', endDate.toISOString().split('T')[0])
          .eq('status', 'approved'),
      ]);

      const substitutions = substitutionsResult.data || [];
      const profiles = profilesResult.data || [];
      const scheduleEntries = scheduleResult.data || [];
      const leaves = leavesResult.data || [];

      // Calculate stats
      const statsData: SubstitutionStats = {
        totalSubstitutions: substitutions.length,
        confirmed: substitutions.filter(s => s.status === 'confirmed').length,
        pending: substitutions.filter(s => s.status === 'pending').length,
        cancelled: substitutions.filter(s => s.status === 'cancelled').length,
        rejected: substitutions.filter(s => s.status === 'rejected').length,
      };
      setStats(statsData);

      // Calculate teacher workloads
      const workloads: TeacherWorkload[] = profiles.map(profile => {
        const regularPeriods = scheduleEntries.filter(
          e => e.teacher_id === profile.teacher_id || e.teacher_id_2 === profile.teacher_id
        ).length;
        
        const substitutionsDone = substitutions.filter(
          s => s.substitute_teacher_id === profile.teacher_id && s.status === 'confirmed'
        ).length;

        const teacherLeaves = leaves.filter(l => l.teacher_id === profile.teacher_id);
        const leaveDays = teacherLeaves.reduce((total, leave) => {
          const start = new Date(leave.start_date);
          const end = new Date(leave.end_date);
          const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
          return total + days;
        }, 0);

        return {
          teacherId: profile.teacher_id,
          fullName: profile.full_name,
          department: profile.department || 'Pa departament',
          regularPeriods,
          substitutionsDone,
          totalWorkload: regularPeriods + substitutionsDone,
          leaveDays,
        };
      });

      setTeacherWorkloads(workloads.sort((a, b) => b.substitutionsDone - a.substitutionsDone));

      // Calculate weekly trends
      const weeks = eachWeekOfInterval({ start: startDate, end: endDate }, { weekStartsOn: 1 });
      const trends: WeeklyTrend[] = weeks.map(weekStart => {
        const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
        const weekSubs = substitutions.filter(s => {
          const subDate = new Date(s.substitution_date);
          return subDate >= weekStart && subDate <= weekEnd;
        });
        
        return {
          week: `Java ${format(weekStart, 'dd/MM')}`,
          substitutions: weekSubs.length,
          confirmed: weekSubs.filter(s => s.status === 'confirmed').length,
        };
      });
      setWeeklyTrends(trends);

    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = () => {
    const wb = XLSX.utils.book_new();

    // Summary sheet
    const summaryData = [
      { 'Metrika': 'Zëvendësime Gjithsej', 'Vlera': stats?.totalSubstitutions || 0 },
      { 'Metrika': 'Konfirmuar', 'Vlera': stats?.confirmed || 0 },
      { 'Metrika': 'Në Pritje', 'Vlera': stats?.pending || 0 },
      { 'Metrika': 'Anuluar', 'Vlera': stats?.cancelled || 0 },
      { 'Metrika': 'Refuzuar', 'Vlera': stats?.rejected || 0 },
    ];
    const summarySheet = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, summarySheet, 'Përmbledhje');

    // Teacher workloads sheet
    const workloadData = teacherWorkloads.map(t => ({
      'ID': t.teacherId,
      'Emri': t.fullName,
      'Departamenti': t.department,
      'Orë Javore': t.regularPeriods,
      'Zëvendësime': t.substitutionsDone,
      'Ngarkesa Totale': t.totalWorkload,
      'Ditë Leje': t.leaveDays,
    }));
    const workloadSheet = XLSX.utils.json_to_sheet(workloadData);
    XLSX.utils.book_append_sheet(wb, workloadSheet, 'Ngarkesa Mësuesve');

    // Weekly trends sheet
    const trendsData = weeklyTrends.map(w => ({
      'Java': w.week,
      'Zëvendësime': w.substitutions,
      'Konfirmuar': w.confirmed,
    }));
    const trendsSheet = XLSX.utils.json_to_sheet(trendsData);
    XLSX.utils.book_append_sheet(wb, trendsSheet, 'Trendi Javor');

    XLSX.writeFile(wb, `raport-zevendesime-${selectedMonth}.xlsx`);
  };

  const exportToPDFReport = () => {
    const pieData = [
      { name: 'Konfirmuar', value: stats?.confirmed || 0 },
      { name: 'Në Pritje', value: stats?.pending || 0 },
      { name: 'Anuluar', value: stats?.cancelled || 0 },
    ];

    const content = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-value">${stats?.totalSubstitutions || 0}</div>
          <div class="stat-label">Zëvendësime Gjithsej</div>
        </div>
        <div class="stat-card">
          <div class="stat-value" style="color: #059669;">${stats?.confirmed || 0}</div>
          <div class="stat-label">Konfirmuar</div>
        </div>
        <div class="stat-card">
          <div class="stat-value" style="color: #d97706;">${stats?.pending || 0}</div>
          <div class="stat-label">Në Pritje</div>
        </div>
        <div class="stat-card">
          <div class="stat-value" style="color: #dc2626;">${stats?.cancelled || 0}</div>
          <div class="stat-label">Anuluar</div>
        </div>
      </div>
      
      <h3 style="margin-top: 30px; margin-bottom: 15px;">Ngarkesa e Mësuesve</h3>
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Emri</th>
            <th>Departamenti</th>
            <th>Orë Javore</th>
            <th>Zëvendësime</th>
            <th>Ditë Leje</th>
          </tr>
        </thead>
        <tbody>
          ${teacherWorkloads.slice(0, 20).map(t => `
            <tr>
              <td>${t.teacherId}</td>
              <td>${t.fullName}</td>
              <td>${t.department}</td>
              <td>${t.regularPeriods}</td>
              <td><span class="badge badge-info">${t.substitutionsDone}</span></td>
              <td>${t.leaveDays}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;

    exportToPDF(content, {
      title: 'Raporti Mujor i Zëvendësimeve',
      subtitle: format(new Date(selectedMonth + '-01'), 'MMMM yyyy', { locale: sq }),
      orientation: 'landscape',
    });
  };

  const pieData = stats ? [
    { name: 'Konfirmuar', value: stats.confirmed },
    { name: 'Në Pritje', value: stats.pending },
    { name: 'Anuluar', value: stats.cancelled },
    { name: 'Refuzuar', value: stats.rejected },
  ].filter(d => d.value > 0) : [];

  const maxWorkload = Math.max(...teacherWorkloads.map(t => t.totalWorkload), 1);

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
        <div className="flex gap-2">
          <Button onClick={exportToPDFReport} variant="outline" className="gap-2">
            <Printer className="h-4 w-4" />
            Printo PDF
          </Button>
          <Button onClick={exportToExcel} className="gap-2">
            <FileSpreadsheet className="h-4 w-4" />
            Eksporto Excel
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <Card>
              <CardContent className="p-4 text-center">
                <UserCheck className="h-8 w-8 mx-auto mb-2 text-primary" />
                <p className="text-2xl font-bold">{stats?.totalSubstitutions || 0}</p>
                <p className="text-sm text-muted-foreground">Gjithsej</p>
              </CardContent>
            </Card>
            <Card className="border-success/50">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-success">{stats?.confirmed || 0}</p>
                <p className="text-sm text-muted-foreground">Konfirmuar</p>
              </CardContent>
            </Card>
            <Card className="border-warning/50">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-warning">{stats?.pending || 0}</p>
                <p className="text-sm text-muted-foreground">Në Pritje</p>
              </CardContent>
            </Card>
            <Card className="border-destructive/50">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-destructive">{stats?.cancelled || 0}</p>
                <p className="text-sm text-muted-foreground">Anuluar</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-muted-foreground">{stats?.rejected || 0}</p>
                <p className="text-sm text-muted-foreground">Refuzuar</p>
              </CardContent>
            </Card>
          </div>

          {/* Charts Row */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Pie Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Shpërndarja e Statusit
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[250px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {pieData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Weekly Trend */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Trendi Javor
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[250px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={weeklyTrends}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="week" className="text-xs" />
                      <YAxis className="text-xs" />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }} 
                      />
                      <Line 
                        type="monotone" 
                        dataKey="substitutions" 
                        stroke="hsl(var(--primary))" 
                        strokeWidth={2}
                        name="Zëvendësime"
                      />
                      <Line 
                        type="monotone" 
                        dataKey="confirmed" 
                        stroke="hsl(var(--success))" 
                        strokeWidth={2}
                        name="Konfirmuar"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Teacher Workload Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Ngarkesa e Mësuesve (Top 15)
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
                      <TableHead className="text-center">Orë/Javë</TableHead>
                      <TableHead className="text-center">Zëvendësime</TableHead>
                      <TableHead className="text-center">Ditë Leje</TableHead>
                      <TableHead className="w-[200px]">Ngarkesa</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {teacherWorkloads.slice(0, 15).map((teacher) => (
                      <TableRow key={teacher.teacherId}>
                        <TableCell>{teacher.teacherId}</TableCell>
                        <TableCell className="font-medium">{teacher.fullName}</TableCell>
                        <TableCell>{teacher.department}</TableCell>
                        <TableCell className="text-center">{teacher.regularPeriods}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant={teacher.substitutionsDone > 0 ? "default" : "secondary"}>
                            {teacher.substitutionsDone}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant={teacher.leaveDays > 0 ? "outline" : "secondary"}>
                            {teacher.leaveDays}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress 
                              value={(teacher.totalWorkload / maxWorkload) * 100} 
                              className="h-2"
                            />
                            <span className="text-sm text-muted-foreground w-8">
                              {teacher.totalWorkload}
                            </span>
                          </div>
                        </TableCell>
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

export default SubstitutionMonthlyReport;
