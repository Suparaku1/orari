import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { ArrowLeft, FlaskConical, Plus, Check, X, Beaker, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import Footer from "@/components/Footer";
import { labBookingSchema, LabBookingFormData } from "@/lib/validations";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface Laboratory {
  id: string;
  name: string;
  capacity: number | null;
  equipment: string[] | null;
}

interface LabBooking {
  id: string;
  room_id: string;
  teacher_id: number;
  booking_date: string;
  start_period: number;
  end_period: number;
  purpose: string;
  status: string;
  created_at: string;
  rooms?: { name: string };
  profiles?: { full_name: string };
}

const LaboratoryBookings = () => {
  const navigate = useNavigate();
  const { profile, userRole } = useAuth();
  const { toast } = useToast();
  const [laboratories, setLaboratories] = useState<Laboratory[]>([]);
  const [bookings, setBookings] = useState<LabBooking[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>();

  const form = useForm<LabBookingFormData>({
    resolver: zodResolver(labBookingSchema),
    defaultValues: {
      room_id: "",
      booking_date: "",
      start_period: 1,
      end_period: 1,
      purpose: "",
    },
  });

  useEffect(() => {
    fetchLaboratories();
    fetchBookings();
  }, [profile, userRole]);

  const fetchLaboratories = async () => {
    try {
      const { data, error } = await supabase
        .from("rooms")
        .select("*")
        .order("name");

      if (error) throw error;
      setLaboratories(data || []);
    } catch (error) {
      console.error("Error fetching laboratories:", error);
    }
  };

  const fetchBookings = async () => {
    try {
      const { data: bookingsData, error: bookingsError } = await supabase
        .from("room_bookings")
        .select("*")
        .order("booking_date", { ascending: false })
        .order("start_period");

      if (bookingsError) throw bookingsError;

      if (bookingsData && bookingsData.length > 0) {
        const roomIds = [...new Set(bookingsData.map(b => b.room_id))];
        const teacherIds = [...new Set(bookingsData.map(b => b.teacher_id))];

        const { data: roomsData } = await supabase
          .from("rooms")
          .select("id, name")
          .in("id", roomIds);

        const { data: profilesData } = await supabase
          .from("profiles")
          .select("teacher_id, full_name")
          .in("teacher_id", teacherIds);

        const roomMap = new Map(roomsData?.map(r => [r.id, r.name]));
        const profileMap = new Map(profilesData?.map(p => [p.teacher_id, p.full_name]));

        const bookingsWithDetails = bookingsData.map(booking => ({
          ...booking,
          rooms: { name: roomMap.get(booking.room_id) || "E panjohur" },
          profiles: { full_name: profileMap.get(booking.teacher_id) || "E panjohur" }
        }));

        setBookings(bookingsWithDetails);
      }
    } catch (error) {
      console.error("Error fetching bookings:", error);
    }
  };

  const createBooking = async (data: LabBookingFormData) => {
    try {
      const { error } = await supabase.from("room_bookings").insert({
        room_id: data.room_id,
        teacher_id: profile?.teacher_id,
        booking_date: data.booking_date,
        start_period: data.start_period,
        end_period: data.end_period,
        purpose: data.purpose.trim(),
      });

      if (error) throw error;

      toast({
        title: "Sukses",
        description: "Rezervimi i laboratorit u krijua me sukses.",
      });

      form.reset();
      setIsDialogOpen(false);
      setSelectedDate(undefined);
      fetchBookings();
    } catch (error) {
      console.error("Error creating booking:", error);
      toast({
        title: "Gabim",
        description: "Nuk u arrit të krijohet rezervimi.",
        variant: "destructive",
      });
    }
  };

  const updateBookingStatus = async (bookingId: string, status: string) => {
    try {
      const { error } = await supabase
        .from("room_bookings")
        .update({ status })
        .eq("id", bookingId);

      if (error) throw error;

      toast({
        title: "Sukses",
        description: `Rezervimi u ${status === "approved" ? "aprovua" : "refuzua"}.`,
      });

      fetchBookings();
    } catch (error) {
      console.error("Error updating booking:", error);
      toast({
        title: "Gabim",
        description: "Nuk u arrit të përditësohet rezervimi.",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive"> = {
      approved: "default",
      pending: "secondary",
      rejected: "destructive",
    };
    const labels: Record<string, string> = {
      approved: "Aprovuar",
      pending: "Në pritje",
      rejected: "Refuzuar",
    };
    return <Badge variant={variants[status] || "secondary"}>{labels[status] || status}</Badge>;
  };

  const formErrors = Object.keys(form.formState.errors).length > 0;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="flex-1 container mx-auto p-4 md:p-8 max-w-7xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
                <FlaskConical className="h-8 w-8 text-primary" />
                Rezervimi i Laboratorëve
              </h1>
              <p className="text-muted-foreground">Rezervoni laboratorët për orë praktike</p>
            </div>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Rezervo Laborator
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Rezervo Laborator</DialogTitle>
              </DialogHeader>

              {formErrors && (
                <Alert variant="destructive" className="mt-2">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Ju lutem korrigjoni gabimet më poshtë.
                  </AlertDescription>
                </Alert>
              )}

              <Form {...form}>
                <form onSubmit={form.handleSubmit(createBooking)} className="space-y-4 pt-4">
                  <FormField
                    control={form.control}
                    name="room_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Laboratori</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Zgjidhni laboratorin" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {laboratories.map((lab) => (
                              <SelectItem key={lab.id} value={lab.id}>
                                <div className="flex items-center gap-2">
                                  <Beaker className="h-4 w-4" />
                                  {lab.name} {lab.capacity && `(${lab.capacity} vende)`}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="booking_date"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Data</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                className={cn(
                                  "w-full justify-start text-left font-normal",
                                  !selectedDate && "text-muted-foreground"
                                )}
                              >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {selectedDate ? format(selectedDate, "dd/MM/yyyy") : "Zgjidhni datën"}
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={selectedDate}
                              onSelect={(date) => {
                                setSelectedDate(date);
                                if (date) {
                                  field.onChange(format(date, "yyyy-MM-dd"));
                                }
                              }}
                              disabled={(date) => date < new Date()}
                              initialFocus
                              className="pointer-events-auto"
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="start_period"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Ora fillimit</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="1"
                              max="8"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="end_period"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Ora mbarimit</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="1"
                              max="8"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="purpose"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Qëllimi</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Qëllimi i rezervimit (p.sh. Praktikë TIK, Laborator Fizike...)"
                            rows={3}
                            {...field}
                          />
                        </FormControl>
                        <div className="flex justify-between">
                          <FormMessage />
                          <span className="text-xs text-muted-foreground">
                            {field.value?.length || 0}/200
                          </span>
                        </div>
                      </FormItem>
                    )}
                  />

                  <Button type="submit" className="w-full">
                    Rezervo
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-4">
          {bookings.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <FlaskConical className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">Nuk ka rezervime për laboratorë.</p>
              </CardContent>
            </Card>
          ) : (
            bookings.map((booking) => (
              <Card key={booking.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Beaker className="h-5 w-5 text-primary" />
                      {booking.rooms?.name}
                    </CardTitle>
                    {getStatusBadge(booking.status)}
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Mësuesi: </span>
                      <span className="font-medium">{booking.profiles?.full_name}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Data: </span>
                      <span className="font-medium">{format(new Date(booking.booking_date), "dd/MM/yyyy")}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Orët: </span>
                      <span className="font-medium">
                        {booking.start_period} - {booking.end_period}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">{booking.purpose}</p>
                  
                  {userRole === "admin" && booking.status === "pending" && (
                    <div className="flex gap-2 pt-2">
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() => updateBookingStatus(booking.id, "approved")}
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Aprovo
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => updateBookingStatus(booking.id, "rejected")}
                      >
                        <X className="h-4 w-4 mr-1" />
                        Refuzo
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default LaboratoryBookings;
