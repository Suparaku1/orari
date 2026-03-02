import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Upload, ArrowLeft, FileSpreadsheet } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import * as XLSX from 'xlsx';

const ImportTeachers = () => {
  const { profile, userRole } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);

  if (!profile || userRole !== 'admin') {
    navigate('/dashboard');
    return null;
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || 
          selectedFile.type === 'application/vnd.ms-excel') {
        setFile(selectedFile);
      } else {
        toast({
          title: "Gabim",
          description: "Ju lutemi zgjidhni një file Excel (.xlsx ose .xls)",
          variant: "destructive"
        });
      }
    }
  };

  const handleImport = async () => {
    if (!file) {
      toast({
        title: "Gabim",
        description: "Ju lutemi zgjidhni një file Excel",
        variant: "destructive"
      });
      return;
    }

    setImporting(true);

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: ['teacher_id', 'full_name'] });

      interface TeacherRow {
        teacher_id: number;
        full_name: string;
      }

      // Skip header row
      const teachers = jsonData.slice(1).filter((row: any) => row.teacher_id && row.full_name) as TeacherRow[];

      if (teachers.length === 0) {
        toast({
          title: "Gabim",
          description: "Nuk u gjetën të dhëna në file",
          variant: "destructive"
        });
        setImporting(false);
        return;
      }

      let successCount = 0;
      let errorCount = 0;

      for (const teacher of teachers) {
        try {
          const email = `teacher${teacher.teacher_id}@school.local`;
          const password = `teacher${teacher.teacher_id}`;

          const { error: signUpError } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: {
                teacher_id: teacher.teacher_id,
                full_name: teacher.full_name
              },
              emailRedirectTo: `${window.location.origin}/`
            }
          });

          if (signUpError) {
            console.error(`Error for teacher ${teacher.teacher_id}:`, signUpError);
            errorCount++;
          } else {
            successCount++;
          }
        } catch (err) {
          console.error(`Error processing teacher ${teacher.teacher_id}:`, err);
          errorCount++;
        }
      }

      toast({
        title: "Importimi përfundoi",
        description: `${successCount} mësues u importuan me sukses, ${errorCount} gabime`,
      });

      if (successCount > 0) {
        setTimeout(() => navigate('/admin'), 2000);
      }
    } catch (error) {
      console.error('Import error:', error);
      toast({
        title: "Gabim",
        description: "Ndodhi një gabim gjatë importimit të të dhënave",
        variant: "destructive"
      });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <Button variant="ghost" onClick={() => navigate('/admin')} className="mb-2">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Kthehu
          </Button>
          <h1 className="text-2xl font-bold text-foreground">Importo Mësues nga Excel</h1>
          <p className="text-sm text-muted-foreground">Ngarko një file Excel me ID dhe emër të mësuesve</p>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-primary" />
                Format i Excel
              </CardTitle>
              <CardDescription>
                File duhet të ketë 2 kolona:
                <ul className="list-disc ml-6 mt-2">
                  <li><strong>Kolona 1:</strong> ID e mësuesit (numër)</li>
                  <li><strong>Kolona 2:</strong> Emër Mbiemër</li>
                </ul>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="excel-file">Zgjidh File Excel</Label>
                <Input
                  id="excel-file"
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileChange}
                  disabled={importing}
                />
              </div>

              {file && (
                <div className="p-4 bg-accent/10 rounded-lg">
                  <p className="text-sm text-foreground">
                    <strong>File i zgjedhur:</strong> {file.name}
                  </p>
                </div>
              )}

              <Button
                onClick={handleImport}
                disabled={!file || importing}
                className="w-full"
                size="lg"
              >
                <Upload className="w-4 h-4 mr-2" />
                {importing ? 'Duke importuar...' : 'Importo Mësuesit'}
              </Button>

              <div className="p-4 bg-muted/50 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  <strong>Shënim:</strong> Çdo mësues do të krijojë një llogari me:
                </p>
                <ul className="list-disc ml-6 mt-2 text-sm text-muted-foreground">
                  <li>Email: teacher[ID]@school.local</li>
                  <li>Fjalëkalim: teacher[ID]</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default ImportTeachers;
