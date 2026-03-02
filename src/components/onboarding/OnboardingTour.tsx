import { useState, useEffect } from 'react';
import Joyride, { Step, CallBackProps, STATUS, ACTIONS, EVENTS } from 'react-joyride';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X, ChevronRight, ChevronLeft } from 'lucide-react';

interface OnboardingTourProps {
  run?: boolean;
  onComplete?: () => void;
}

const teacherSteps: Step[] = [
  {
    target: 'body',
    content: 'Mirë se vini në Sistemin e Menaxhimit të Orarit! Le t\'ju tregojmë veçoritë kryesore.',
    placement: 'center',
    disableBeacon: true,
  },
  {
    target: '[data-tour="quick-actions"]',
    content: 'Këtu janë veprimet e shpejta - mund të kërkoni leje ose të shikoni orarin tuaj me një klikim.',
    placement: 'bottom',
  },
  {
    target: '[data-tour="services-grid"]',
    content: 'Këtu gjeni të gjitha shërbimet: orari, lejet, mesazhet, dokumentet dhe më shumë.',
    placement: 'top',
  },
  {
    target: '[data-tour="announcements"]',
    content: 'Njoftimet dhe lajmet e fundit do të shfaqen këtu. Mos harroni t\'i kontrolloni rregullisht!',
    placement: 'top',
  },
  {
    target: '[data-tour="sidebar-toggle"]',
    content: 'Përdorni këtë buton për të hapur/mbyllur menunë anësore në çdo kohë.',
    placement: 'right',
  },
  {
    target: '[data-tour="theme-toggle"]',
    content: 'Ndryshoni midis temës së ndritshme dhe të errët sipas preferencave tuaja.',
    placement: 'bottom',
  },
];

const adminSteps: Step[] = [
  {
    target: 'body',
    content: 'Mirë se vini në Panelin Administrativ! Ju keni akses të plotë për menaxhimin e sistemit.',
    placement: 'center',
    disableBeacon: true,
  },
  {
    target: '[data-tour="real-time-stats"]',
    content: 'Statistikat në kohë reale ju tregojnë gjendjen aktuale: mësues në mungesë, konflikte orarit, zëvendësime.',
    placement: 'bottom',
  },
  {
    target: '[data-tour="quick-actions"]',
    content: 'Veprime të shpejta për detyrat më të zakonshme administrative.',
    placement: 'bottom',
  },
  {
    target: '[data-tour="charts"]',
    content: 'Grafiku vizualizon trendet e lejeve dhe zëvendësimeve për analiza të thella.',
    placement: 'top',
  },
  {
    target: '[data-tour="auto-substitution"]',
    content: 'Sistemi sugjeron automatikisht zëvendësues bazuar në disponueshmërinë dhe ngarkesën e mësuesve.',
    placement: 'top',
  },
  {
    target: '[data-tour="management-grid"]',
    content: 'Të gjitha modulet e menaxhimit janë këtu - orari, lejet, mësuesit, raportet dhe më shumë.',
    placement: 'top',
  },
];

// Custom tooltip component
const CustomTooltip = ({
  continuous,
  index,
  step,
  backProps,
  closeProps,
  primaryProps,
  tooltipProps,
  isLastStep,
  size,
}: any) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: -10 }}
      {...tooltipProps}
      className="bg-card border-2 border-primary/20 rounded-2xl shadow-large p-6 max-w-md"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-gradient-to-br from-primary to-accent text-primary-foreground">
            <Sparkles className="w-4 h-4" />
          </div>
          <span className="text-sm font-medium text-muted-foreground">
            Hapi {index + 1} nga {size}
          </span>
        </div>
        <button
          {...closeProps}
          className="p-1 rounded-full hover:bg-muted transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-muted rounded-full mb-4 overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-primary via-accent to-success"
          initial={{ width: 0 }}
          animate={{ width: `${((index + 1) / size) * 100}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Content */}
      <div className="mb-6">
        <p className="text-foreground leading-relaxed">{step.content}</p>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        {index > 0 ? (
          <Button variant="ghost" size="sm" {...backProps}>
            <ChevronLeft className="w-4 h-4 mr-1" />
            Mbrapa
          </Button>
        ) : (
          <div />
        )}
        
        <Button 
          size="sm" 
          {...primaryProps}
          className="bg-gradient-to-r from-primary to-accent hover:opacity-90"
        >
          {isLastStep ? 'Përfundo' : 'Vazhdo'}
          {!isLastStep && <ChevronRight className="w-4 h-4 ml-1" />}
        </Button>
      </div>
    </motion.div>
  );
};

export const OnboardingTour = ({ run: externalRun, onComplete }: OnboardingTourProps) => {
  const { userRole } = useAuth();
  const [run, setRun] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  
  const steps = userRole === 'admin' ? adminSteps : teacherSteps;
  const storageKey = `onboarding_completed_${userRole}`;

  useEffect(() => {
    // Check if user has completed onboarding
    const completed = localStorage.getItem(storageKey);
    if (!completed && externalRun === undefined) {
      // Delay showing welcome modal for smoother experience
      const timer = setTimeout(() => setShowWelcome(true), 1000);
      return () => clearTimeout(timer);
    }
    
    if (externalRun !== undefined) {
      setRun(externalRun);
    }
  }, [externalRun, storageKey]);

  const handleJoyrideCallback = (data: CallBackProps) => {
    const { status, action, type } = data;
    
    if (status === STATUS.FINISHED || status === STATUS.SKIPPED) {
      setRun(false);
      localStorage.setItem(storageKey, 'true');
      onComplete?.();
    }
  };

  const startTour = () => {
    setShowWelcome(false);
    setRun(true);
  };

  const skipTour = () => {
    setShowWelcome(false);
    localStorage.setItem(storageKey, 'true');
  };

  return (
    <>
      {/* Welcome Modal */}
      <AnimatePresence>
        {showWelcome && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-card border-2 border-primary/20 rounded-3xl shadow-large p-8 max-w-md mx-4 text-center"
            >
              {/* Animated icon */}
              <motion.div
                initial={{ rotate: -180, scale: 0 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
                className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-primary via-accent to-success flex items-center justify-center shadow-lg"
              >
                <Sparkles className="w-10 h-10 text-white" />
              </motion.div>

              <h2 className="text-2xl font-bold font-display mb-3">
                Mirë se vini!
              </h2>
              <p className="text-muted-foreground mb-6">
                Dëshironi një tur të shkurtër për të mësuar si të përdorni sistemin?
              </p>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button
                  onClick={startTour}
                  className="bg-gradient-to-r from-primary to-accent hover:opacity-90"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Fillo Turin
                </Button>
                <Button variant="ghost" onClick={skipTour}>
                  Kalo
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Joyride Tour */}
      <Joyride
        steps={steps}
        run={run}
        continuous
        showSkipButton
        showProgress
        callback={handleJoyrideCallback}
        tooltipComponent={CustomTooltip}
        styles={{
          options: {
            zIndex: 10000,
            arrowColor: 'hsl(var(--card))',
          },
          spotlight: {
            borderRadius: 16,
          },
          overlay: {
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
          },
        }}
        locale={{
          back: 'Mbrapa',
          close: 'Mbyll',
          last: 'Përfundo',
          next: 'Vazhdo',
          skip: 'Kalo',
        }}
      />
    </>
  );
};

// Hook to manually trigger tour
export const useOnboardingTour = () => {
  const { userRole } = useAuth();
  const storageKey = `onboarding_completed_${userRole}`;

  const resetTour = () => {
    localStorage.removeItem(storageKey);
    window.location.reload();
  };

  const hasCompletedTour = () => {
    return localStorage.getItem(storageKey) === 'true';
  };

  return { resetTour, hasCompletedTour };
};
