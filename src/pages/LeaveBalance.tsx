import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, Calendar, TrendingDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface LeaveBalance {
  id: string;
  leave_type: string;
  total_days: number;
  used_days: number;
  remaining_days: number;
  academic_year: string;
}

const LeaveBalance = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { toast } = useToast();
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.teacher_id) {
      fetchLeaveBalances();
    }
  }, [profile]);

  const fetchLeaveBalances = async () => {
    try {
      const { data, error } = await supabase
        .from("leave_balance")
        .select("*")
        .eq("teacher_id", profile?.teacher_id)
        .order("leave_type");

      if (error) throw error;
      setBalances(data || []);
    } catch (error) {
      console.error("Error fetching leave balances:", error);
      toast({
        title: "Gabim",
        description: "Nuk u arrit të ngarkohen bilancat e lejeve.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getLeaveTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      sick: "Leje Sëmundjeje",
      vacation: "Pushime Verore",
      personal: "Leje Personale",
      maternity: "Leje Lindjeje",
      unpaid: "Leje pa Pagë",
    };
    return labels[type] || type;
  };

  const calculatePercentage = (used: number, total: number) => {
    return total > 0 ? (used / total) * 100 : 0;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Duke ngarkuar...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-4 md:p-8 max-w-6xl">
        <div className="flex items-center gap-4 mb-6">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Bilanci i Lejeve</h1>
            <p className="text-muted-foreground">Gjurmoni kuotat tuaja të lejeve</p>
          </div>
        </div>

        {balances.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">
                Nuk ka të dhëna për bilancat e lejeve. Kontaktoni administratorin për të konfiguruar kuotat tuaja.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {balances.map((balance) => {
              const percentage = calculatePercentage(balance.used_days, balance.total_days);
              const isLow = balance.remaining_days <= 3 && balance.remaining_days > 0;
              const isExhausted = balance.remaining_days <= 0;

              return (
                <Card key={balance.id} className={isExhausted ? "border-destructive" : isLow ? "border-warning" : ""}>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span>{getLeaveTypeLabel(balance.leave_type)}</span>
                      {isLow && !isExhausted && <TrendingDown className="h-5 w-5 text-warning" />}
                    </CardTitle>
                    <CardDescription>Viti Akademik: {balance.academic_year}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Përdorur</span>
                        <span className="font-medium">
                          {balance.used_days} / {balance.total_days} ditë
                        </span>
                      </div>
                      <Progress value={percentage} className="h-2" />
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t">
                      <span className="text-sm text-muted-foreground">Ditë të Mbetura</span>
                      <span className={`text-2xl font-bold ${
                        isExhausted ? "text-destructive" : isLow ? "text-warning" : "text-primary"
                      }`}>
                        {balance.remaining_days}
                      </span>
                    </div>
                    {isLow && !isExhausted && (
                      <p className="text-sm text-warning">⚠️ Kuota juaj po mbaron!</p>
                    )}
                    {isExhausted && (
                      <p className="text-sm text-destructive">❌ Kuota juaj është shteruar!</p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default LeaveBalance;