import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Users, Calendar, FileText, TrendingUp, Clock, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import Footer from "@/components/Footer";

interface LeaveStats {
  pending: number;
  approved: number;
  rejected: number;
  total: number;
}

interface MonthlyData {
  month: string;
  requests: number;
}

const Analytics = () => {
  const navigate = useNavigate();
  const { userRole } = useAuth();
  const [leaveStats, setLeaveStats] = useState<LeaveStats>({ pending: 0, approved: 0, rejected: 0, total: 0 });
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [teacherCount, setTeacherCount] = useState(0);
  const [classCount, setClassCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userRole !== "admin") {
      navigate("/dashboard");
      return;
    }
    fetchAnalytics();
  }, [userRole, navigate]);

  const fetchAnalytics = async () => {
    try {
      // Fetch leave statistics
      const { data: leaves } = await supabase.from("leave_requests").select("status, created_at");
      
      if (leaves) {
        const stats = {
          pending: leaves.filter(l => l.status === "pending").length,
          approved: leaves.filter(l => l.status === "approved").length,
          rejected: leaves.filter(l => l.status === "rejected").length,
          total: leaves.length,
        };
        setLeaveStats(stats);

        // Calculate monthly data
        const monthNames = ["Jan", "Shk", "Mar", "Pri", "Maj", "Qer", "Kor", "Gus", "Sht", "Tet", "Nën", "Dhj"];
        const monthlyMap = new Map<string, number>();
        
        leaves.forEach(leave => {
          const date = new Date(leave.created_at);
          const monthKey = monthNames[date.getMonth()];
          monthlyMap.set(monthKey, (monthlyMap.get(monthKey) || 0) + 1);
        });

        const monthly = monthNames.slice(0, new Date().getMonth() + 1).map(month => ({
          month,
          requests: monthlyMap.get(month) || 0,
        }));
        setMonthlyData(monthly);
      }

      // Fetch teacher count
      const { count: teachers } = await supabase.from("profiles").select("*", { count: "exact", head: true });
      setTeacherCount(teachers || 0);

      // Fetch class count
      const { count: classes } = await supabase.from("classes").select("*", { count: "exact", head: true });
      setClassCount(classes || 0);

    } catch (error) {
      console.error("Error fetching analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  const pieData = [
    { name: "Aprovuara", value: leaveStats.approved, color: "hsl(142, 76%, 36%)" },
    { name: "Në pritje", value: leaveStats.pending, color: "hsl(38, 92%, 50%)" },
    { name: "Refuzuara", value: leaveStats.rejected, color: "hsl(0, 84%, 60%)" },
  ].filter(d => d.value > 0);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Duke ngarkuar...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="flex-1 container mx-auto p-4 md:p-8 max-w-7xl">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate("/admin")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Analitika</h1>
            <p className="text-muted-foreground">Statistika dhe trendet e sistemit</p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Mësues Totalë</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{teacherCount}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Klasa Totale</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{classCount}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Aprovuara</CardTitle>
              <CheckCircle className="h-4 w-4 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-success">{leaveStats.approved}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Në Pritje</CardTitle>
              <Clock className="h-4 w-4 text-warning" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-warning">{leaveStats.pending}</div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Trendet e Lejeve (2024)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="requests" stroke="hsl(220, 90%, 56%)" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Statusi i Lejeve
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                Përmbledhje
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="p-4 bg-success/10 rounded-lg">
                  <p className="text-sm text-muted-foreground">Shkalla e Aprovimit</p>
                  <p className="text-2xl font-bold text-success">
                    {leaveStats.total > 0 ? ((leaveStats.approved / leaveStats.total) * 100).toFixed(1) : 0}%
                  </p>
                </div>
                <div className="p-4 bg-warning/10 rounded-lg">
                  <p className="text-sm text-muted-foreground">Në Pritje</p>
                  <p className="text-2xl font-bold text-warning">
                    {leaveStats.pending} kërkesa
                  </p>
                </div>
                <div className="p-4 bg-destructive/10 rounded-lg">
                  <p className="text-sm text-muted-foreground">Shkalla e Refuzimit</p>
                  <p className="text-2xl font-bold text-destructive">
                    {leaveStats.total > 0 ? ((leaveStats.rejected / leaveStats.total) * 100).toFixed(1) : 0}%
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Analytics;
