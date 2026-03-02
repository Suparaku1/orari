import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { ArrowLeft, Calendar as CalendarIcon, Clock, AlertCircle, Info } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { sq } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { leaveRequestSchema, LeaveRequestFormData } from '@/lib/validations';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';

interface ScheduleEntry {
  id: string;
  day: string;
  period: number;
  class_id: string;
}

interface ClassInfo {
  id: string;
  name: string;
}

type LeaveType = 'full_day' | 'multiple_days' | 'specific_period';

const dayLabels: Record<string, string> = {
  monday: 'E Hënë',
  tuesday: 'E Martë',
  wednesday: 'E Mërkurë',
  thursday: 'E Enjte',
  friday: 'E Premte',
};

const LeaveRequest = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [scheduleEntries, setScheduleEntries] = useState<ScheduleEntry[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [affectedPeriods, setAffectedPeriods] = useState<{day: string; period: number; className: string}[]>([]);

  const form = useForm<LeaveRequestFormData>({
    resolver: zodResolver(leaveRequestSchema),
    defaultValues: {
      leaveType: 'full_day',
      startPeriod: 1,
      reason: '',
    },
  });

  const leaveType = form.watch('leaveType');
  const startDate = form.watch('startDate');
  const endDate = form.watch('endDate');
  const startPeriod = form.watch('startPeriod');

  // Fetch teacher's schedule
  useEffect(() => {
    const fetchSchedule = async () => {
      if (!profile?.teacher_id) return;
      
      const [scheduleResult, classesResult] = await Promise.all([
        supabase
          .from('schedule_entries')
          .select('id, day, period, class_id')
          .or(`teacher_id.eq.${profile.teacher_id},teacher_id_2.eq.${profile.teacher_id}`),
        supabase.from('classes').select('id, name'),
      ]);

      if (scheduleResult.data) setScheduleEntries(scheduleResult.data);
      if (classesResult.data) setClasses(classesResult.data);
    };

    fetchSchedule();
  }, [profile?.teacher_id]);

  // Calculate affected periods when dates/periods change
  useEffect(() => {
    if (!startDate || scheduleEntries.length === 0) {
      setAffectedPeriods([]);
      return;
    }

    const affected: {day: string; period: number; className: string}[] = [];
    const start = new Date(startDate);
    const end = endDate && leaveType === 'multiple_days' ? new Date(endDate) : new Date(startDate);

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][d.getDay()];
      
      if (dayOfWeek === 'sunday' || dayOfWeek === 'saturday') continue;

      scheduleEntries
        .filter(entry => entry.day === dayOfWeek)
        .filter(entry => {
          if (leaveType === 'specific_period') {
            return entry.period === startPeriod;
          }
          return true; // full_day or multiple_days
        })
        .forEach(entry => {
          const cls = classes.find(c => c.id === entry.class_id);
          affected.push({
            day: dayOfWeek,
            period: entry.period,
            className: cls?.name || 'Klasa',
          });
        });
    }

    setAffectedPeriods(affected);
  }, [startDate, endDate, leaveType, startPeriod, scheduleEntries, classes]);

  const handleSubmit = async (data: LeaveRequestFormData) => {
    if (!profile) {
      toast.error('Ju lutem hyni në sistem');
      return;
    }

    setLoading(true);

    const leaveRequest = {
      teacher_id: profile.teacher_id,
      start_date: format(data.startDate, 'yyyy-MM-dd'),
      end_date: data.leaveType === 'multiple_days' && data.endDate 
        ? format(data.endDate, 'yyyy-MM-dd')
        : format(data.startDate, 'yyyy-MM-dd'),
      start_period: data.leaveType === 'specific_period' ? data.startPeriod : null,
      end_period: data.leaveType === 'specific_period' ? data.startPeriod : null,
      reason: data.reason.trim(),
      status: 'pending' as const,
    };

    const { error } = await supabase
      .from('leave_requests')
      .insert(leaveRequest);

    setLoading(false);

    if (error) {
      console.error('Leave request error:', error);
      toast.error('Gabim në dërgimin e kërkesës');
      return;
    }

    toast.success('Kërkesa u dërgua me sukses');
    navigate('/my-leaves');
  };

  const formErrors = Object.keys(form.formState.errors).length > 0;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Kërko Leje</h1>
            <p className="text-sm text-muted-foreground">Paraqitni kërkesë për leje nga puna</p>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Formular Kërkese</CardTitle>
          </CardHeader>
          <CardContent>
            {formErrors && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Ju lutem korrigjoni gabimet më poshtë përpara se të dërgoni kërkesën.
                </AlertDescription>
              </Alert>
            )}

            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="leaveType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Lloji i Lejes</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="full_day">1 Ditë të Plotë</SelectItem>
                          <SelectItem value="multiple_days">Shumë Ditë</SelectItem>
                          <SelectItem value="specific_period">1 Orë Specifike</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {(leaveType === 'full_day' || leaveType === 'multiple_days') && (
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="startDate"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Data e Fillimit</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant="outline"
                                  className={cn(
                                    'w-full justify-start text-left font-normal',
                                    !field.value && 'text-muted-foreground'
                                  )}
                                >
                                  <CalendarIcon className="mr-2 h-4 w-4" />
                                  {field.value ? format(field.value, 'PPP', { locale: sq }) : 'Zgjidhni datën'}
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                initialFocus
                                className="pointer-events-auto"
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {leaveType === 'multiple_days' && (
                      <FormField
                        control={form.control}
                        name="endDate"
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <FormLabel>Data e Mbarimit</FormLabel>
                            <Popover>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant="outline"
                                    className={cn(
                                      'w-full justify-start text-left font-normal',
                                      !field.value && 'text-muted-foreground'
                                    )}
                                  >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {field.value ? format(field.value, 'PPP', { locale: sq }) : 'Zgjidhni datën'}
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                  mode="single"
                                  selected={field.value}
                                  onSelect={field.onChange}
                                  disabled={(date) => form.getValues('startDate') ? date < form.getValues('startDate') : false}
                                  initialFocus
                                  className="pointer-events-auto"
                                />
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </div>
                )}

                {leaveType === 'specific_period' && (
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="startDate"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Data</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant="outline"
                                  className={cn(
                                    'w-full justify-start text-left font-normal',
                                    !field.value && 'text-muted-foreground'
                                  )}
                                >
                                  <CalendarIcon className="mr-2 h-4 w-4" />
                                  {field.value ? format(field.value, 'PPP', { locale: sq }) : 'Zgjidhni datën'}
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                initialFocus
                                className="pointer-events-auto"
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="startPeriod"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Ora</FormLabel>
                          <Select 
                            value={field.value?.toString()} 
                            onValueChange={(value) => field.onChange(parseInt(value))}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Zgjidhni orën" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {Array.from({ length: 8 }, (_, i) => i + 1).map((period) => (
                                <SelectItem key={period} value={period.toString()}>
                                  <div className="flex items-center gap-2">
                                    <Clock className="w-4 h-4" />
                                    Ora {period}
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                {/* Affected Periods Display */}
                {affectedPeriods.length > 0 && (
                  <Alert className="border-primary/50 bg-primary/5">
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      <p className="font-medium mb-2">
                        Orët që do të preken ({affectedPeriods.length} orë):
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {affectedPeriods.slice(0, 10).map((ap, idx) => (
                          <Badge key={idx} variant="outline" className="text-xs">
                            {dayLabels[ap.day]} - Ora {ap.period} ({ap.className})
                          </Badge>
                        ))}
                        {affectedPeriods.length > 10 && (
                          <Badge variant="secondary" className="text-xs">
                            +{affectedPeriods.length - 10} orë të tjera
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">
                        Zëvendësime do të krijohen automatikisht pas aprovimit.
                      </p>
                    </AlertDescription>
                  </Alert>
                )}

                <FormField
                  control={form.control}
                  name="reason"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Arsyeja e Lejes</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Shkruani arsyen e lejes (min. 5 karaktere)..."
                          rows={4}
                          {...field}
                        />
                      </FormControl>
                      <div className="flex justify-between">
                        <FormMessage />
                        <span className="text-xs text-muted-foreground">
                          {field.value?.length || 0}/500
                        </span>
                      </div>
                    </FormItem>
                  )}
                />

                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? 'Duke dërguar...' : 'Dërgo Kërkesën'}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default LeaveRequest;
