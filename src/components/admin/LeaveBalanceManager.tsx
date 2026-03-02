import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Plus, RefreshCw, Settings } from 'lucide-react';

interface LeaveBalance {
  id: string;
  teacher_id: number;
  leave_type: string;
  total_days: number;
  used_days: number;
  remaining_days: number;
  academic_year: string;
  profile?: { full_name: string };
}

interface LeaveQuotas {
  sick: number;
  vacation: number;
  personal: number;
  maternity: number;
}

const LeaveBalanceManager = () => {
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState('2024-2025');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [quotas, setQuotas] = useState<LeaveQuotas>({
    sick: 15,
    vacation: 30,
    personal: 5,
    maternity: 180,
  });

  const leaveTypes: Record<string, string> = {
    sick: 'Leje Sëmundjeje',
    vacation: 'Pushime Verore',
    personal: 'Leje Personale',
    maternity: 'Leje Lindjeje',
    unpaid: 'Leje pa Pagë',
  };

  const academicYears = [
    '2023-2024',
    '2024-2025',
    '2025-2026',
  ];

  useEffect(() => {
    fetchBalances();
  }, [selectedYear]);

  const fetchBalances = async () => {
    setLoading(true);
    
    // Fetch balances first
    const { data: balanceData, error: balanceError } = await supabase
      .from('leave_balance')
      .select('*')
      .eq('academic_year', selectedYear)
      .order('teacher_id');

    if (balanceError) {
      setLoading(false);
      return;
    }

    // Fetch profiles separately
    const { data: profileData } = await supabase
      .from('profiles')
      .select('teacher_id, full_name');

    const profileMap = new Map<number, string>();
    profileData?.forEach(p => profileMap.set(p.teacher_id, p.full_name));

    if (balanceData) {
      setBalances(balanceData.map(b => ({
        ...b,
        profile: { full_name: profileMap.get(b.teacher_id) || '' }
      })));
    }
    setLoading(false);
  };

  const initializeBalances = async () => {
    setLoading(true);
    
    // Get all teachers
    const { data: profiles } = await supabase
      .from('profiles')
      .select('teacher_id');

    if (!profiles) {
      toast.error('Nuk u gjetën mësues');
      setLoading(false);
      return;
    }

    let successCount = 0;
    let skipCount = 0;

    for (const profile of profiles) {
      for (const [type, totalDays] of Object.entries(quotas)) {
        // Check if already exists
        const { data: existing } = await supabase
          .from('leave_balance')
          .select('id')
          .eq('teacher_id', profile.teacher_id)
          .eq('leave_type', type)
          .eq('academic_year', selectedYear)
          .single();

        if (existing) {
          skipCount++;
          continue;
        }

        const { error } = await supabase
          .from('leave_balance')
          .insert({
            teacher_id: profile.teacher_id,
            leave_type: type,
            total_days: totalDays,
            used_days: 0,
            remaining_days: totalDays,
            academic_year: selectedYear,
          });

        if (!error) {
          successCount++;
        }
      }
    }

    toast.success(`Kuotat u inicializuan: ${successCount} të reja, ${skipCount} ekzistuese`);
    setDialogOpen(false);
    fetchBalances();
  };

  const updateBalance = async (id: string, field: 'total_days' | 'used_days', value: number) => {
    const balance = balances.find(b => b.id === id);
    if (!balance) return;

    const updates: any = { [field]: value };
    
    if (field === 'total_days') {
      updates.remaining_days = value - balance.used_days;
    } else if (field === 'used_days') {
      updates.remaining_days = balance.total_days - value;
    }

    const { error } = await supabase
      .from('leave_balance')
      .update(updates)
      .eq('id', id);

    if (error) {
      toast.error('Gabim në përditësim');
    } else {
      toast.success('Bilanci u përditësua');
      fetchBalances();
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Settings className="w-5 h-5" />
          Menaxhimi i Bilancit të Lejeve
        </CardTitle>
        <div className="flex items-center gap-2">
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {academicYears.map(year => (
                <SelectItem key={year} value={year}>{year}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={fetchBalances}>
            <RefreshCw className="w-4 h-4" />
          </Button>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Inicializo Kuotat
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Inicializo Kuotat për {selectedYear}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <p className="text-sm text-muted-foreground">
                  Vendosni kuotat standarde për secilin lloj leje:
                </p>
                <div className="grid gap-4">
                  <div className="grid grid-cols-2 gap-2 items-center">
                    <Label>Leje Sëmundjeje</Label>
                    <Input
                      type="number"
                      value={quotas.sick}
                      onChange={(e) => setQuotas({ ...quotas, sick: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 items-center">
                    <Label>Pushime Verore</Label>
                    <Input
                      type="number"
                      value={quotas.vacation}
                      onChange={(e) => setQuotas({ ...quotas, vacation: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 items-center">
                    <Label>Leje Personale</Label>
                    <Input
                      type="number"
                      value={quotas.personal}
                      onChange={(e) => setQuotas({ ...quotas, personal: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 items-center">
                    <Label>Leje Lindjeje</Label>
                    <Input
                      type="number"
                      value={quotas.maternity}
                      onChange={(e) => setQuotas({ ...quotas, maternity: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <Button onClick={initializeBalances} className="w-full" disabled={loading}>
                  Inicializo për të gjithë mësuesit
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-center py-8 text-muted-foreground">Duke ngarkuar...</p>
        ) : balances.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground mb-4">
              Nuk ka bilance të konfiguruar për vitin {selectedYear}
            </p>
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Inicializo Kuotat
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mësuesi</TableHead>
                <TableHead>Lloji</TableHead>
                <TableHead className="text-center">Totali</TableHead>
                <TableHead className="text-center">Përdorur</TableHead>
                <TableHead className="text-center">Mbetur</TableHead>
                <TableHead className="text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {balances.map((balance) => (
                <TableRow key={balance.id}>
                  <TableCell className="font-medium">
                    {balance.profile?.full_name || `Mësues ${balance.teacher_id}`}
                  </TableCell>
                  <TableCell>{leaveTypes[balance.leave_type] || balance.leave_type}</TableCell>
                  <TableCell className="text-center">
                    <Input
                      type="number"
                      value={balance.total_days}
                      onChange={(e) => updateBalance(balance.id, 'total_days', parseInt(e.target.value) || 0)}
                      className="w-16 mx-auto text-center"
                    />
                  </TableCell>
                  <TableCell className="text-center">
                    <Input
                      type="number"
                      value={balance.used_days}
                      onChange={(e) => updateBalance(balance.id, 'used_days', parseInt(e.target.value) || 0)}
                      className="w-16 mx-auto text-center"
                    />
                  </TableCell>
                  <TableCell className="text-center font-medium">
                    {balance.remaining_days}
                  </TableCell>
                  <TableCell className="text-center">
                    {balance.remaining_days <= 0 ? (
                      <Badge variant="destructive">Shteruar</Badge>
                    ) : balance.remaining_days <= 3 ? (
                      <Badge className="bg-warning text-warning-foreground">Pak</Badge>
                    ) : (
                      <Badge variant="secondary">OK</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

export default LeaveBalanceManager;
