import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, BarChart3, UserCheck } from 'lucide-react';
import MonthlyStatsReport from '@/components/admin/MonthlyStatsReport';
import SubstitutionMonthlyReport from '@/components/admin/SubstitutionMonthlyReport';

const Reports = () => {
  const { profile, userRole } = useAuth();
  const navigate = useNavigate();

  if (!profile || userRole !== 'admin') {
    navigate('/dashboard');
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <Button variant="ghost" onClick={() => navigate('/admin')} className="mb-2">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Kthehu
          </Button>
          <h1 className="text-2xl font-bold text-foreground">Raporte Mujore</h1>
          <p className="text-sm text-muted-foreground">Statistika të detajuara për leje dhe zëvendësime</p>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Tabs defaultValue="substitutions" className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="substitutions" className="gap-2">
              <UserCheck className="h-4 w-4" />
              Zëvendësimet
            </TabsTrigger>
            <TabsTrigger value="leaves" className="gap-2">
              <BarChart3 className="h-4 w-4" />
              Lejet
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="substitutions">
            <SubstitutionMonthlyReport />
          </TabsContent>
          
          <TabsContent value="leaves">
            <MonthlyStatsReport />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Reports;
