import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { GraduationCap, Calendar, Users, FileText, Info, ArrowRight, Sparkles, Shield, Clock, Play, Zap, BookOpen } from 'lucide-react';
import Footer from '@/components/Footer';
import ThemeToggle from '@/components/ThemeToggle';
import AnimatedHero from '@/components/layout/AnimatedHero';

const Index = () => {
  const { user, profile, userRole, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user && profile) {
      if (userRole === 'admin') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    }
  }, [user, profile, userRole, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-20 h-20 border-4 border-primary/30 rounded-full" />
            <div className="absolute inset-0 w-20 h-20 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            <div className="absolute inset-2 w-16 h-16 border-4 border-accent/30 rounded-full" />
            <div className="absolute inset-2 w-16 h-16 border-4 border-accent border-b-transparent rounded-full animate-spin" style={{ animationDirection: 'reverse' }} />
          </div>
          <p className="text-muted-foreground animate-pulse font-medium">Duke ngarkuar...</p>
        </div>
      </div>
    );
  }

  const features = [
    {
      icon: Calendar,
      title: 'Menaxhim i Orarit',
      description: 'Krijoni dhe menaxhoni orarin e plotë për të gjitha klasat dhe drejtimet e shkollës.',
      gradient: 'from-primary to-blue-600',
    },
    {
      icon: FileText,
      title: 'Kërkesat për Leje',
      description: 'Mësuesit mund të kërkojnë leje dhe administratorët mund të aprovojnë ose refuzojnë.',
      gradient: 'from-accent to-orange-600',
    },
    {
      icon: Users,
      title: 'Zëvendësimet',
      description: 'Menaxhoni automatikisht zëvendësimet kur mësuesit marrin leje nga puna.',
      gradient: 'from-success to-emerald-600',
    },
  ];

  const stats = [
    { icon: Users, value: '118+', label: 'Mësues' },
    { icon: Clock, value: '24/7', label: 'Aksesueshmëri' },
    { icon: Shield, value: '100%', label: 'Siguri' },
  ];

  const additionalFeatures = [
    { icon: Zap, title: 'I Shpejtë', description: 'Ndërfaqe e optimizuar për përdorim të shpejtë' },
    { icon: BookOpen, title: 'I Lehtë', description: 'Dizajn intuitiv për të gjithë përdoruesit' },
    { icon: Shield, title: 'I Sigurt', description: 'Të dhënat tuaja janë të mbrojtura' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background overflow-hidden">
      {/* Header */}
      <header className="relative border-b bg-card/80 backdrop-blur-xl z-20 sticky top-0">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3 animate-fade-in">
            <div className="p-2.5 bg-gradient-to-br from-primary to-primary/80 rounded-xl shadow-lg">
              <GraduationCap className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">Shkolla Profesionale Elbasan</h1>
              <p className="text-sm text-muted-foreground">Sistemi i Menaxhimit të Orarit</p>
            </div>
          </div>
          <div className="flex items-center gap-3 animate-fade-in">
            <ThemeToggle />
            <Button variant="ghost" onClick={() => navigate('/about')} className="hidden sm:flex">
              <Info className="w-4 h-4 mr-2" />
              Rreth
            </Button>
            <Button onClick={() => navigate('/auth')} className="gap-2 group">
              Hyni në Sistem
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section with Animated Background */}
      <main className="flex-1">
        <AnimatedHero className="min-h-[80vh] flex items-center">
          <section className="container mx-auto px-4 py-20">
            <div className="text-center max-w-4xl mx-auto mb-16">
              <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-8 animate-fade-in-down border border-primary/20">
                <Sparkles className="w-4 h-4 animate-pulse" />
                Sistemi më i avancuar për menaxhimin e orarit shkollor
              </div>
              
              <h2 className="text-5xl md:text-6xl lg:text-7xl font-bold mb-8 animate-fade-in-up leading-tight">
                Mirë se vini në{' '}
                <span className="bg-gradient-to-r from-primary via-accent to-success bg-clip-text text-transparent animate-gradient-text">
                  Sistemin e Orarit
                </span>
              </h2>
              
              <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto animate-fade-in-up leading-relaxed" style={{ animationDelay: '0.2s' }}>
                Një platformë e plotë për menaxhimin e orarit shkollor, lejeve të mësuesve dhe zëvendësimeve.
                Krijuar specifikisht për Shkollën Profesionale Elbasan.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                <Button 
                  size="lg" 
                  onClick={() => navigate('/auth')}
                  className="text-lg px-8 py-6 gap-2 group relative overflow-hidden"
                >
                  <span className="relative z-10 flex items-center gap-2">
                    <Play className="w-5 h-5" />
                    Filloni Tani
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </span>
                </Button>
                <Button 
                  size="lg" 
                  variant="outline"
                  onClick={() => navigate('/about')}
                  className="text-lg px-8 py-6 group"
                >
                  Mësoni Më Shumë
                  <ArrowRight className="w-5 h-5 opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                </Button>
              </div>
            </div>

            {/* Stats */}
            <div className="flex flex-wrap justify-center gap-8 mb-20 animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
              {stats.map((stat, index) => (
                <div 
                  key={index} 
                  className="group flex items-center gap-4 px-8 py-5 rounded-2xl bg-card/80 backdrop-blur-sm border shadow-soft hover:shadow-large transition-all duration-300 hover:-translate-y-1"
                >
                  <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 group-hover:scale-110 transition-transform duration-300">
                    <stat.icon className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-3xl font-bold">{stat.value}</p>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </AnimatedHero>

        {/* Features Grid */}
        <section className="container mx-auto px-4 py-20">
          <div className="text-center mb-16">
            <h3 className="text-3xl md:text-4xl font-bold mb-4">Veçori Kryesore</h3>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Zbuloni aftësitë e sistemit tonë të menaxhimit të orarit
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto mb-20">
            {features.map((feature, index) => (
              <div 
                key={index}
                className="group relative overflow-hidden rounded-3xl p-8 bg-card border shadow-soft hover:shadow-large transition-all duration-500 hover:-translate-y-3 animate-fade-in-up"
                style={{ animationDelay: `${0.5 + index * 0.1}s` }}
              >
                {/* Gradient background on hover */}
                <div className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-500`} />
                
                {/* Particle effect on hover */}
                <div className="absolute inset-0 overflow-hidden">
                  {[...Array(5)].map((_, i) => (
                    <div
                      key={i}
                      className={`absolute w-2 h-2 rounded-full bg-gradient-to-br ${feature.gradient} opacity-0 group-hover:opacity-60 transition-all duration-1000`}
                      style={{
                        left: `${20 + i * 15}%`,
                        top: `${30 + i * 10}%`,
                        transform: `translateY(${i * 10}px)`,
                        transitionDelay: `${i * 100}ms`,
                      }}
                    />
                  ))}
                </div>
                
                {/* Icon */}
                <div className={`relative inline-flex p-4 rounded-2xl bg-gradient-to-br ${feature.gradient} text-primary-foreground shadow-lg mb-6 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300`}>
                  <feature.icon className="w-7 h-7" />
                </div>
                
                {/* Content */}
                <h3 className="text-2xl font-bold mb-3 group-hover:text-primary transition-colors">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
                
                {/* Decorative circle */}
                <div className={`absolute -right-8 -bottom-8 w-32 h-32 rounded-full bg-gradient-to-br ${feature.gradient} opacity-5 group-hover:opacity-15 group-hover:scale-150 transition-all duration-500`} />
              </div>
            ))}
          </div>

          {/* Additional features row */}
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto mb-20">
            {additionalFeatures.map((feature, index) => (
              <div
                key={index}
                className="flex items-center gap-4 p-5 rounded-2xl bg-muted/50 hover:bg-muted transition-colors duration-300 animate-fade-in-up"
                style={{ animationDelay: `${0.8 + index * 0.1}s` }}
              >
                <div className="p-2.5 rounded-xl bg-primary/10">
                  <feature.icon className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h4 className="font-semibold">{feature.title}</h4>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Info Section */}
          <div className="max-w-4xl mx-auto animate-fade-in-up" style={{ animationDelay: '1s' }}>
            <div className="relative overflow-hidden rounded-3xl p-10 bg-gradient-to-br from-card via-card to-primary/5 border shadow-medium">
              <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMzLjMxNCAwIDYgMi42ODYgNiA2cy0yLjY4NiA2LTYgNi02LTIuNjg2LTYtNiAyLjY4Ni02IDYtNiIgc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9rZS1vcGFjaXR5PSIuMDMiLz48L2c+PC9zdmc+')] opacity-50" />
              
              {/* Morphing shape */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-primary/10 to-accent/10 animate-morph opacity-50" />
              
              <div className="relative">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2.5 rounded-xl bg-gradient-to-br from-accent to-orange-600 text-primary-foreground shadow-lg">
                    <Info className="w-5 h-5" />
                  </div>
                  <h3 className="text-2xl font-bold">Si Funksionon?</h3>
                </div>
                
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="group p-6 rounded-2xl bg-background/50 backdrop-blur-sm border hover:border-primary/30 transition-colors duration-300">
                    <h4 className="font-bold text-lg mb-3 text-primary">Për Administratorë</h4>
                    <p className="text-muted-foreground">
                      Krijoni orarin e javës për çdo klasë, shqyrtoni kërkesat për leje, dhe caktoni zëvendësues kur është e nevojshme.
                    </p>
                  </div>
                  <div className="group p-6 rounded-2xl bg-background/50 backdrop-blur-sm border hover:border-accent/30 transition-colors duration-300">
                    <h4 className="font-bold text-lg mb-3 text-accent">Për Mësues</h4>
                    <p className="text-muted-foreground">
                      Shikoni orarin tuaj personal, paraqitni kërkesa për leje, dhe merrni njoftimet për ndryshimet në orar.
                    </p>
                  </div>
                </div>
                
                <p className="mt-6 text-sm text-muted-foreground text-center">
                  <strong className="text-foreground">Shënim:</strong> Administratori i sistemit është mësuesi me ID 1 (Juljan Kasapi).
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
      
      <Footer />
    </div>
  );
};

export default Index;
