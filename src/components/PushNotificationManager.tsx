import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Bell, BellOff, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

const PushNotificationManager = () => {
  const { profile } = useAuth();
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    // Check if browser supports notifications
    if ('Notification' in window) {
      setSupported(true);
      setPermission(Notification.permission);
    }
  }, []);

  useEffect(() => {
    if (!profile || permission !== 'granted') return;

    // Subscribe to real-time notifications
    const channel = supabase
      .channel('push-notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${profile.id}`,
        },
        (payload) => {
          const notification = payload.new as any;
          showPushNotification(notification.title, notification.message);
        }
      )
      .subscribe();

    // Also subscribe to substitutions assigned to this teacher
    const substitutionChannel = supabase
      .channel('substitution-notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'substitutions',
        },
        async (payload) => {
          const substitution = payload.new as any;
          // Check if this substitution is for the current teacher
          if (substitution.substitute_teacher_id === profile.teacher_id) {
            // Fetch class info for better notification
            const { data: scheduleEntry } = await supabase
              .from('schedule_entries')
              .select('period, classes:class_id (name)')
              .eq('id', substitution.schedule_entry_id)
              .single();

            const className = (scheduleEntry?.classes as any)?.name || 'Klasë';
            const period = scheduleEntry?.period || '?';
            
            showPushNotification(
              'Zëvendësim i Ri',
              `Jeni caktuar si zëvendësues më ${substitution.substitution_date} për ${className}, ora ${period}`
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      supabase.removeChannel(substitutionChannel);
    };
  }, [profile, permission]);

  const requestPermission = async () => {
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      
      if (result === 'granted') {
        toast.success('Njoftimet push u aktivizuan!');
        showPushNotification('Njoftimet Push', 'Tani do të merrni njoftime për lejet dhe zëvendësimet.');
      } else if (result === 'denied') {
        toast.error('Njoftimet u refuzuan. Aktivizoni ato nga cilësimet e browser-it.');
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      toast.error('Gabim gjatë aktivizimit të njoftimeve');
    }
  };

  const showPushNotification = (title: string, body: string) => {
    if (permission !== 'granted') return;

    try {
      new Notification(title, {
        body,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: 'school-notification',
        requireInteraction: false,
      });
    } catch (error) {
      console.error('Error showing notification:', error);
    }
  };

  if (!supported) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BellOff className="h-5 w-5" />
            Njoftimet Push
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            Browser-i juaj nuk mbështet njoftimet push.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Njoftimet Push
        </CardTitle>
        <CardDescription>
          Merrni njoftime në kohë reale për lejet dhe zëvendësimet
        </CardDescription>
      </CardHeader>
      <CardContent>
        {permission === 'granted' ? (
          <div className="flex items-center gap-2 text-green-600">
            <Check className="h-5 w-5" />
            <span>Njoftimet push janë aktive</span>
          </div>
        ) : permission === 'denied' ? (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Njoftimet janë bllokuar. Për t'i aktivizuar, shkoni te cilësimet e browser-it tuaj.
            </p>
          </div>
        ) : (
          <Button onClick={requestPermission} className="w-full">
            <Bell className="mr-2 h-4 w-4" />
            Aktivizo Njoftimet Push
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

export default PushNotificationManager;
