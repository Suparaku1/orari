import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { CheckCircle, XCircle, AlertCircle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

const SeedTeachers = () => {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any>(null);

  const seedTeachers = async () => {
    setLoading(true);
    setResults(null);
    
    try {
      const { data, error } = await supabase.functions.invoke('seed-teachers', {
        body: {}
      });

      if (error) throw error;

      setResults(data);
      
      if (data.summary.success > 0) {
        toast.success(`${data.summary.success} mësues u shtuan me sukses!`);
      }
      
      if (data.summary.failed > 0) {
        toast.error(`${data.summary.failed} mësues dështuan të shtohen.`);
      }
      
      if (data.summary.skipped > 0) {
        toast.info(`${data.summary.skipped} mësues tashmë ekzistonin.`);
      }
      
    } catch (error: any) {
      console.error('Error seeding teachers:', error);
      toast.error('Gabim gjatë shtimit të mësuesve: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Importo të Gjithë Mësuesit</CardTitle>
            <CardDescription>
              Kjo funksion do të krijojë llogaritë për të gjithë 118 mësuesit në sistem.
              Çdo mësues do të ketë një llogari me kredencialet:
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Email:</strong> teacher[ID]@school.local<br />
                <strong>Fjalëkalimi:</strong> teacher[ID]<br />
                <em>Për shembull: teacher5@school.local / teacher5</em>
              </AlertDescription>
            </Alert>

            <div className="flex flex-col gap-4">
              <Button 
                onClick={seedTeachers} 
                disabled={loading}
                size="lg"
                className="w-full"
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {loading ? 'Duke importuar...' : 'Importo Mësuesit'}
              </Button>

              {results && (
                <div className="space-y-4 mt-6">
                  <div className="grid grid-cols-3 gap-4">
                    <Card className="bg-success/10">
                      <CardContent className="pt-6">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-5 w-5 text-success" />
                          <div>
                            <p className="text-2xl font-bold">{results.summary.success}</p>
                            <p className="text-sm text-muted-foreground">Sukses</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="bg-destructive/10">
                      <CardContent className="pt-6">
                        <div className="flex items-center gap-2">
                          <XCircle className="h-5 w-5 text-destructive" />
                          <div>
                            <p className="text-2xl font-bold">{results.summary.failed}</p>
                            <p className="text-sm text-muted-foreground">Dështuan</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="bg-warning/10">
                      <CardContent className="pt-6">
                        <div className="flex items-center gap-2">
                          <AlertCircle className="h-5 w-5 text-warning" />
                          <div>
                            <p className="text-2xl font-bold">{results.summary.skipped}</p>
                            <p className="text-sm text-muted-foreground">Tashmë ekzistonin</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {results.results.failed.length > 0 && (
                    <Card className="border-destructive">
                      <CardHeader>
                        <CardTitle className="text-destructive">Mësues që Dështuan</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {results.results.failed.map((teacher: any) => (
                            <div key={teacher.id} className="flex justify-between items-center p-2 bg-muted rounded">
                              <span>ID {teacher.id}: {teacher.name}</span>
                              <span className="text-sm text-muted-foreground">{teacher.error}</span>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {results.results.success.length > 0 && (
                    <Card className="border-success">
                      <CardHeader>
                        <CardTitle className="text-success">
                          Mësues të Shtuar ({results.results.success.length})
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-60 overflow-y-auto">
                          {results.results.success.map((teacher: any) => (
                            <div key={teacher.id} className="text-sm p-2 bg-muted rounded">
                              ID {teacher.id}: {teacher.name}
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SeedTeachers;
