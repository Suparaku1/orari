import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { parseExcelFile, type ParseResult } from '@/lib/scheduleParser';

interface Class {
  id: string;
  name: string;
}

interface BulkScheduleImportProps {
  classes: Class[];
  onImportComplete: () => void;
}

export const BulkScheduleImport = ({ classes, onImportComplete }: BulkScheduleImportProps) => {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setParseResult(null);

    try {
      const data = await selectedFile.arrayBuffer();
      const result = parseExcelFile(data, classes);
      setParseResult(result);

      if (result.entries.length > 0) {
        toast.success(`U gjetën ${result.entries.filter(e => e.classId).length} orë për ${result.classesFound.length} klasa`);
      } else {
        toast.error('Nuk u gjetën të dhëna të vlefshme');
      }
    } catch (err) {
      console.error('Parse error:', err);
      toast.error('Gabim në leximin e skedarit');
      setParseResult({
        entries: [],
        classesFound: [],
        unmatchedClasses: [],
        errors: ['Skedari nuk është i vlefshëm Excel']
      });
    }
  };

  const handleImport = async () => {
    if (!parseResult || parseResult.entries.length === 0) {
      toast.error('Nuk ka të dhëna për të importuar');
      return;
    }

    const validEntries = parseResult.entries.filter(e => e.classId);

    if (validEntries.length === 0) {
      toast.error('Nuk u gjetën klasa që përputhen në databazë');
      return;
    }

    setImporting(true);
    setProgress(0);

    try {
      const classIds = [...new Set(validEntries.map(e => e.classId!))];

      // Delete existing entries
      setProgress(10);
      const { error: deleteError } = await supabase
        .from('schedule_entries')
        .delete()
        .in('class_id', classIds);

      if (deleteError) throw deleteError;
      setProgress(30);

      // Insert in batches
      const batchSize = 100;
      const totalBatches = Math.ceil(validEntries.length / batchSize);

      for (let i = 0; i < totalBatches; i++) {
        const batch = validEntries.slice(i * batchSize, (i + 1) * batchSize);
        const entriesToInsert = batch.map(entry => ({
          class_id: entry.classId!,
          day: entry.day,
          period: entry.period,
          teacher_id: entry.teacher_id,
          teacher_id_2: entry.teacher_id_2,
          lesson_type: entry.lesson_type,
        }));

        const { error } = await supabase
          .from('schedule_entries')
          .insert(entriesToInsert);

        if (error) throw error;
        setProgress(30 + Math.round((i + 1) / totalBatches * 60));
      }

      setProgress(100);
      toast.success(`U importuan ${validEntries.length} orë për ${classIds.length} klasa me sukses!`);

      setTimeout(() => {
        setOpen(false);
        setFile(null);
        setParseResult(null);
        setProgress(0);
        onImportComplete();
      }, 1000);

    } catch (err) {
      console.error('Import error:', err);
      toast.error('Gabim gjatë importimit');
    } finally {
      setImporting(false);
    }
  };

  const validEntriesCount = parseResult?.entries.filter(e => e.classId).length || 0;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="default">
          <Upload className="w-4 h-4 mr-2" />
          Importo Orarin Komplet
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5" />
            Importo Orarin nga Excel
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[70vh] pr-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="border-2 border-dashed rounded-lg p-6 text-center hover:border-primary/50 transition-colors">
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileChange}
                  className="hidden"
                  id="bulk-schedule-file"
                  disabled={importing}
                />
                <label htmlFor="bulk-schedule-file" className="cursor-pointer">
                  <Upload className="w-10 h-10 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-sm font-medium">
                    {file ? file.name : 'Klikoni për të ngarkuar skedarin Excel'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Formati: Orari me të gjitha klasat dhe ditët
                  </p>
                </label>
              </div>
            </div>

            <div className="bg-muted/50 rounded-lg p-4 text-sm">
              <div className="flex items-start gap-2">
                <Info className="w-4 h-4 mt-0.5 text-blue-500" />
                <div>
                  <p className="font-medium mb-2">Formati i Excel-it:</p>
                  <ul className="space-y-1 text-muted-foreground text-xs">
                    <li>• Rreshti 1: DREJTIMI (TIK, EKONOMIK, etj.)</li>
                    <li>• Rreshti 2: KLASA (X A, X B, XI A, etj.)</li>
                    <li>• Rreshti 3+: Orari sipas ditëve</li>
                  </ul>
                  <p className="mt-2 font-medium">Formatet e mësuesve:</p>
                  <ul className="space-y-1 text-muted-foreground text-xs">
                    <li>• <code>66</code> - Teori me mësues ID 66</li>
                    <li>• <code>P12</code> - Praktikë me mësues ID 12</li>
                    <li>• <code>P5/11</code> - Praktikë e ndarë</li>
                    <li>• <code>97/108</code> - Dy mësues bashkë</li>
                  </ul>
                </div>
              </div>
            </div>

            {parseResult && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-green-50 dark:bg-green-950/30 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-green-600">{validEntriesCount}</p>
                    <p className="text-xs text-green-600">Orë të vlefshme</p>
                  </div>
                  <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-blue-600">{parseResult.classesFound.length}</p>
                    <p className="text-xs text-blue-600">Klasa të përputhura</p>
                  </div>
                  <div className="bg-yellow-50 dark:bg-yellow-950/30 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-yellow-600">{parseResult.unmatchedClasses.length}</p>
                    <p className="text-xs text-yellow-600">Pa përputhje</p>
                  </div>
                </div>

                {parseResult.classesFound.length > 0 && (
                  <div className="border rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span className="font-medium text-sm">Klasa të përputhura:</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {parseResult.classesFound.map((cls, i) => (
                        <span key={i} className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded text-xs">
                          {cls}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {parseResult.unmatchedClasses.length > 0 && (
                  <div className="border border-yellow-200 dark:border-yellow-800 rounded-lg p-3 bg-yellow-50 dark:bg-yellow-950/30">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertCircle className="w-4 h-4 text-yellow-500" />
                      <span className="font-medium text-sm text-yellow-700 dark:text-yellow-400">
                        Klasa pa përputhje:
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {parseResult.unmatchedClasses.map((cls, i) => (
                        <span key={i} className="px-2 py-0.5 bg-yellow-200 dark:bg-yellow-800 text-yellow-800 dark:text-yellow-200 rounded text-xs">
                          {cls}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {parseResult.errors.length > 0 && (
                  <div className="border border-red-200 dark:border-red-800 rounded-lg p-3 bg-red-50 dark:bg-red-950/30">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertCircle className="w-4 h-4 text-red-500" />
                      <span className="font-medium text-sm text-red-700 dark:text-red-400">Gabime:</span>
                    </div>
                    <ul className="text-xs text-red-600 dark:text-red-400 space-y-1">
                      {parseResult.errors.map((err, i) => (
                        <li key={i}>• {err}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {importing && (
                  <div className="space-y-2">
                    <Progress value={progress} />
                    <p className="text-xs text-center text-muted-foreground">
                      Duke importuar... {Math.round(progress)}%
                    </p>
                  </div>
                )}

                <Button
                  onClick={handleImport}
                  disabled={importing || validEntriesCount === 0}
                  className="w-full"
                >
                  {importing ? (
                    <>Duke importuar...</>
                  ) : (
                    <>
                      <FileSpreadsheet className="w-4 h-4 mr-2" />
                      Importo {validEntriesCount} Orë
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default BulkScheduleImport;
