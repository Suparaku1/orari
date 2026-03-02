import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { MessageSquare, Send, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ContactAdminFormProps {
  defaultSubject?: string;
  trigger?: React.ReactNode;
}

const ContactAdminForm = ({ defaultSubject = '', trigger }: ContactAdminFormProps) => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    category: 'substitution',
    subject: defaultSubject,
    message: '',
  });

  const categories = [
    { value: 'substitution', label: 'Problem me Zëvendësimin' },
    { value: 'schedule', label: 'Problem me Orarin' },
    { value: 'leave', label: 'Pyetje për Lejet' },
    { value: 'other', label: 'Tjetër' },
  ];

  const sendMessage = async () => {
    if (!formData.subject.trim() || !formData.message.trim()) {
      toast({
        title: 'Gabim',
        description: 'Ju lutem plotësoni të gjitha fushat.',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      // Find all admins
      const { data: adminRoles } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'admin');

      if (!adminRoles || adminRoles.length === 0) {
        toast({
          title: 'Gabim',
          description: 'Nuk u gjet asnjë administrator.',
          variant: 'destructive',
        });
        return;
      }

      // Get admin profiles for email
      const adminUserIds = adminRoles.map(r => r.user_id);
      const { data: adminProfiles } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .in('id', adminUserIds);

      const categoryLabel = categories.find(c => c.value === formData.category)?.label || formData.category;
      const fullSubject = `[${categoryLabel}] ${formData.subject}`;

      // Send message to each admin
      for (const admin of adminRoles) {
        await supabase.from('messages').insert({
          sender_id: profile?.id,
          receiver_id: admin.user_id,
          subject: fullSubject,
          content: formData.message,
        });
      }

      // Send email notifications to admins
      for (const adminProfile of adminProfiles || []) {
        if (adminProfile.email) {
          try {
            await supabase.functions.invoke('send-notification-email', {
              body: {
                type: 'teacher_message',
                recipientEmail: adminProfile.email,
                recipientName: adminProfile.full_name || 'Administrator',
                data: {
                  teacherName: profile?.full_name,
                  category: categoryLabel,
                  subject: formData.subject,
                  message: formData.message,
                },
              },
            });
          } catch (emailError) {
            console.error('Email notification error:', emailError);
          }
        }
      }

      // Create in-app notification for admins
      for (const admin of adminRoles) {
        await supabase.from('notifications').insert({
          user_id: admin.user_id,
          title: 'Mesazh i Ri nga Mësuesi',
          message: `${profile?.full_name} ka dërguar një mesazh: ${formData.subject}`,
          type: 'message',
        });
      }

      toast({
        title: 'Sukses',
        description: 'Mesazhi u dërgua te admini dhe do të njoftohet me email.',
      });

      setFormData({ category: 'substitution', subject: '', message: '' });
      setOpen(false);
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: 'Gabim',
        description: 'Nuk u arrit të dërgohet mesazhi.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" className="gap-2">
            <MessageSquare className="h-4 w-4" />
            Kontakto Admin
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-warning" />
            Raporto Problem te Admini
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Kategoria</label>
            <Select
              value={formData.category}
              onValueChange={(value) => setFormData({ ...formData, category: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Subjekti</label>
            <Input
              placeholder="Shkruani subjektin..."
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Mesazhi</label>
            <Textarea
              placeholder="Përshkruani problemin në detaje..."
              rows={5}
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            />
          </div>

          <div className="bg-muted/50 p-3 rounded-lg text-sm text-muted-foreground">
            <p>💡 Mesazhi do të dërgohet te të gjithë administratorët dhe do të njoftohen me email automatikisht.</p>
          </div>

          <Button onClick={sendMessage} className="w-full" disabled={loading}>
            {loading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
            ) : (
              <Send className="h-4 w-4 mr-2" />
            )}
            Dërgo Mesazhin
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ContactAdminForm;
