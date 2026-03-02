import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, Legend } from 'recharts';
import { TrendingUp, Calendar, Users, FileCheck, ArrowUp, ArrowDown } from 'lucide-react';
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns';

interface MonthlyStats {
  month: string;
  leaves: number;
  approved: number;
  rejected: number;
  substitutions: number;
}

interface LeaveTypeStats {
  name: string;
  value: number;
  color: string;
}

const COLORS = ['hsl(217, 91%, 60%)', 'hsl(24, 95%, 53%)', 'hsl(160, 84%, 39%)', 'hsl(280, 84%, 60%)'];

const DashboardCharts = () => {
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStats[]>([]);
  const [leaveTypeStats, setLeaveTypeStats] = useState<LeaveTypeStats[]>([]);
  const [summaryStats, setSummaryStats] = useState({
    totalTeachers: 0,
    pendingLeaves: 0,
    approvedThisMonth: 0,
    substitutionsToday: 0,
    teachersTrend: 0,
    pendingTrend: 0,
    approvedTrend: 5,
    substitutionsTrend: -2,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllStats();
  }, []);

  const fetchAllStats = async () => {
    try {
      await Promise.all([
        fetchMonthlyStats(),
        fetchLeaveTypeStats(),
        fetchSummaryStats(),
      ]);
    } finally {
      setLoading(false);
    }
  };

  const fetchMonthlyStats = async () => {
    const stats: MonthlyStats[] = [];
    
    for (let i = 5; i >= 0; i--) {
      const date = subMonths(new Date(), i);
      const start = startOfMonth(date);
      const end = endOfMonth(date);
      const monthName = format(date, 'MMM');

      const [leavesResult, substitutionsResult] = await Promise.all([
        supabase
          .from('leave_requests')
          .select('status')
          .gte('created_at', start.toISOString())
          .lte('created_at', end.toISOString()),
        supabase
          .from('substitutions')
          .select('id')
          .gte('substitution_date', start.toISOString().split('T')[0])
          .lte('substitution_date', end.toISOString().split('T')[0]),
      ]);

      const leaves = leavesResult.data || [];
      const approved = leaves.filter(l => l.status === 'approved').length;
      const rejected = leaves.filter(l => l.status === 'rejected').length;

      stats.push({
        month: monthName,
        leaves: leaves.length,
        approved,
        rejected,
        substitutions: substitutionsResult.data?.length || 0,
      });
    }

    setMonthlyStats(stats);
  };

  const fetchLeaveTypeStats = async () => {
    const { data } = await supabase
      .from('leave_requests')
      .select('leave_type')
      .not('leave_type', 'is', null);

    if (!data) return;

    const typeCounts: Record<string, number> = {};
    data.forEach(leave => {
      const type = leave.leave_type || 'personal';
      typeCounts[type] = (typeCounts[type] || 0) + 1;
    });

    const typeLabels: Record<string, string> = {
      sick: 'Sëmundje',
      vacation: 'Pushim',
      personal: 'Personale',
      other: 'Tjetër',
    };

    const stats = Object.entries(typeCounts).map(([type, count], index) => ({
      name: typeLabels[type] || type,
      value: count,
      color: COLORS[index % COLORS.length],
    }));

    setLeaveTypeStats(stats);
  };

  const fetchSummaryStats = async () => {
    const today = new Date().toISOString().split('T')[0];
    const monthStart = startOfMonth(new Date()).toISOString();
    const monthEnd = endOfMonth(new Date()).toISOString();

    const [teachersResult, pendingResult, approvedResult, substitutionsResult] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('leave_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('leave_requests').select('id', { count: 'exact', head: true })
        .eq('status', 'approved')
        .gte('created_at', monthStart)
        .lte('created_at', monthEnd),
      supabase.from('substitutions').select('id', { count: 'exact', head: true }).eq('substitution_date', today),
    ]);

    setSummaryStats({
      totalTeachers: teachersResult.count || 0,
      pendingLeaves: pendingResult.count || 0,
      approvedThisMonth: approvedResult.count || 0,
      substitutionsToday: substitutionsResult.count || 0,
      teachersTrend: 2,
      pendingTrend: -3,
      approvedTrend: 5,
      substitutionsTrend: 0,
    });
  };

  const StatCard = ({ 
    title, 
    value, 
    icon: Icon, 
    trend, 
    gradient 
  }: { 
    title: string; 
    value: number; 
    icon: any; 
    trend?: number; 
    gradient: string;
  }) => (
    <Card className="relative overflow-hidden border-0 shadow-medium hover:shadow-large transition-all duration-300 hover:-translate-y-1">
      <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-5`} />
      <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${gradient} opacity-10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl`} />
      <CardContent className="p-6 relative">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold">{value}</span>
              {trend !== undefined && trend !== 0 && (
                <span className={`flex items-center text-sm font-medium ${trend > 0 ? 'text-success' : 'text-destructive'}`}>
                  {trend > 0 ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
                  {Math.abs(trend)}%
                </span>
              )}
            </div>
          </div>
          <div className={`p-3 rounded-2xl bg-gradient-to-br ${gradient} text-white shadow-lg`}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="overflow-hidden">
            <CardContent className="p-6">
              <div className="space-y-4 animate-pulse">
                <div className="h-4 w-24 bg-muted rounded" />
                <div className="h-10 w-16 bg-muted rounded" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Mësues Gjithsej"
          value={summaryStats.totalTeachers}
          icon={Users}
          trend={summaryStats.teachersTrend}
          gradient="from-primary to-blue-600"
        />
        <StatCard
          title="Leje në Pritje"
          value={summaryStats.pendingLeaves}
          icon={FileCheck}
          trend={summaryStats.pendingTrend}
          gradient="from-warning to-amber-600"
        />
        <StatCard
          title="Aprovuar Këtë Muaj"
          value={summaryStats.approvedThisMonth}
          icon={TrendingUp}
          trend={summaryStats.approvedTrend}
          gradient="from-success to-emerald-600"
        />
        <StatCard
          title="Zëvendësime Sot"
          value={summaryStats.substitutionsToday}
          icon={Calendar}
          gradient="from-accent to-orange-600"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Area Chart - Trends */}
        <Card className="border-0 shadow-medium overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />
          <CardHeader className="relative">
            <CardTitle className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-primary to-blue-600 text-white">
                <TrendingUp className="h-5 w-5" />
              </div>
              Trendet Mujore
            </CardTitle>
          </CardHeader>
          <CardContent className="relative">
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyStats}>
                  <defs>
                    <linearGradient id="colorLeaves" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(217, 91%, 60%)" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(217, 91%, 60%)" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorSubs" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(24, 95%, 53%)" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(24, 95%, 53%)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted/30" />
                  <XAxis dataKey="month" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '12px',
                      boxShadow: '0 10px 40px rgba(0,0,0,0.1)'
                    }} 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="leaves" 
                    stroke="hsl(217, 91%, 60%)" 
                    fillOpacity={1}
                    fill="url(#colorLeaves)"
                    strokeWidth={3}
                    name="Leje"
                  />
                  <Area 
                    type="monotone" 
                    dataKey="substitutions" 
                    stroke="hsl(24, 95%, 53%)" 
                    fillOpacity={1}
                    fill="url(#colorSubs)"
                    strokeWidth={3}
                    name="Zëvendësime"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Bar Chart - Status */}
        <Card className="border-0 shadow-medium overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-success/5 to-transparent" />
          <CardHeader className="relative">
            <CardTitle className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-success to-emerald-600 text-white">
                <Calendar className="h-5 w-5" />
              </div>
              Statusi i Lejeve
            </CardTitle>
          </CardHeader>
          <CardContent className="relative">
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyStats}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted/30" />
                  <XAxis dataKey="month" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '12px',
                      boxShadow: '0 10px 40px rgba(0,0,0,0.1)'
                    }} 
                  />
                  <Legend />
                  <Bar dataKey="approved" fill="hsl(160, 84%, 39%)" name="Aprovuar" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="rejected" fill="hsl(0, 72%, 51%)" name="Refuzuar" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Pie Chart - Leave Types */}
        <Card className="border-0 shadow-medium overflow-hidden lg:col-span-2">
          <div className="absolute inset-0 bg-gradient-to-br from-accent/5 to-transparent" />
          <CardHeader className="relative">
            <CardTitle className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-accent to-orange-600 text-white">
                <FileCheck className="h-5 w-5" />
              </div>
              Llojet e Lejeve
            </CardTitle>
          </CardHeader>
          <CardContent className="relative">
            <div className="h-[300px] flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={leaveTypeStats}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {leaveTypeStats.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '12px',
                      boxShadow: '0 10px 40px rgba(0,0,0,0.1)'
                    }} 
                  />
                  <Legend 
                    layout="vertical" 
                    align="right" 
                    verticalAlign="middle"
                    formatter={(value, entry: any) => (
                      <span className="text-sm font-medium">{value}</span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DashboardCharts;
