import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { ArrowLeft, CalendarDays, Clock, Save } from 'lucide-react';
import { toast } from 'sonner';
import Footer from '@/components/Footer';
import { format } from 'date-fns';
import { sq } from 'date-fns/locale';

interface AvailabilityEntry {
  id: string;
  date: string;
  is_available: boolean;
  notes: string | null;
}

const TeacherAvailability = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [availabilityData, setAvailabilityData] = useState<AvailabilityEntry[]>([]);
  const [currentEntry, setCurrentEntry] = useState<{
    is_available: boolean;
    notes: string;
  }>({ is_available: true, notes: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (profile?.teacher_id) {
      fetchAvailability();
    }
  }, [profile]);

  useEffect(() => {
    if (selectedDate) {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      const existing = availabilityData.find(a => a.date === dateStr);
      if (existing) {
        setCurrentEntry({
          is_available: existing.is_available,
          notes: existing.notes || '',
        });
      } else {
        setCurrentEntry({ is_available: true, notes: '' });
      }
    }
  }, [selectedDate, availabilityData]);

  const fetchAvailability = async () => {
    const { data, error } = await supabase
      .from('teacher_availability')
      .select('*')
      .eq('teacher_id', profile?.teacher_id);

    if (!error && data) {
      setAvailabilityData(data);
    }
  };

  const handleSave = async () => {
    if (!selectedDate || !profile?.teacher_id) return;

    setLoading(true);
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const existing = availabilityData.find(a => a.date === dateStr);

    if (existing) {
      const { error } = await supabase
        .from('teacher_availability')
        .update({
          is_available: currentEntry.is_available,
          notes: currentEntry.notes || null,
        })
        .eq('id', existing.id);

      if (error) {
        toast.error('Gabim në përditësim');
      } else {
        toast.success('Disponueshmëria u përditësua');
        fetchAvailability();
      }
    } else {
      const { error } = await supabase
        .from('teacher_availability')
        .insert({
          teacher_id: profile.teacher_id,
          date: dateStr,
          is_available: currentEntry.is_available,
          notes: currentEntry.notes || null,
        });

      if (error) {
        toast.error('Gabim në ruajtje');
      } else {
        toast.success('Disponueshmëria u ruajt');
        fetchAvailability();
      }
    }
    setLoading(false);
  };

  const getDateClass = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const entry = availabilityData.find(a => a.date === dateStr);
    if (entry) {
      return entry.is_available 
        ? 'bg-green-100 dark:bg-green-900/30' 
        : 'bg-red-100 dark:bg-red-900/30';
    }
    return '';
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Disponueshmëria Ime</h1>
            <p className="text-sm text-muted-foreground">Menaxhoni disponueshmërinë tuaj</p>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 flex-1">
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="w-5 h-5" />
                Zgjidhni Datën
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={setSelectedDate}
                locale={sq}
                className="rounded-md border"
                modifiers={{
                  available: availabilityData.filter(a => a.is_available).map(a => new Date(a.date)),
                  unavailable: availabilityData.filter(a => !a.is_available).map(a => new Date(a.date)),
                }}
                modifiersClassNames={{
                  available: 'bg-green-100 dark:bg-green-900/30',
                  unavailable: 'bg-red-100 dark:bg-red-900/30',
                }}
              />
              
              <div className="flex gap-4 mt-4 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-green-100 dark:bg-green-900/30 rounded" />
                  <span>I Disponueshëm</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-red-100 dark:bg-red-900/30 rounded" />
                  <span>Jo i Disponueshëm</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                {selectedDate && format(selectedDate, 'EEEE, d MMMM yyyy', { locale: sq })}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <Label htmlFor="availability" className="text-base">
                  Jam i disponueshëm për orë
                </Label>
                <Switch
                  id="availability"
                  checked={currentEntry.is_available}
                  onCheckedChange={(checked) => 
                    setCurrentEntry(prev => ({ ...prev, is_available: checked }))
                  }
                />
              </div>

              <div className="space-y-2">
                <Label>Shënime (opsionale)</Label>
                <Textarea
                  placeholder="P.sh. Jam i disponueshëm vetëm pas orës 10:00..."
                  value={currentEntry.notes}
                  onChange={(e) => 
                    setCurrentEntry(prev => ({ ...prev, notes: e.target.value }))
                  }
                  rows={4}
                />
              </div>

              <Button onClick={handleSave} disabled={loading} className="w-full">
                <Save className="w-4 h-4 mr-2" />
                Ruaj Disponueshmërinë
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Recent entries */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Disponueshmëria e Fundit</CardTitle>
          </CardHeader>
          <CardContent>
            {availabilityData.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">
                Nuk keni vendosur ende disponueshmërinë
              </p>
            ) : (
              <div className="space-y-2">
                {availabilityData
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .slice(0, 10)
                  .map((entry) => (
                    <div
                      key={entry.id}
                      className={`p-3 rounded-lg border ${
                        entry.is_available 
                          ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' 
                          : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-medium">
                          {format(new Date(entry.date), 'EEEE, d MMMM yyyy', { locale: sq })}
                        </span>
                        <span className={entry.is_available ? 'text-green-600' : 'text-red-600'}>
                          {entry.is_available ? 'I Disponueshëm' : 'Jo i Disponueshëm'}
                        </span>
                      </div>
                      {entry.notes && (
                        <p className="text-sm text-muted-foreground mt-1">{entry.notes}</p>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      <Footer />
    </div>
  );
};

export default TeacherAvailability;
