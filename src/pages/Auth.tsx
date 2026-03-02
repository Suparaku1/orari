import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { GraduationCap, Lock, User, Mail, ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import Footer from '@/components/Footer';
import ThemeToggle from '@/components/ThemeToggle';

const Auth = () => {
  const { signIn, signUp } = useAuth();
  const [loginData, setLoginData] = useState({ teacherId: '', password: '' });
  const [signupData, setSignupData] = useState({ 
    teacherId: '', 
    fullName: '', 
    email: '', 
    password: '' 
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const teacherId = parseInt(loginData.teacherId);
    if (isNaN(teacherId)) return;
    setIsLoading(true);
    await signIn(teacherId, loginData.password);
    setIsLoading(false);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    const teacherId = parseInt(signupData.teacherId);
    if (isNaN(teacherId)) return;
    setIsLoading(true);
    await signUp(teacherId, signupData.fullName, signupData.email, signupData.password);
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background overflow-hidden">
      {/* Animated background */}
      <div className="fixed inset-0 -z-10">
        <div className="absolute top-20 left-20 w-96 h-96 bg-primary/20 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-float" />
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-accent/20 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-float" style={{ animationDelay: '3s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-radial from-primary/5 to-transparent rounded-full" />
      </div>

      <div className="absolute top-4 right-4 z-10">
        <ThemeToggle />
      </div>
      
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md animate-scale-in">
          <Card className="relative overflow-hidden border-0 shadow-large bg-card/80 backdrop-blur-xl">
            {/* Decorative gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
            
            <CardHeader className="relative space-y-6 text-center pb-2">
              {/* Logo */}
              <div className="relative mx-auto">
                <div className="absolute inset-0 w-20 h-20 bg-gradient-to-br from-primary to-primary/80 rounded-2xl rotate-6 opacity-20" />
                <div className="relative w-20 h-20 bg-gradient-to-br from-primary to-primary/80 rounded-2xl flex items-center justify-center shadow-lg animate-float">
                  <GraduationCap className="w-10 h-10 text-white" />
                </div>
              </div>
              
              <div>
                <CardTitle className="text-2xl font-bold">Shkolla Profesionale Elbasan</CardTitle>
                <CardDescription className="mt-2">Sistemi i Menaxhimit të Orarit</CardDescription>
              </div>
            </CardHeader>
            
            <CardContent className="relative pt-2">
              <Tabs defaultValue="login" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6 bg-muted/50">
                  <TabsTrigger value="login" className="data-[state=active]:bg-background data-[state=active]:shadow-sm">
                    Hyni
                  </TabsTrigger>
                  <TabsTrigger value="signup" className="data-[state=active]:bg-background data-[state=active]:shadow-sm">
                    Regjistrohu
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="login" className="animate-fade-in">
                  <form onSubmit={handleLogin} className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="login-id" className="text-sm font-medium">ID e Mësuesit</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                          id="login-id"
                          type="number"
                          placeholder="1-118"
                          value={loginData.teacherId}
                          onChange={(e) => setLoginData({ ...loginData, teacherId: e.target.value })}
                          required
                          min="1"
                          max="118"
                          className="pl-11 h-12 text-base"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="login-password" className="text-sm font-medium">Fjalëkalimi</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                          id="login-password"
                          type="password"
                          placeholder="Fjalëkalimi juaj"
                          value={loginData.password}
                          onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                          required
                          className="pl-11 h-12 text-base"
                        />
                      </div>
                    </div>
                    <Button type="submit" className="w-full h-12 text-base gap-2 group" disabled={isLoading}>
                      {isLoading ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          Hyni
                          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </>
                      )}
                    </Button>
                    <div className="text-center">
                      <Link to="/forgot-password" className="text-sm text-primary hover:underline font-medium">
                        Keni harruar fjalëkalimin?
                      </Link>
                    </div>
                  </form>
                </TabsContent>
                
                <TabsContent value="signup" className="animate-fade-in">
                  <form onSubmit={handleSignup} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="signup-id" className="text-sm font-medium">ID e Mësuesit</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                          id="signup-id"
                          type="number"
                          placeholder="1-118"
                          value={signupData.teacherId}
                          onChange={(e) => setSignupData({ ...signupData, teacherId: e.target.value })}
                          required
                          min="1"
                          max="118"
                          className="pl-11 h-12 text-base"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-name" className="text-sm font-medium">Emri i Plotë</Label>
                      <div className="relative">
                        <Sparkles className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                          id="signup-name"
                          placeholder="Emri Mbiemri"
                          value={signupData.fullName}
                          onChange={(e) => setSignupData({ ...signupData, fullName: e.target.value })}
                          required
                          className="pl-11 h-12 text-base"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-email" className="text-sm font-medium">Email (opsional)</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                          id="signup-email"
                          type="email"
                          placeholder="email@example.com"
                          value={signupData.email}
                          onChange={(e) => setSignupData({ ...signupData, email: e.target.value })}
                          className="pl-11 h-12 text-base"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-password" className="text-sm font-medium">Fjalëkalimi</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                          id="signup-password"
                          type="password"
                          placeholder="Krijoni një fjalëkalim"
                          value={signupData.password}
                          onChange={(e) => setSignupData({ ...signupData, password: e.target.value })}
                          required
                          minLength={6}
                          className="pl-11 h-12 text-base"
                        />
                      </div>
                    </div>
                    <Button type="submit" className="w-full h-12 text-base gap-2 group" disabled={isLoading}>
                      {isLoading ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          Regjistrohu
                          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </>
                      )}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
          
          {/* Bottom decorative text */}
          <p className="text-center mt-6 text-sm text-muted-foreground animate-fade-in" style={{ animationDelay: '0.3s' }}>
            Administratori i sistemit: <span className="font-medium text-foreground">ID 1 - Juljan Kasapi</span>
          </p>
        </div>
      </div>
      
      <Footer />
    </div>
  );
};

export default Auth;
