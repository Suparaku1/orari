import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, CalendarDays, Calendar } from 'lucide-react';
import IntegratedCalendarView from '@/components/calendar/IntegratedCalendarView';
import DragDropCalendar from '@/components/calendar/DragDropCalendar';

const IntegratedCalendar = () => {
  const { profile, userRole } = useAuth();
  const navigate = useNavigate();

  if (!profile) {
    navigate('/auth');
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <Button variant="ghost" onClick={() => navigate('/dashboard')} className="mb-2">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Kthehu
          </Button>
          <h1 className="text-2xl font-bold text-foreground">Kalendari i Integruar</h1>
          <p className="text-sm text-muted-foreground">Shikoni të gjitha ngjarjet: leje, zëvendësime, rezervime, dhe orarin</p>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-6">
        <Tabs defaultValue={userRole === 'admin' ? 'schedule' : 'events'} className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="events" className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4" />
              Ngjarjet
            </TabsTrigger>
            <TabsTrigger value="schedule" className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Orari
            </TabsTrigger>
          </TabsList>
          <TabsContent value="events" className="mt-6">
            <IntegratedCalendarView />
          </TabsContent>
          <TabsContent value="schedule" className="mt-6">
            <DragDropCalendar />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default IntegratedCalendar;
