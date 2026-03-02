import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { createInAppNotification } from '@/lib/notifications';

interface SubstitutionActionsProps {
  substitution: {
    id: string;
    status: string;
    substitution_date: string;
    notes: string | null;
    schedule_entry?: {
      period: number;
      classes?: { name: string } | null;
    } | null;
    original_teacher?: {
      full_name: string;
      id?: string;
    } | null;
  };
  onUpdate: () => void;
}

const SubstitutionActions = ({ substitution, onUpdate }: SubstitutionActionsProps) => {
  const [confirmDialog, setConfirmDialog] = useState(false);
  const [rejectDialog, setRejectDialog] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('substitutions')
        .update({ 
          status: 'confirmed',
          confirmed_at: new Date().toISOString()
        })
        .eq('id', substitution.id);

      if (error) throw error;

      // Notify the original teacher that substitution was confirmed
      if (substitution.original_teacher?.id) {
        await createInAppNotification(
          substitution.original_teacher.id,
          'Zëvendësimi u Konfirmua',
          `Zëvendësuesi konfirmoi që do të mbulojë orën tuaj më ${substitution.substitution_date}`,
          'substitution_confirmed'
        );
      }

      toast.success('Zëvendësimi u konfirmua me sukses');
      setConfirmDialog(false);
      onUpdate();
    } catch (error) {
      console.error('Error confirming substitution:', error);
      toast.error('Gabim në konfirmimin e zëvendësimit');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('substitutions')
        .update({ 
          status: 'rejected',
          notes: rejectReason ? `Refuzuar: ${rejectReason}` : 'Refuzuar nga mësuesi zëvendësues'
        })
        .eq('id', substitution.id);

      if (error) throw error;

      // Notify admins about rejection
      const { data: adminRoles } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'admin');

      if (adminRoles) {
        for (const admin of adminRoles) {
          await createInAppNotification(
            admin.user_id,
            'Zëvendësimi u Refuzua',
            `Një mësues refuzoi zëvendësimin për ${substitution.schedule_entry?.classes?.name || 'klasën'} - Ora ${substitution.schedule_entry?.period || '?'} më ${substitution.substitution_date}. ${rejectReason ? `Arsyeja: ${rejectReason}` : ''}`,
            'substitution_rejected'
          );
        }
      }

      toast.success('Zëvendësimi u refuzua');
      setRejectDialog(false);
      setRejectReason('');
      onUpdate();
    } catch (error) {
      console.error('Error rejecting substitution:', error);
      toast.error('Gabim në refuzimin e zëvendësimit');
    } finally {
      setLoading(false);
    }
  };

  if (substitution.status !== 'pending') {
    return null;
  }

  return (
    <>
      <div className="flex gap-2 mt-3">
        <Button 
          size="sm" 
          className="flex-1"
          onClick={() => setConfirmDialog(true)}
        >
          <CheckCircle className="w-4 h-4 mr-1" />
          Konfirmo
        </Button>
        <Button 
          size="sm" 
          variant="destructive"
          className="flex-1"
          onClick={() => setRejectDialog(true)}
        >
          <XCircle className="w-4 h-4 mr-1" />
          Refuzo
        </Button>
      </div>

      {/* Confirm Dialog */}
      <Dialog open={confirmDialog} onOpenChange={setConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Konfirmo Zëvendësimin</DialogTitle>
            <DialogDescription>
              A jeni i sigurt që dëshironi të konfirmoni këtë zëvendësim?
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm">
              <strong>Data:</strong> {substitution.substitution_date}
            </p>
            <p className="text-sm">
              <strong>Klasa:</strong> {substitution.schedule_entry?.classes?.name || 'N/A'}
            </p>
            <p className="text-sm">
              <strong>Ora:</strong> {substitution.schedule_entry?.period || 'N/A'}
            </p>
            <p className="text-sm">
              <strong>Zëvendëson:</strong> {substitution.original_teacher?.full_name || 'N/A'}
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDialog(false)} disabled={loading}>
              Anulo
            </Button>
            <Button onClick={handleConfirm} disabled={loading}>
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Konfirmo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialog} onOpenChange={setRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Refuzo Zëvendësimin</DialogTitle>
            <DialogDescription>
              Jepni arsyen pse nuk mund të pranoni këtë zëvendësim
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div>
              <p className="text-sm mb-2">
                <strong>Data:</strong> {substitution.substitution_date}
              </p>
              <p className="text-sm">
                <strong>Klasa:</strong> {substitution.schedule_entry?.classes?.name || 'N/A'} - Ora {substitution.schedule_entry?.period || 'N/A'}
              </p>
            </div>
            <Textarea
              placeholder="Arsyeja e refuzimit (opsionale)..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialog(false)} disabled={loading}>
              Anulo
            </Button>
            <Button variant="destructive" onClick={handleReject} disabled={loading}>
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Refuzo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default SubstitutionActions;
