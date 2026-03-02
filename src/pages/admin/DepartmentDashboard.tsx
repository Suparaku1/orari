import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  Users, 
  Calendar, 
  Clock, 
  ArrowLeft, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  BarChart3,
  Eye,
  Mail,
  BookOpen,
  RefreshCw
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import Footer from '@/components/Footer';
import { format, startOfMonth, endOfMonth, startOfYear } from 'date-fns';
import { sq } from 'date-fns/locale';

interface DepartmentStats {
  totalTeachers: number;
  activeLeaves: number;
  pendingRequests: number;
  substitutionsThisMonth: number;
  coverageRate: number;
  teachersList: any[];
}

interface TeacherDetailedStats {
  teacher_id: number;
  full_name: string;
  email: string | null;
  department: string | null;
  total_leaves: number;
  approved_leaves: number;
  pending_leaves: number;
  rejected_leaves: number;
  total_substitutions_given: number;
  total_substitutions_received: number;
  schedule_hours: number;
  attendance_rate: number;
}

// Departamentet e paracaktuara (mund të zgjerohen)
const DEPARTMENTS = [
  { id: 'elektrike', name: 'Elektrikë' },
  { id: 'mekanike', name: 'Mekanikë' },
  { id: 'informatike', name: 'Informatikë' },
  { id: 'ndertim', name: 'Ndërtim' },
  { id: 'lende-te-pergjithshme', name: 'Lëndë të Përgjithshme' },
];

const DepartmentDashboard = () => {
  const { userRole } = useAuth();
  const navigate = useNavigate();
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [stats, setStats] = useState<DepartmentStats>({
    totalTeachers: 0,
    activeLeaves: 0,
    pendingRequests: 0,
    substitutionsThisMonth: 0,
    coverageRate: 0,
    teachersList: [],
  });
  const [loading, setLoading] = useState(true);
  const [leavesByTeacher, setLeavesByTeacher] = useState<any[]>([]);
  const [teacherDetailedStats, setTeacherDetailedStats] = useState<TeacherDetailedStats[]>([]);
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherDetailedStats | null>(null);
  const [showTeacherModal, setShowTeacherModal] = useState(false);

  useEffect(() => {
    if (userRole !== 'admin') {
      navigate('/dashboard');
      return;
    }
    fetchDepartmentStats();
  }, [userRole, selectedDepartment]);

  const fetchDepartmentStats = async () => {
    setLoading(true);
    try {
      const today = new Date();
      const monthStart = format(startOfMonth(today), 'yyyy-MM-dd');
      const monthEnd = format(endOfMonth(today), 'yyyy-MM-dd');
      const yearStart = format(startOfYear(today), 'yyyy-MM-dd');

      // Fetch all teachers
      const { data: teachers } = await supabase
        .from('profiles')
        .select('*')
        .order('teacher_id');

      // Fetch active leaves
      const { data: activeLeaves } = await supabase
        .from('leave_requests')
        .select('*, profiles!leave_requests_teacher_id_fkey(full_name, teacher_id)')
        .eq('status', 'approved')
        .lte('start_date', format(today, 'yyyy-MM-dd'))
        .gte('end_date', format(today, 'yyyy-MM-dd'));

      // Fetch pending requests
      const { data: pendingRequests } = await supabase
        .from('leave_requests')
        .select('*, profiles!leave_requests_teacher_id_fkey(full_name, teacher_id)')
        .eq('status', 'pending');

      // Fetch this month's substitutions
      const { data: substitutions } = await supabase
        .from('substitutions')
        .select('*')
        .gte('substitution_date', monthStart)
        .lte('substitution_date', monthEnd);

      // Fetch schedule entries for coverage calculation
      const { data: scheduleEntries } = await supabase
        .from('schedule_entries')
        .select('*');

      // Calculate coverage rate
      const totalSlots = scheduleEntries?.length || 0;
      const coveredSlots = scheduleEntries?.filter(e => e.teacher_id !== null).length || 0;
      const coverageRate = totalSlots > 0 ? Math.round((coveredSlots / totalSlots) * 100) : 100;

      // Fetch all leaves for the year for detailed teacher stats
      const { data: allLeaves } = await supabase
        .from('leave_requests')
        .select('*, profiles!leave_requests_teacher_id_fkey(full_name, teacher_id)')
        .gte('start_date', yearStart)
        .order('created_at', { ascending: false });

      // Fetch all substitutions for detailed stats
      const { data: allSubstitutions } = await supabase
        .from('substitutions')
        .select('*')
        .gte('substitution_date', yearStart);

      // Calculate detailed stats per teacher
      const detailedStats: TeacherDetailedStats[] = (teachers || []).map(teacher => {
        const teacherLeaves = (allLeaves || []).filter(l => l.teacher_id === teacher.teacher_id);
        const substitutionsGiven = (allSubstitutions || []).filter(s => s.original_teacher_id === teacher.teacher_id);
        const substitutionsReceived = (allSubstitutions || []).filter(s => s.substitute_teacher_id === teacher.teacher_id);
        const teacherSchedule = (scheduleEntries || []).filter(e => e.teacher_id === teacher.teacher_id);
        
        const totalWorkDays = 180; // Approximate school days
        const leaveDays = teacherLeaves.filter(l => l.status === 'approved').length;
        const attendanceRate = totalWorkDays > 0 ? Math.round(((totalWorkDays - leaveDays) / totalWorkDays) * 100) : 100;

        return {
          teacher_id: teacher.teacher_id,
          full_name: teacher.full_name || 'N/A',
          email: teacher.email,
          department: (teacher as any).department || 'Pa caktuar',
          total_leaves: teacherLeaves.length,
          approved_leaves: teacherLeaves.filter(l => l.status === 'approved').length,
          pending_leaves: teacherLeaves.filter(l => l.status === 'pending').length,
          rejected_leaves: teacherLeaves.filter(l => l.status === 'rejected').length,
          total_substitutions_given: substitutionsGiven.length,
          total_substitutions_received: substitutionsReceived.length,
          schedule_hours: teacherSchedule.length,
          attendance_rate: attendanceRate,
        };
      });

      setTeacherDetailedStats(detailedStats);

      // Calculate leaves by teacher for this month
      const leaveCountByTeacher = (allLeaves || [])
        .filter(l => l.start_date >= monthStart)
        .reduce((acc: any, leave: any) => {
          const teacherId = leave.teacher_id;
          if (!acc[teacherId]) {
            acc[teacherId] = {
              teacher_id: teacherId,
              full_name: leave.profiles?.full_name || 'N/A',
              total: 0,
              approved: 0,
              pending: 0,
              rejected: 0,
            };
          }
          acc[teacherId].total++;
          acc[teacherId][leave.status]++;
          return acc;
        }, {});

      setLeavesByTeacher(Object.values(leaveCountByTeacher));

      setStats({
        totalTeachers: teachers?.length || 0,
        activeLeaves: activeLeaves?.length || 0,
        pendingRequests: pendingRequests?.length || 0,
        substitutionsThisMonth: substitutions?.length || 0,
        coverageRate,
        teachersList: teachers || [],
      });
    } catch (error) {
      console.error('Error fetching department stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const openTeacherDetails = (teacher: TeacherDetailedStats) => {
    setSelectedTeacher(teacher);
    setShowTeacherModal(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-muted-foreground">Duke ngarkuar statistikat...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/20">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate('/admin')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Kthehu
            </Button>
            <h1 className="text-xl font-bold">Dashboard Departamentesh</h1>
          </div>

          <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Zgjidh Departamentin" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Të Gjitha Departamentet</SelectItem>
              {DEPARTMENTS.map(dept => (
                <SelectItem key={dept.id} value={dept.id}>
                  {dept.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </header>

      <main className="container py-8">
        {/* Overview Stats */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Mësues Gjithsej</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalTeachers}</div>
              <p className="text-xs text-muted-foreground">
                Staf aktiv
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Mungesë Sot</CardTitle>
              <Calendar className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-500">{stats.activeLeaves}</div>
              <p className="text-xs text-muted-foreground">
                Mësues me leje aktive
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Kërkesa në Pritje</CardTitle>
              <Clock className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-500">{stats.pendingRequests}</div>
              <p className="text-xs text-muted-foreground">
                Për tu aprovuar
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Zëvendësime Muaji</CardTitle>
              <TrendingUp className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-500">{stats.substitutionsThisMonth}</div>
              <p className="text-xs text-muted-foreground">
                {format(new Date(), 'MMMM yyyy', { locale: sq })}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Coverage Rate */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Mbulim i Orarit
            </CardTitle>
            <CardDescription>
              Përqindja e orëve të mbuluara me mësues
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Mbulimi</span>
                <span className="font-medium">{stats.coverageRate}%</span>
              </div>
              <Progress value={stats.coverageRate} className="h-3" />
              <p className="text-xs text-muted-foreground">
                {stats.coverageRate >= 90 ? (
                  <span className="text-green-600 flex items-center gap-1">
                    <CheckCircle className="h-3 w-3" /> Shkëlqyeshëm
                  </span>
                ) : stats.coverageRate >= 70 ? (
                  <span className="text-yellow-600 flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3" /> Nevojitet përmirësim
                  </span>
                ) : (
                  <span className="text-red-600 flex items-center gap-1">
                    <XCircle className="h-3 w-3" /> Kritike
                  </span>
                )}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Detailed Teacher Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Statistika të Detajuara për Mësuesit
            </CardTitle>
            <CardDescription>
              Kliko mbi një mësues për të parë të gjitha detajet
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-medium">ID</th>
                    <th className="text-left p-3 font-medium">Mësuesi</th>
                    <th className="text-center p-3 font-medium">Leje</th>
                    <th className="text-center p-3 font-medium">Zëvendësime Dhënë</th>
                    <th className="text-center p-3 font-medium">Zëvendësime Marrë</th>
                    <th className="text-center p-3 font-medium">Orë/Javë</th>
                    <th className="text-center p-3 font-medium">Prezencë</th>
                    <th className="text-center p-3 font-medium">Veprime</th>
                  </tr>
                </thead>
                <tbody>
                  {teacherDetailedStats.map((teacher) => (
                    <tr 
                      key={teacher.teacher_id} 
                      className="border-b hover:bg-accent/50 transition-colors cursor-pointer"
                      onClick={() => openTeacherDetails(teacher)}
                    >
                      <td className="p-3">{teacher.teacher_id}</td>
                      <td className="p-3">
                        <div>
                          <p className="font-medium">{teacher.full_name}</p>
                          <p className="text-xs text-muted-foreground">{teacher.department}</p>
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        <Badge variant={teacher.total_leaves > 5 ? "destructive" : "secondary"}>
                          {teacher.total_leaves}
                        </Badge>
                      </td>
                      <td className="p-3 text-center">{teacher.total_substitutions_given}</td>
                      <td className="p-3 text-center">{teacher.total_substitutions_received}</td>
                      <td className="p-3 text-center">{teacher.schedule_hours}</td>
                      <td className="p-3 text-center">
                        <span className={`font-medium ${
                          teacher.attendance_rate >= 95 ? 'text-green-600' :
                          teacher.attendance_rate >= 85 ? 'text-yellow-600' : 'text-red-600'
                        }`}>
                          {teacher.attendance_rate}%
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            openTeacherDetails(teacher);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Leave Stats by Teacher */}
        <Card>
          <CardHeader>
            <CardTitle>Statistika Lejesh sipas Mësuesit</CardTitle>
            <CardDescription>
              Këtë muaj: {format(new Date(), 'MMMM yyyy', { locale: sq })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {leavesByTeacher.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                Nuk ka të dhëna për këtë periudhë
              </p>
            ) : (
              <div className="space-y-4">
                {leavesByTeacher.map((teacher) => (
                  <div
                    key={teacher.teacher_id}
                    className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="font-medium text-primary">
                          {teacher.teacher_id}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium">{teacher.full_name}</p>
                        <p className="text-sm text-muted-foreground">
                          {teacher.total} kërkesa gjithsej
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {teacher.approved > 0 && (
                        <Badge variant="default" className="bg-green-500">
                          {teacher.approved} aprovuar
                        </Badge>
                      )}
                      {teacher.pending > 0 && (
                        <Badge variant="secondary">
                          {teacher.pending} në pritje
                        </Badge>
                      )}
                      {teacher.rejected > 0 && (
                        <Badge variant="destructive">
                          {teacher.rejected} refuzuar
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* Teacher Detail Modal */}
      <Dialog open={showTeacherModal} onOpenChange={setShowTeacherModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Detajet e Mësuesit
            </DialogTitle>
            <DialogDescription>
              Statistikat e plota për vitin akademik
            </DialogDescription>
          </DialogHeader>
          
          {selectedTeacher && (
            <div className="space-y-6">
              {/* Teacher Info */}
              <div className="flex items-center gap-4 p-4 bg-accent/50 rounded-lg">
                <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-2xl font-bold text-primary">
                    {selectedTeacher.teacher_id}
                  </span>
                </div>
                <div>
                  <h3 className="text-xl font-bold">{selectedTeacher.full_name}</h3>
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <Mail className="h-3 w-3" /> {selectedTeacher.email || 'Pa email'}
                  </p>
                  <Badge variant="outline" className="mt-1">{selectedTeacher.department}</Badge>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-lg border text-center">
                  <Calendar className="h-5 w-5 mx-auto mb-2 text-blue-500" />
                  <p className="text-2xl font-bold">{selectedTeacher.total_leaves}</p>
                  <p className="text-xs text-muted-foreground">Leje Gjithsej</p>
                </div>
                <div className="p-4 rounded-lg border text-center">
                  <CheckCircle className="h-5 w-5 mx-auto mb-2 text-green-500" />
                  <p className="text-2xl font-bold text-green-600">{selectedTeacher.approved_leaves}</p>
                  <p className="text-xs text-muted-foreground">Të Aprovuara</p>
                </div>
                <div className="p-4 rounded-lg border text-center">
                  <Clock className="h-5 w-5 mx-auto mb-2 text-yellow-500" />
                  <p className="text-2xl font-bold text-yellow-600">{selectedTeacher.pending_leaves}</p>
                  <p className="text-xs text-muted-foreground">Në Pritje</p>
                </div>
                <div className="p-4 rounded-lg border text-center">
                  <XCircle className="h-5 w-5 mx-auto mb-2 text-red-500" />
                  <p className="text-2xl font-bold text-red-600">{selectedTeacher.rejected_leaves}</p>
                  <p className="text-xs text-muted-foreground">Të Refuzuara</p>
                </div>
              </div>

              {/* Additional Stats */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border">
                  <div className="flex items-center gap-2 mb-2">
                    <RefreshCw className="h-4 w-4 text-orange-500" />
                    <span className="font-medium">Zëvendësime</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Dhënë (mungesa):</span>
                    <span className="font-medium">{selectedTeacher.total_substitutions_given}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Marrë (zëvendësues):</span>
                    <span className="font-medium">{selectedTeacher.total_substitutions_received}</span>
                  </div>
                </div>
                <div className="p-4 rounded-lg border">
                  <div className="flex items-center gap-2 mb-2">
                    <BookOpen className="h-4 w-4 text-blue-500" />
                    <span className="font-medium">Orari</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Orë në javë:</span>
                    <span className="font-medium">{selectedTeacher.schedule_hours}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Prezencë:</span>
                    <span className={`font-medium ${
                      selectedTeacher.attendance_rate >= 95 ? 'text-green-600' :
                      selectedTeacher.attendance_rate >= 85 ? 'text-yellow-600' : 'text-red-600'
                    }`}>
                      {selectedTeacher.attendance_rate}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Attendance Progress */}
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span>Shkalla e Prezencës</span>
                  <span className="font-medium">{selectedTeacher.attendance_rate}%</span>
                </div>
                <Progress value={selectedTeacher.attendance_rate} className="h-3" />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

export default DepartmentDashboard;
