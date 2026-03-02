import { Heart, GraduationCap } from "lucide-react";

const Footer = () => {
  return (
    <footer className="relative border-t bg-gradient-to-r from-card via-card to-primary/5 py-6 mt-auto overflow-hidden">
      {/* Decorative elements */}
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMzLjMxNCAwIDYgMi42ODYgNiA2cy0yLjY4NiA2LTYgNi02LTIuNjg2LTYtNiAyLjY4Ni02IDYtNiIgc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9rZS1vcGFjaXR5PSIuMDMiLz48L2c+PC9zdmc+')] opacity-50" />
      
      <div className="container mx-auto px-4 relative">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Logo and School */}
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-primary to-primary/80 text-white shadow-lg">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-foreground">Shkolla Profesionale Elbasan</p>
              <p className="text-xs text-muted-foreground">Sistemi i Menaxhimit të Orarit</p>
            </div>
          </div>

          {/* Creator */}
          <div className="text-center md:text-right">
            <p className="text-sm text-muted-foreground flex items-center justify-center md:justify-end gap-1.5">
              Krijuar me 
              <Heart className="w-4 h-4 text-destructive fill-destructive animate-pulse" /> 
              nga
              <span className="font-semibold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Esmerald Suparaku
              </span>
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              © {new Date().getFullYear()} • Të gjitha të drejtat e rezervuara
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
