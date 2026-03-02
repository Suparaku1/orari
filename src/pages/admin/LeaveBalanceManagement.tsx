import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import LeaveBalanceManager from '@/components/admin/LeaveBalanceManager';

const LeaveBalanceManagement = () => {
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
          <h1 className="text-2xl font-bold text-foreground">Menaxhimi i Bilancit të Lejeve</h1>
          <p className="text-sm text-muted-foreground">Konfiguroni dhe menaxhoni kuotat e lejeve për mësuesit</p>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <LeaveBalanceManager />
      </main>
    </div>
  );
};

export default LeaveBalanceManagement;
