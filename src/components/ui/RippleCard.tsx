import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface RippleEffect {
  x: number;
  y: number;
  id: number;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

interface RippleCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  onClick: () => void;
  gradient?: 'primary' | 'accent' | 'success' | 'warning';
  className?: string;
}

const RippleCard = ({ title, description, icon, onClick, gradient = 'primary', className = '' }: RippleCardProps) => {
  const [ripples, setRipples] = useState<RippleEffect[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [isHovered, setIsHovered] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const particleAnimationRef = useRef<number>();

  const gradientClasses = {
    primary: 'from-primary/10 to-primary/5 hover:from-primary/20 hover:to-primary/10 border-primary/30',
    accent: 'from-accent/10 to-accent/5 hover:from-accent/20 hover:to-accent/10 border-accent/30',
    success: 'from-success/10 to-success/5 hover:from-success/20 hover:to-success/10 border-success/30',
    warning: 'from-warning/10 to-warning/5 hover:from-warning/20 hover:to-warning/10 border-warning/30',
  };

  const iconBgClasses = {
    primary: 'from-primary to-primary/80',
    accent: 'from-accent to-accent/80',
    success: 'from-success to-success/80',
    warning: 'from-warning to-warning/80',
  };

  const rippleColors = {
    primary: 'bg-primary/30',
    accent: 'bg-accent/30',
    success: 'bg-success/30',
    warning: 'bg-warning/30',
  };

  const particleColors = {
    primary: ['hsl(217, 91%, 60%)', 'hsl(217, 91%, 70%)', 'hsl(260, 84%, 60%)'],
    accent: ['hsl(24, 95%, 53%)', 'hsl(24, 95%, 63%)', 'hsl(340, 82%, 52%)'],
    success: ['hsl(160, 84%, 39%)', 'hsl(160, 84%, 49%)', 'hsl(172, 66%, 50%)'],
    warning: ['hsl(38, 92%, 50%)', 'hsl(38, 92%, 60%)', 'hsl(45, 93%, 47%)'],
  };

  // Handle ripple effect on click
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;

    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const newRipple = { x, y, id: Date.now() };
    setRipples(prev => [...prev, newRipple]);

    // Remove ripple after animation
    setTimeout(() => {
      setRipples(prev => prev.filter(r => r.id !== newRipple.id));
    }, 600);

    onClick();
  };

  // Handle particle effect on hover
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current || !isHovered) return;

    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Add new particles occasionally
    if (Math.random() > 0.7) {
      const colors = particleColors[gradient];
      const newParticle: Particle = {
        id: Date.now() + Math.random(),
        x,
        y,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4 - 2,
        life: 1,
        color: colors[Math.floor(Math.random() * colors.length)],
      };
      setParticles(prev => [...prev.slice(-20), newParticle]);
    }
  };

  // Animate particles
  useEffect(() => {
    if (particles.length === 0) return;

    const animate = () => {
      setParticles(prev => 
        prev
          .map(p => ({
            ...p,
            x: p.x + p.vx,
            y: p.y + p.vy,
            vy: p.vy + 0.1, // gravity
            life: p.life - 0.02,
          }))
          .filter(p => p.life > 0)
      );
      particleAnimationRef.current = requestAnimationFrame(animate);
    };

    particleAnimationRef.current = requestAnimationFrame(animate);

    return () => {
      if (particleAnimationRef.current) {
        cancelAnimationFrame(particleAnimationRef.current);
      }
    };
  }, [particles.length > 0]);

  return (
    <Card
      ref={cardRef}
      className={`
        group cursor-pointer relative overflow-hidden
        transition-all duration-500 ease-out
        hover:-translate-y-3 hover:shadow-large
        bg-gradient-to-br ${gradientClasses[gradient]}
        border-2 backdrop-blur-sm
        ${className}
      `}
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setParticles([]);
      }}
      onMouseMove={handleMouseMove}
    >
      {/* Background glow effect */}
      <div className={`
        absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500
        bg-gradient-to-br from-transparent via-transparent to-foreground/5
      `} />
      
      {/* Shimmer effect */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-foreground/5 to-transparent skew-x-12" />
      </div>

      {/* Ripple effects */}
      {ripples.map(ripple => (
        <span
          key={ripple.id}
          className={`absolute ${rippleColors[gradient]} rounded-full animate-ripple pointer-events-none`}
          style={{
            left: ripple.x,
            top: ripple.y,
            transform: 'translate(-50%, -50%)',
          }}
        />
      ))}

      {/* Particle effects */}
      {particles.map(particle => (
        <div
          key={particle.id}
          className="absolute w-2 h-2 rounded-full pointer-events-none"
          style={{
            left: particle.x,
            top: particle.y,
            backgroundColor: particle.color,
            opacity: particle.life,
            transform: `scale(${particle.life})`,
            boxShadow: `0 0 ${particle.life * 10}px ${particle.color}`,
          }}
        />
      ))}

      <CardHeader className="pb-3 relative z-10">
        <CardTitle className="flex items-center gap-3 text-lg">
          <div className={`
            p-2.5 rounded-xl bg-gradient-to-br ${iconBgClasses[gradient]}
            text-primary-foreground shadow-lg
            transform group-hover:scale-110 group-hover:rotate-6
            transition-all duration-300 ease-out
          `}>
            {icon}
          </div>
          <span className="group-hover:translate-x-1 transition-transform duration-300 font-semibold">
            {title}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="relative z-10">
        <p className="text-muted-foreground text-sm leading-relaxed">
          {description}
        </p>
      </CardContent>

      {/* Corner decoration */}
      <div className={`
        absolute -bottom-4 -right-4 w-24 h-24 rounded-full
        bg-gradient-to-br ${iconBgClasses[gradient]} opacity-10
        group-hover:scale-150 group-hover:opacity-20
        transition-all duration-500 ease-out
      `} />
    </Card>
  );
};

export default RippleCard;
