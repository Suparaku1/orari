import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar, Clock, FileText, Users } from 'lucide-react';
import { differenceInDays } from 'date-fns';

interface LeaveRequest {
  id: string;
  start_date: string;
  end_date: string;
  start_period: number | null;
  end_period: number | null;
  status: 'pending' | 'approved' | 'rejected';
}

export const AdminStats = () => {
  const [stats, setStats] = useState({
    pendingRequests: 0,
    activeLeaves: 0,
    totalSubstitutionHours: 0,
    totalTeachers: 0,
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const calculateSubstitutionHours = (leave: LeaveRequest): number => {
    const startDate = new Date(leave.start_date);
    const endDate = new Date(leave.end_date);
    const days = differenceInDays(endDate, startDate) + 1;

    if (leave.start_period && leave.end_period) {
      if (days === 1) {
        return leave.end_period - leave.start_period + 1;
      } else {
        return days * 8;
      }
    }

    return days * 8;
  };

  const fetchStats = async () => {
    try {
      // Fetch pending requests count
      const { count: pendingCount } = await supabase
        .from('leave_requests')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');

      // Fetch active leaves (approved and current/future)
      const today = new Date().toISOString().split('T')[0];
      const { data: activeLeaves } = await supabase
        .from('leave_requests')
        .select('*')
        .eq('status', 'approved')
        .gte('end_date', today);

      // Calculate total substitution hours
      let totalHours = 0;
      if (activeLeaves) {
        activeLeaves.forEach((leave) => {
          totalHours += calculateSubstitutionHours(leave);
        });
      }

      // Fetch total teachers
      const { count: teachersCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      setStats({
        pendingRequests: pendingCount || 0,
        activeLeaves: activeLeaves?.length || 0,
        totalSubstitutionHours: totalHours,
        totalTeachers: teachersCount || 0,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Kërkesa në Pritje</CardTitle>
          <FileText className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.pendingRequests}</div>
          <p className="text-xs text-muted-foreground">Kërkesa për leje që duhen shqyrtuar</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Leje Aktive</CardTitle>
          <Calendar className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.activeLeaves}</div>
          <p className="text-xs text-muted-foreground">Leje të aprovuara aktive/të ardhshme</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Orë Zëvendësimi</CardTitle>
          <Clock className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.totalSubstitutionHours}</div>
          <p className="text-xs text-muted-foreground">Totali i orëve të nevojshme për zëvendësim</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Mësues Totalë</CardTitle>
          <Users className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.totalTeachers}</div>
          <p className="text-xs text-muted-foreground">Numri i mësuesve në sistem</p>
        </CardContent>
      </Card>
    </div>
  );
};
