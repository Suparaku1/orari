import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from '@/hooks/use-toast';

interface LeaveRequest {
  id: string;
  start_date: string;
  end_date: string;
  start_period: number | null;
  end_period: number | null;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_notes: string | null;
  created_at: string;
}

const MyLeaves = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaves();
  }, [profile]);

  const fetchLeaves = async () => {
    if (!profile?.teacher_id) return;

    try {
      const { data, error } = await supabase
        .from('leave_requests')
        .select('*')
        .eq('teacher_id', profile.teacher_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setLeaves(data || []);
    } catch (error) {
      console.error('Error fetching leaves:', error);
      toast({
        title: 'Gabim',
        description: 'Nuk u arrit të ngarkohen kërkesat për leje.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-500">Aprovuar</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Refuzuar</Badge>;
      default:
        return <Badge variant="secondary">Në pritje</Badge>;
    }
  };

  const filterLeaves = (status?: string) => {
    if (!status) return leaves;
    return leaves.filter((leave) => leave.status === status);
  };

  const LeaveCard = ({ leave }: { leave: LeaveRequest }) => (
    <Card className="mb-4">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg">
              {format(new Date(leave.start_date), 'dd/MM/yyyy')}
              {leave.start_date !== leave.end_date && ` - ${format(new Date(leave.end_date), 'dd/MM/yyyy')}`}
            </CardTitle>
            <CardDescription className="flex items-center gap-2 mt-1">
              <Calendar className="h-4 w-4" />
              Krijuar: {format(new Date(leave.created_at), 'dd/MM/yyyy HH:mm')}
            </CardDescription>
          </div>
          {getStatusBadge(leave.status)}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {(leave.start_period || leave.end_period) && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span>
              {leave.start_period && leave.end_period
                ? `Orët: ${leave.start_period} - ${leave.end_period}`
                : leave.start_period
                ? `Ora: ${leave.start_period}`
                : `Ora: ${leave.end_period}`}
            </span>
          </div>
        )}
        <div>
          <p className="text-sm font-medium mb-1">Arsyeja:</p>
          <p className="text-sm text-muted-foreground">{leave.reason}</p>
        </div>
        {leave.admin_notes && (
          <div className="bg-muted p-3 rounded-md">
            <p className="text-sm font-medium mb-1">Shënim nga administratori:</p>
            <p className="text-sm text-muted-foreground">{leave.admin_notes}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );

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
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Lejet e Mia</h1>
            <p className="text-muted-foreground">Historiku i kërkesave për leje</p>
          </div>
        </div>

        <Tabs defaultValue="all" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="all">Të gjitha ({leaves.length})</TabsTrigger>
            <TabsTrigger value="pending">Në pritje ({filterLeaves('pending').length})</TabsTrigger>
            <TabsTrigger value="approved">Aprovuara ({filterLeaves('approved').length})</TabsTrigger>
            <TabsTrigger value="rejected">Refuzuara ({filterLeaves('rejected').length})</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-6">
            {leaves.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center text-muted-foreground">
                  Nuk keni asnjë kërkesë për leje.
                </CardContent>
              </Card>
            ) : (
              leaves.map((leave) => <LeaveCard key={leave.id} leave={leave} />)
            )}
          </TabsContent>

          <TabsContent value="pending" className="mt-6">
            {filterLeaves('pending').length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center text-muted-foreground">
                  Nuk keni kërkesa në pritje.
                </CardContent>
              </Card>
            ) : (
              filterLeaves('pending').map((leave) => <LeaveCard key={leave.id} leave={leave} />)
            )}
          </TabsContent>

          <TabsContent value="approved" className="mt-6">
            {filterLeaves('approved').length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center text-muted-foreground">
                  Nuk keni kërkesa të aprovuara.
                </CardContent>
              </Card>
            ) : (
              filterLeaves('approved').map((leave) => <LeaveCard key={leave.id} leave={leave} />)
            )}
          </TabsContent>

          <TabsContent value="rejected" className="mt-6">
            {filterLeaves('rejected').length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center text-muted-foreground">
                  Nuk keni kërkesa të refuzuara.
                </CardContent>
              </Card>
            ) : (
              filterLeaves('rejected').map((leave) => <LeaveCard key={leave.id} leave={leave} />)
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default MyLeaves;
