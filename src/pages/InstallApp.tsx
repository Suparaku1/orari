import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ArrowLeft, Smartphone, Download, CheckCircle, Apple, Chrome } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const InstallApp = () => {
  const navigate = useNavigate();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);

  useEffect(() => {
    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    // Detect platform
    const ua = navigator.userAgent;
    setIsIOS(/iPad|iPhone|iPod/.test(ua));
    setIsAndroid(/Android/.test(ua));

    // Listen for install prompt
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <Button variant="ghost" onClick={() => navigate('/')} className="mb-2">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Kthehu
          </Button>
          <h1 className="text-2xl font-bold text-foreground">Instalo Aplikacionin</h1>
          <p className="text-sm text-muted-foreground">Përdorni aplikacionin si një app mobile</p>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-2xl">
        {isInstalled ? (
          <Card>
            <CardContent className="p-8 text-center">
              <CheckCircle className="w-16 h-16 mx-auto mb-4 text-success" />
              <h2 className="text-2xl font-bold mb-2">Aplikacioni është Instaluar!</h2>
              <p className="text-muted-foreground">
                Mund ta gjeni aplikacionin në ekranin tuaj kryesor.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {deferredPrompt && (
              <Card className="border-primary">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Download className="w-5 h-5 text-primary" />
                    Instalim i Shpejtë
                  </CardTitle>
                  <CardDescription>
                    Klikoni butonin më poshtë për të instaluar aplikacionin
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button onClick={handleInstall} size="lg" className="w-full">
                    <Download className="w-4 h-4 mr-2" />
                    Instalo Aplikacionin
                  </Button>
                </CardContent>
              </Card>
            )}

            {isIOS && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Apple className="w-5 h-5" />
                    Udhëzime për iPhone/iPad
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ol className="list-decimal list-inside space-y-3 text-muted-foreground">
                    <li>Hapni Safari dhe shkoni në faqen kryesore të aplikacionit</li>
                    <li>Klikoni ikonën e <strong>Share</strong> (katrori me shigjetë lart)</li>
                    <li>Lëvizni poshtë dhe zgjidhni <strong>"Add to Home Screen"</strong></li>
                    <li>Konfirmoni duke klikuar <strong>"Add"</strong></li>
                  </ol>
                  <Alert>
                    <AlertDescription>
                      Aplikacioni do të shfaqet në ekranin tuaj kryesor si një ikonë.
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>
            )}

            {isAndroid && !deferredPrompt && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Chrome className="w-5 h-5" />
                    Udhëzime për Android
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ol className="list-decimal list-inside space-y-3 text-muted-foreground">
                    <li>Hapni Chrome dhe shkoni në faqen kryesore të aplikacionit</li>
                    <li>Klikoni menunë (tre pikat vertikal)</li>
                    <li>Zgjidhni <strong>"Install app"</strong> ose <strong>"Add to Home screen"</strong></li>
                    <li>Konfirmoni instalimin</li>
                  </ol>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Smartphone className="w-5 h-5" />
                  Përfitimet e Instalimit
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-success" />
                    Akses i shpejtë nga ekrani kryesor
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-success" />
                    Funksionon offline (pjesërisht)
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-success" />
                    Njoftime push në kohë reale
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-success" />
                    Eksperiencë më e mirë mobile
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
};

export default InstallApp;
