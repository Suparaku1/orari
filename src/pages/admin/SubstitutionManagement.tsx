import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, UserCheck, AlertTriangle, Calendar, Clock, User, Download, Filter, Printer } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import Footer from "@/components/Footer";
import { notifySubstituteTeacher } from "@/lib/notifications";
import { exportSubstitutionsToExcel } from "@/lib/exportUtils";
import { exportSubstitutionsToPDF } from "@/lib/pdfExport";

interface Substitution {
  id: string;
  substitution_date: string;
  original_teacher_id: number | null;
  substitute_teacher_id: number | null;
  schedule_entry_id: string | null;
  status: string;
  notes: string | null;
  created_at: string;
}

interface ScheduleEntry {
  id: string;
  day: string;
  period: number;
  teacher_id: number | null;
  teacher_id_2: number | null;
  class_id: string;
}

interface Teacher {
  teacher_id: number;
  full_name: string;
}

const SubstitutionManagement = () => {
  const navigate = useNavigate();
  const { userRole } = useAuth();
  const { toast } = useToast();
  const [substitutions, setSubstitutions] = useState<Substitution[]>([]);
  const [scheduleEntries, setScheduleEntries] = useState<ScheduleEntry[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<{id: string; name: string}[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  useEffect(() => {
    if (userRole !== "admin") {
      navigate("/dashboard");
      return;
    }
    fetchData();
  }, [userRole, navigate]);

  const fetchData = async () => {
    try {
      const [subsResult, scheduleResult, teachersResult, classesResult] = await Promise.all([
        supabase.from("substitutions").select("*").order("substitution_date", { ascending: false }),
        supabase.from("schedule_entries").select("*"),
        supabase.from("profiles").select("teacher_id, full_name").order("full_name"),
        supabase.from("classes").select("id, name"),
      ]);

      if (subsResult.data) setSubstitutions(subsResult.data);
      if (scheduleResult.data) setScheduleEntries(scheduleResult.data);
      if (teachersResult.data) setTeachers(teachersResult.data);
      if (classesResult.data) setClasses(classesResult.data);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getTeacherName = (teacherId: number | null) => {
    if (!teacherId) return "E pacaktuar";
    const teacher = teachers.find(t => t.teacher_id === teacherId);
    return teacher ? teacher.full_name : `ID: ${teacherId}`;
  };

  // Get available teachers for a specific substitution (teachers free at that day/period)
  const getAvailableTeachers = (sub: Substitution) => {
    // Find the schedule entry for this substitution
    const scheduleEntry = scheduleEntries.find(se => se.id === sub.schedule_entry_id);
    if (!scheduleEntry) {
      // If no schedule entry, return all teachers except original
      return teachers.filter(t => t.teacher_id !== sub.original_teacher_id);
    }

    // Get the day of week from the substitution date
    const subDate = new Date(sub.substitution_date);
    const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][subDate.getDay()];
    const period = scheduleEntry.period;

    // Find teachers who are busy at this day/period
    const busyTeacherIds = new Set<number>();
    scheduleEntries
      .filter(se => se.day === dayOfWeek && se.period === period)
      .forEach(se => {
        if (se.teacher_id) busyTeacherIds.add(se.teacher_id);
        if (se.teacher_id_2) busyTeacherIds.add(se.teacher_id_2);
      });

    // Return teachers who are NOT busy and NOT the original teacher
    return teachers.filter(t => 
      t.teacher_id !== sub.original_teacher_id && 
      !busyTeacherIds.has(t.teacher_id)
    );
  };

  // Get schedule entry info for display
  const getScheduleInfo = (sub: Substitution) => {
    const scheduleEntry = scheduleEntries.find(se => se.id === sub.schedule_entry_id);
    if (!scheduleEntry) return null;
    return {
      day: scheduleEntry.day,
      period: scheduleEntry.period
    };
  };

  const dayLabels: Record<string, string> = {
    monday: 'E Hënë',
    tuesday: 'E Martë',
    wednesday: 'E Mërkurë',
    thursday: 'E Enjte',
    friday: 'E Premte',
  };

  const getClassName = (scheduleEntryId: string | null) => {
    if (!scheduleEntryId) return "";
    const entry = scheduleEntries.find(se => se.id === scheduleEntryId);
    if (!entry) return "";
    const cls = classes.find(c => c.id === entry.class_id);
    return cls ? cls.name : "";
  };

  const updateSubstitution = async (id: string, substituteId: number) => {
    try {
      const substitution = substitutions.find(s => s.id === id);
      const { error } = await supabase
        .from("substitutions")
        .update({ 
          substitute_teacher_id: substituteId, 
          status: "confirmed",
          confirmed_at: new Date().toISOString()
        })
        .eq("id", id);

      if (error) throw error;

      // Send notification to substitute teacher (in-app)
      if (substitution) {
        const scheduleInfo = getScheduleInfo(substitution);
        const className = getClassName(substitution.schedule_entry_id);
        await notifySubstituteTeacher(
          substituteId,
          substitution.substitution_date,
          className || "Klasa",
          scheduleInfo?.period || 1
        );
        
        // Send email notification via webhook
        try {
          await supabase.functions.invoke('substitution-webhook', {
            body: {
              substitution: {
                ...substitution,
                substitute_teacher_id: substituteId,
                status: 'confirmed'
              }
            }
          });
        } catch (emailError) {
          console.error("Email notification error:", emailError);
          // Don't fail the whole operation if email fails
        }
      }

      toast({
        title: "Sukses",
        description: "Zëvendësimi u caktua me sukses dhe mësuesi u njoftua me email.",
      });
      fetchData();
    } catch (error) {
      console.error("Error updating substitution:", error);
      toast({
        title: "Gabim",
        description: "Nuk u arrit të përditësohet zëvendësimi.",
        variant: "destructive",
      });
    }
  };

  // Filter substitutions based on date and status
  const filteredSubstitutions = substitutions.filter(sub => {
    if (dateFilter && !sub.substitution_date.includes(dateFilter)) return false;
    if (statusFilter !== "all" && sub.status !== statusFilter) return false;
    return true;
  });

  const handleExportExcel = () => {
    exportSubstitutionsToExcel(filteredSubstitutions, teachers);
    toast({ title: "Sukses", description: "Zëvendësimet u eksportuan në Excel." });
  };

  const handleExportPDF = () => {
    const month = dateFilter ? format(new Date(dateFilter), 'MMMM yyyy') : undefined;
    exportSubstitutionsToPDF(filteredSubstitutions, teachers, month);
    toast({ title: "Sukses", description: "PDF u hap për printim." });
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive"> = {
      confirmed: "default",
      pending: "secondary",
      cancelled: "destructive",
    };
    const labels: Record<string, string> = {
      confirmed: "Konfirmuar",
      pending: "Në pritje",
      cancelled: "Anuluar",
    };
    return <Badge variant={variants[status] || "secondary"}>{labels[status] || status}</Badge>;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Duke ngarkuar...</p>
      </div>
    );
  }

  const pendingSubstitutions = filteredSubstitutions.filter(s => s.status === "pending");
  const confirmedSubstitutions = filteredSubstitutions.filter(s => s.status === "confirmed");

  // Statistics
  const stats = {
    total: substitutions.length,
    pending: substitutions.filter(s => s.status === "pending").length,
    confirmed: substitutions.filter(s => s.status === "confirmed").length,
    cancelled: substitutions.filter(s => s.status === "cancelled").length,
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="flex-1 container mx-auto p-4 md:p-8 max-w-7xl">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/admin")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
                <UserCheck className="h-8 w-8 text-primary" />
                Menaxhimi i Zëvendësimeve
              </h1>
              <p className="text-muted-foreground">Caktoni zëvendësues për orët bosh</p>
            </div>
          </div>
          <Button onClick={handleExportPDF} variant="outline">
            <Printer className="h-4 w-4 mr-2" />
            Printo PDF
          </Button>
          <Button onClick={handleExportExcel} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Eksporto Excel
          </Button>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold">{stats.total}</p>
              <p className="text-sm text-muted-foreground">Gjithsej</p>
            </CardContent>
          </Card>
          <Card className="border-warning/50">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-warning">{stats.pending}</p>
              <p className="text-sm text-muted-foreground">Në Pritje</p>
            </CardContent>
          </Card>
          <Card className="border-success/50">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-success">{stats.confirmed}</p>
              <p className="text-sm text-muted-foreground">Konfirmuar</p>
            </CardContent>
          </Card>
          <Card className="border-destructive/50">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-destructive">{stats.cancelled}</p>
              <p className="text-sm text-muted-foreground">Anuluar</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4 mb-6">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-40"
              placeholder="Filtro datën"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Statusi" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Të gjitha</SelectItem>
              <SelectItem value="pending">Në pritje</SelectItem>
              <SelectItem value="confirmed">Konfirmuar</SelectItem>
              <SelectItem value="cancelled">Anuluar</SelectItem>
            </SelectContent>
          </Select>
          {(dateFilter || statusFilter !== "all") && (
            <Button variant="ghost" size="sm" onClick={() => { setDateFilter(""); setStatusFilter("all"); }}>
              Pastro filtrat
            </Button>
          )}
        </div>

        {pendingSubstitutions.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              Zëvendësime në Pritje ({pendingSubstitutions.length})
            </h2>
            <div className="grid gap-4">
              {pendingSubstitutions.map((sub) => {
                const scheduleInfo = getScheduleInfo(sub);
                const availableTeachers = getAvailableTeachers(sub);
                
                return (
                  <Card key={sub.id} className="border-warning/50">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg flex items-center gap-2">
                          <Calendar className="h-5 w-5" />
                          {format(new Date(sub.substitution_date), "dd/MM/yyyy")}
                          {scheduleInfo && (
                            <>
                              <Badge variant="outline">{dayLabels[scheduleInfo.day] || scheduleInfo.day}</Badge>
                              <Badge variant="secondary">Ora {scheduleInfo.period}</Badge>
                            </>
                          )}
                        </CardTitle>
                        {getStatusBadge(sub.status)}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Mësuesi origjinal: </span>
                          <span className="font-medium">{getTeacherName(sub.original_teacher_id)}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Krijuar: </span>
                          <span className="font-medium">{format(new Date(sub.created_at), "dd/MM/yyyy HH:mm")}</span>
                        </div>
                      </div>
                      {sub.notes && (
                        <p className="text-sm text-muted-foreground bg-muted p-2 rounded">{sub.notes}</p>
                      )}
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-success">
                          Mësues të lirë në këtë orë: {availableTeachers.length}
                        </p>
                        <div className="flex items-center gap-2">
                          <Select onValueChange={(value) => updateSubstitution(sub.id, parseInt(value))}>
                            <SelectTrigger className="flex-1">
                              <SelectValue placeholder="Zgjidhni zëvendësuesin (vetëm të lirë)" />
                            </SelectTrigger>
                            <SelectContent>
                              {availableTeachers.length === 0 ? (
                                <SelectItem value="none" disabled>
                                  Nuk ka mësues të lirë
                                </SelectItem>
                              ) : (
                                availableTeachers.map((teacher) => (
                                  <SelectItem key={teacher.teacher_id} value={teacher.teacher_id.toString()}>
                                    <div className="flex items-center gap-2">
                                      <User className="h-4 w-4" />
                                      ID: {teacher.teacher_id} - {teacher.full_name}
                                    </div>
                                  </SelectItem>
                                ))
                              )}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Historiku i Zëvendësimeve
          </h2>
          {confirmedSubstitutions.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <UserCheck className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">Nuk ka zëvendësime të konfirmuara.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {confirmedSubstitutions.map((sub) => (
                <Card key={sub.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div>
                          <p className="font-medium">{format(new Date(sub.substitution_date), "dd/MM/yyyy")}</p>
                          <p className="text-sm text-muted-foreground">
                            {getTeacherName(sub.original_teacher_id)} → {getTeacherName(sub.substitute_teacher_id)}
                          </p>
                        </div>
                      </div>
                      {getStatusBadge(sub.status)}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default SubstitutionManagement;
