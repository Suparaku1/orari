import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, GraduationCap, Code, Heart, Users, Calendar, Shield } from "lucide-react";
import Footer from "@/components/Footer";

const About = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: Calendar,
      title: "Menaxhim Orari",
      description: "Krijimi dhe menaxhimi i orareve mësimore për të gjitha klasat dhe drejtimet."
    },
    {
      icon: Users,
      title: "Menaxhim Lejesh",
      description: "Sistemi i plotë për kërkesa lejesh, aprovime dhe zëvendësime automatike."
    },
    {
      icon: Shield,
      title: "Siguri e Lartë",
      description: "Autentikim i sigurt me role të ndryshme për admin dhe mësues."
    }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-primary/10 via-background to-accent/10">
      <div className="flex-1 container mx-auto p-4 md:p-8 max-w-4xl">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Kthehu
        </Button>

        <div className="text-center mb-8">
          <div className="mx-auto w-20 h-20 bg-primary rounded-full flex items-center justify-center mb-4">
            <GraduationCap className="w-10 h-10 text-primary-foreground" />
          </div>
          <h1 className="text-4xl font-bold text-foreground mb-2">
            Sistemi i Menaxhimit të Orarit
          </h1>
          <p className="text-xl text-muted-foreground">
            Shkolla Profesionale Elbasan
          </p>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Code className="h-5 w-5" />
              Rreth Sistemit
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              Ky sistem u krijua për të lehtësuar menaxhimin e orareve mësimore, 
              kërkesave për leje dhe zëvendësimeve në Shkollën Profesionale Elbasan.
            </p>
            <p className="text-muted-foreground">
              Sistemi mbështet 8 drejtimeve me 118 mësues dhe ofron funksionalitete 
              të plota për administrim të efikshëm të burimeve njerëzore arsimore.
            </p>
          </CardContent>
        </Card>

        <div className="grid gap-4 md:grid-cols-3 mb-6">
          {features.map((feature, index) => (
            <Card key={index}>
              <CardContent className="pt-6">
                <feature.icon className="h-10 w-10 text-primary mb-4" />
                <h3 className="font-semibold mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="pt-6">
            <div className="flex items-center justify-center gap-2 text-center">
              <Heart className="h-5 w-5 text-destructive fill-destructive" />
              <span className="text-lg">
                Krijuar me dashuri nga{" "}
                <span className="font-bold text-primary">Esmerald Suparaku</span>
              </span>
            </div>
            <p className="text-center text-sm text-muted-foreground mt-2">
              Mësues në Shkollën Profesionale Elbasan
            </p>
          </CardContent>
        </Card>

        <div className="mt-6 text-center">
          <p className="text-sm text-muted-foreground">
            Versioni 1.0 • © {new Date().getFullYear()} Shkolla Profesionale Elbasan
          </p>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default About;
