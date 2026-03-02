import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft } from "lucide-react";
import { format, isSameDay, parseISO } from "date-fns";
import { useToast } from "@/hooks/use-toast";

interface LeaveRequest {
  id: string;
  start_date: string;
  end_date: string;
  status: string;
  reason: string;
  teacher_id: number;
  profiles?: {
    full_name: string;
  };
}

const CalendarView = () => {
  const navigate = useNavigate();
  const { profile, userRole } = useAuth();
  const { toast } = useToast();
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [selectedDayLeaves, setSelectedDayLeaves] = useState<LeaveRequest[]>([]);

  useEffect(() => {
    fetchLeaves();
  }, [profile, userRole]);

  useEffect(() => {
    if (date) {
      updateSelectedDayLeaves(date);
    }
  }, [date, leaves]);

  const fetchLeaves = async () => {
    try {
      let query = supabase
        .from("leave_requests")
        .select(`
          *,
          profiles:teacher_id (full_name)
        `)
        .in("status", ["approved", "pending"]);

      if (userRole !== "admin") {
        query = query.eq("teacher_id", profile?.teacher_id);
      }

      const { data, error } = await query;

      if (error) throw error;
      setLeaves(data || []);
    } catch (error) {
      console.error("Error fetching leaves:", error);
      toast({
        title: "Gabim",
        description: "Nuk u arrit të ngarkohen lejet.",
        variant: "destructive",
      });
    }
  };

  const updateSelectedDayLeaves = (selectedDate: Date) => {
    const dayLeaves = leaves.filter((leave) => {
      const startDate = parseISO(leave.start_date);
      const endDate = parseISO(leave.end_date);
      return selectedDate >= startDate && selectedDate <= endDate;
    });
    setSelectedDayLeaves(dayLeaves);
  };

  const isDateWithLeave = (checkDate: Date) => {
    return leaves.some((leave) => {
      const startDate = parseISO(leave.start_date);
      const endDate = parseISO(leave.end_date);
      return checkDate >= startDate && checkDate <= endDate;
    });
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      approved: "default",
      pending: "secondary",
      rejected: "destructive",
    };
    const labels: Record<string, string> = {
      approved: "Aprovuar",
      pending: "Në pritje",
      rejected: "Refuzuar",
    };
    return <Badge variant={variants[status] || "outline"}>{labels[status] || status}</Badge>;
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-4 md:p-8 max-w-7xl">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Kalendari i Lejeve</h1>
            <p className="text-muted-foreground">Shihni të gjitha lejet në një pamje kalendarike</p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Kalendari</CardTitle>
            </CardHeader>
            <CardContent className="flex justify-center">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                className="rounded-md border pointer-events-auto"
                modifiers={{
                  leave: (date) => isDateWithLeave(date),
                }}
                modifiersClassNames={{
                  leave: "bg-primary/20 font-bold",
                }}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                Lejet për {date ? format(date, "dd/MM/yyyy") : "..."}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {selectedDayLeaves.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  Nuk ka leje për këtë datë.
                </p>
              ) : (
                <div className="space-y-4">
                  {selectedDayLeaves.map((leave) => (
                    <Card key={leave.id}>
                      <CardContent className="p-4 space-y-2">
                        {userRole === "admin" && leave.profiles && (
                          <p className="font-semibold">{leave.profiles.full_name}</p>
                        )}
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">
                            {format(parseISO(leave.start_date), "dd/MM/yyyy")} -{" "}
                            {format(parseISO(leave.end_date), "dd/MM/yyyy")}
                          </span>
                          {getStatusBadge(leave.status)}
                        </div>
                        <p className="text-sm">{leave.reason}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="mt-6">
          <Button onClick={() => navigate("/leave-request")}>Krijo Kërkesë të Re</Button>
        </div>
      </div>
    </div>
  );
};

export default CalendarView;