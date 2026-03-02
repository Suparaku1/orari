import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Lock, CheckCircle } from "lucide-react";
import Footer from "@/components/Footer";

const ResetPassword = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    // Check if we have access token in URL
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const accessToken = hashParams.get("access_token");
    
    if (!accessToken) {
      toast({
        title: "Link i pavlefshëm",
        description: "Linku i rivendosjes ka skaduar ose është i pavlefshëm.",
        variant: "destructive",
      });
    }
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast({
        title: "Gabim",
        description: "Fjalëkalimet nuk përputhen.",
        variant: "destructive",
      });
      return;
    }

    if (password.length < 6) {
      toast({
        title: "Gabim",
        description: "Fjalëkalimi duhet të jetë të paktën 6 karaktere.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });

      if (error) throw error;

      setSuccess(true);
      toast({
        title: "Sukses",
        description: "Fjalëkalimi u ndryshua me sukses.",
      });
      
      setTimeout(() => navigate("/auth"), 3000);
    } catch (error: any) {
      toast({
        title: "Gabim",
        description: error.message || "Nuk u arrit të ndryshohet fjalëkalimi.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-primary/10 via-background to-accent/10">
      <div className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-medium">
          <CardHeader className="space-y-4 text-center">
            <div className="mx-auto w-16 h-16 bg-primary rounded-full flex items-center justify-center">
              {success ? (
                <CheckCircle className="w-8 h-8 text-primary-foreground" />
              ) : (
                <Lock className="w-8 h-8 text-primary-foreground" />
              )}
            </div>
            <div>
              <CardTitle className="text-2xl">
                {success ? "Fjalëkalimi u Ndryshua" : "Rivendosni Fjalëkalimin"}
              </CardTitle>
              <CardDescription>
                {success
                  ? "Do të ridrejtoheni automatikisht..."
                  : "Shkruani fjalëkalimin tuaj të ri"}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {success ? (
              <div className="text-center">
                <p className="text-muted-foreground">
                  Fjalëkalimi juaj u ndryshua me sukses. Tani mund të hyni me fjalëkalimin e ri.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="password">Fjalëkalimi i Ri</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Të paktën 6 karaktere"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Konfirmo Fjalëkalimin</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Rishkruani fjalëkalimin"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={6}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Duke ndryshuar..." : "Ndrysho Fjalëkalimin"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
      <Footer />
    </div>
  );
};

export default ResetPassword;
