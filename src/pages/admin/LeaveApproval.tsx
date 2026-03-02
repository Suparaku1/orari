import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Check, X } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { toast } from '@/hooks/use-toast';
import { notifyTeacherAboutLeaveDecision } from '@/lib/notifications';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface LeaveRequest {
  id: string;
  teacher_id: number;
  start_date: string;
  end_date: string;
  start_period: number | null;
  end_period: number | null;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_notes: string | null;
  created_at: string;
}

interface Profile {
  teacher_id: number;
  full_name: string;
  email: string;
}

const LeaveApproval = () => {
  const navigate = useNavigate();
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [profiles, setProfiles] = useState<Map<number, Profile>>(new Map());
  const [loading, setLoading] = useState(true);
  const [selectedLeave, setSelectedLeave] = useState<LeaveRequest | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject'>('approve');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch pending leave requests
      const { data: leavesData, error: leavesError } = await supabase
        .from('leave_requests')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: true });

      if (leavesError) throw leavesError;

      // Fetch profiles
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('teacher_id, full_name, email');

      if (profilesError) throw profilesError;

      // Create a map of teacher_id to profile
      const profileMap = new Map<number, Profile>();
      profilesData?.forEach((profile) => {
        profileMap.set(profile.teacher_id, profile);
      });

      setLeaves(leavesData || []);
      setProfiles(profileMap);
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

  const calculateSubstitutionHours = (leave: LeaveRequest): number => {
    const startDate = new Date(leave.start_date);
    const endDate = new Date(leave.end_date);
    const days = differenceInDays(endDate, startDate) + 1;

    // If specific periods are specified
    if (leave.start_period && leave.end_period) {
      if (days === 1) {
        // Single day, specific periods
        return leave.end_period - leave.start_period + 1;
      } else {
        // Multiple days with periods
        return days * 8; // Assume 8 periods per day
      }
    }

    // Full day(s)
    return days * 8;
  };

  const openDialog = (leave: LeaveRequest, action: 'approve' | 'reject') => {
    setSelectedLeave(leave);
    setActionType(action);
    setAdminNotes('');
    setDialogOpen(true);
  };

  const handleAction = async () => {
    if (!selectedLeave) return;

    try {
      // Update leave request status
      const { error: updateError } = await supabase
        .from('leave_requests')
        .update({
          status: actionType === 'approve' ? 'approved' : 'rejected',
          admin_notes: adminNotes || null,
        })
        .eq('id', selectedLeave.id);

      if (updateError) throw updateError;

      // Get teacher's user_id for notification
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('teacher_id', selectedLeave.teacher_id)
        .single();

      if (profile) {
        // Create notification
        const notificationTitle = actionType === 'approve' 
          ? 'Kërkesa për leje u aprovua' 
          : 'Kërkesa për leje u refuzua';
        
        const notificationMessage = actionType === 'approve'
          ? `Kërkesa juaj për leje nga ${format(new Date(selectedLeave.start_date), 'dd/MM/yyyy')} deri ${format(new Date(selectedLeave.end_date), 'dd/MM/yyyy')} është aprovuar.${adminNotes ? ` Shënim: ${adminNotes}` : ''}`
          : `Kërkesa juaj për leje nga ${format(new Date(selectedLeave.start_date), 'dd/MM/yyyy')} deri ${format(new Date(selectedLeave.end_date), 'dd/MM/yyyy')} është refuzuar.${adminNotes ? ` Arsye: ${adminNotes}` : ''}`;

        await supabase.from('notifications').insert({
          user_id: profile.id,
          title: notificationTitle,
          message: notificationMessage,
          type: actionType === 'approve' ? 'leave_approved' : 'leave_rejected',
          read: false,
        });

        // Send browser push notification if permission is granted
        if ('Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification(notificationTitle, {
              body: notificationMessage,
              icon: '/favicon.ico',
              tag: `leave-${actionType}-${selectedLeave.id}`,
            });
          } catch (pushError) {
            console.log('Push notification not available:', pushError);
          }
        }

        // Send email notification to the teacher
        await notifyTeacherAboutLeaveDecision(
          selectedLeave.teacher_id,
          actionType === 'approve',
          format(new Date(selectedLeave.start_date), 'dd/MM/yyyy'),
          format(new Date(selectedLeave.end_date), 'dd/MM/yyyy'),
          adminNotes || undefined
        );

        // If approved, create substitutions for affected schedule entries
        if (actionType === 'approve') {
          await createSubstitutions(selectedLeave);
        }
      }

      toast({
        title: 'Sukses',
        description: `Kërkesa u ${actionType === 'approve' ? 'aprovua' : 'refuzua'} me sukses.`,
      });

      setDialogOpen(false);
      fetchData();
    } catch (error) {
      console.error('Error updating leave request:', error);
      toast({
        title: 'Gabim',
        description: 'Nuk u arrit të përditësohet kërkesa.',
        variant: 'destructive',
      });
    }
  };

  const createSubstitutions = async (leave: LeaveRequest) => {
    try {
      // Get all schedule entries for this teacher
      const { data: scheduleEntries, error: scheduleError } = await supabase
        .from('schedule_entries')
        .select('*')
        .or(`teacher_id.eq.${leave.teacher_id},teacher_id_2.eq.${leave.teacher_id}`);

      if (scheduleError) throw scheduleError;

      // If teacher has no schedule entries at all, no substitution needed
      if (!scheduleEntries || scheduleEntries.length === 0) {
        console.log('Teacher has no schedule entries, no substitution needed');
        return;
      }

      // Calculate affected dates
      const startDate = new Date(leave.start_date);
      const endDate = new Date(leave.end_date);
      const affectedDates: Date[] = [];

      for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        affectedDates.push(new Date(d));
      }

      // Create substitutions for each affected date and schedule entry
      const substitutions = [];
      
      for (const date of affectedDates) {
        const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][date.getDay()];
        
        if (dayOfWeek === 'sunday' || dayOfWeek === 'saturday') continue;

        const dayEntries = scheduleEntries.filter(entry => entry.day === dayOfWeek);

        for (const entry of dayEntries) {
          // Check if this specific period is affected
          // For specific period leave, only create substitution if this entry matches the period
          if (leave.start_period !== null && leave.end_period !== null) {
            // Only create substitution if entry period matches the leave period
            if (entry.period !== leave.start_period) {
              continue;
            }
          }

          substitutions.push({
            original_teacher_id: leave.teacher_id,
            substitute_teacher_id: null, // To be assigned later
            substitution_date: date.toISOString().split('T')[0],
            schedule_entry_id: entry.id,
          });
        }
      }

      // Only insert if there are actual substitutions needed
      if (substitutions.length > 0) {
        const { error: insertError } = await supabase
          .from('substitutions')
          .insert(substitutions);

        if (insertError) throw insertError;
        
        console.log(`Created ${substitutions.length} substitution(s)`);
      } else {
        console.log('No schedule entries match the leave criteria, no substitutions created');
      }
    } catch (error) {
      console.error('Error creating substitutions:', error);
    }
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
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate('/admin')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Aprovimi i Lejeve</h1>
            <p className="text-muted-foreground">Menaxho kërkesat për leje të mësuesve</p>
          </div>
        </div>

        {leaves.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center text-muted-foreground">
              Nuk ka kërkesa në pritje për leje.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {leaves.map((leave) => {
              const profile = profiles.get(leave.teacher_id);
              const substitutionHours = calculateSubstitutionHours(leave);

              return (
                <Card key={leave.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">
                          {profile?.full_name || `Mësuesi #${leave.teacher_id}`}
                        </CardTitle>
                        <CardDescription>{profile?.email}</CardDescription>
                      </div>
                      <Badge variant="secondary">Në pritje</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="flex items-center gap-2 text-sm">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span>
                          {format(new Date(leave.start_date), 'dd/MM/yyyy')}
                          {leave.start_date !== leave.end_date &&
                            ` - ${format(new Date(leave.end_date), 'dd/MM/yyyy')}`}
                        </span>
                      </div>
                      {(leave.start_period || leave.end_period) && (
                        <div className="flex items-center gap-2 text-sm">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span>
                            {leave.start_period && leave.end_period
                              ? `Orët: ${leave.start_period} - ${leave.end_period}`
                              : leave.start_period
                              ? `Ora: ${leave.start_period}`
                              : `Ora: ${leave.end_period}`}
                          </span>
                        </div>
                      )}
                    </div>

                    <div>
                      <p className="text-sm font-medium mb-1">Arsyeja:</p>
                      <p className="text-sm text-muted-foreground">{leave.reason}</p>
                    </div>

                    <div className="bg-muted p-3 rounded-md">
                      <p className="text-sm font-medium">
                        Orë zëvendësimi të nevojshme: <span className="text-primary">{substitutionHours}</span>
                      </p>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <Button
                        onClick={() => openDialog(leave, 'approve')}
                        className="flex-1"
                        variant="default"
                      >
                        <Check className="h-4 w-4 mr-2" />
                        Aprovo
                      </Button>
                      <Button
                        onClick={() => openDialog(leave, 'reject')}
                        className="flex-1"
                        variant="destructive"
                      >
                        <X className="h-4 w-4 mr-2" />
                        Refuzo
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {actionType === 'approve' ? 'Aprovo Kërkesën' : 'Refuzo Kërkesën'}
              </DialogTitle>
              <DialogDescription>
                {actionType === 'approve'
                  ? 'Jepni një shënim (opsionale) për aprovimin e kësaj kërkese.'
                  : 'Jepni një arsye për refuzimin e kësaj kërkese.'}
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Textarea
                placeholder="Shënimi nga administratori..."
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                rows={4}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Anulo
              </Button>
              <Button
                onClick={handleAction}
                variant={actionType === 'approve' ? 'default' : 'destructive'}
              >
                {actionType === 'approve' ? 'Aprovo' : 'Refuzo'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default LeaveApproval;
