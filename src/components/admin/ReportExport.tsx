import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { FileText, Download, CalendarIcon, Loader2 } from 'lucide-react';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { sq } from 'date-fns/locale';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type ReportType = 'leaves' | 'substitutions' | 'combined';

const DEPARTMENTS = [
  { id: 'all', name: 'Të Gjitha' },
  { id: 'elektrike', name: 'Elektrikë' },
  { id: 'mekanike', name: 'Mekanikë' },
  { id: 'informatike', name: 'Informatikë' },
  { id: 'ndertim', name: 'Ndërtim' },
  { id: 'lende-te-pergjithshme', name: 'Lëndë të Përgjithshme' },
];

const ReportExport = () => {
  const [reportType, setReportType] = useState<ReportType>('combined');
  const [startDate, setStartDate] = useState<Date>(startOfMonth(subMonths(new Date(), 1)));
  const [endDate, setEndDate] = useState<Date>(endOfMonth(new Date()));
  const [loading, setLoading] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');

  const generatePDFContent = async () => {
    setLoading(true);
    try {
      // Fetch data based on report type
      let leaveData: any[] = [];
      let substitutionData: any[] = [];

      if (reportType === 'leaves' || reportType === 'combined') {
        const { data } = await supabase
          .from('leave_requests')
          .select(`
            *,
            profiles!leave_requests_teacher_id_fkey(full_name, teacher_id)
          `)
          .gte('start_date', format(startDate, 'yyyy-MM-dd'))
          .lte('end_date', format(endDate, 'yyyy-MM-dd'))
          .order('created_at', { ascending: false });
        
        leaveData = data || [];
      }

      if (reportType === 'substitutions' || reportType === 'combined') {
        const { data } = await supabase
          .from('substitutions')
          .select(`
            *,
            original_teacher:profiles!substitutions_original_teacher_id_fkey(full_name, teacher_id),
            substitute_teacher:profiles!substitutions_substitute_teacher_id_fkey(full_name, teacher_id),
            schedule_entries(period, day, classes(name))
          `)
          .gte('substitution_date', format(startDate, 'yyyy-MM-dd'))
          .lte('substitution_date', format(endDate, 'yyyy-MM-dd'))
          .order('created_at', { ascending: false });
        
        substitutionData = data || [];
      }

      // Generate PDF using browser print
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        toast.error('Ju lutem aktivizoni popup-et për të gjeneruar PDF');
        return;
      }

      const leaveStats = {
        total: leaveData.length,
        approved: leaveData.filter(l => l.status === 'approved').length,
        pending: leaveData.filter(l => l.status === 'pending').length,
        rejected: leaveData.filter(l => l.status === 'rejected').length,
      };

      const substitutionStats = {
        total: substitutionData.length,
        confirmed: substitutionData.filter(s => s.status === 'confirmed').length,
        pending: substitutionData.filter(s => s.status === 'pending').length,
      };

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Raport - Shkolla Profesionale Elbasan</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
              font-family: 'Segoe UI', Arial, sans-serif; 
              padding: 40px; 
              color: #1a1a2e;
              line-height: 1.6;
            }
            .header { 
              text-align: center; 
              margin-bottom: 40px;
              padding-bottom: 20px;
              border-bottom: 3px solid #4361ee;
            }
            .header h1 { 
              color: #4361ee; 
              font-size: 28px;
              margin-bottom: 8px;
            }
            .header p { 
              color: #666; 
              font-size: 14px;
            }
            .period {
              background: #f8f9fa;
              padding: 15px 20px;
              border-radius: 8px;
              margin-bottom: 30px;
              text-align: center;
            }
            .stats-grid {
              display: grid;
              grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
              gap: 15px;
              margin-bottom: 30px;
            }
            .stat-card {
              background: linear-gradient(135deg, #4361ee 0%, #3a0ca3 100%);
              color: white;
              padding: 20px;
              border-radius: 12px;
              text-align: center;
            }
            .stat-card.success { background: linear-gradient(135deg, #10b981 0%, #059669 100%); }
            .stat-card.warning { background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); }
            .stat-card.danger { background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); }
            .stat-card h3 { font-size: 32px; margin-bottom: 5px; }
            .stat-card p { font-size: 12px; opacity: 0.9; }
            
            .section { margin-bottom: 30px; }
            .section h2 { 
              color: #4361ee; 
              font-size: 20px;
              margin-bottom: 15px;
              padding-bottom: 10px;
              border-bottom: 2px solid #e0e0e0;
            }
            
            table { 
              width: 100%; 
              border-collapse: collapse; 
              font-size: 13px;
              margin-top: 10px;
            }
            th, td { 
              border: 1px solid #e0e0e0; 
              padding: 12px 10px; 
              text-align: left; 
            }
            th { 
              background: #4361ee; 
              color: white;
              font-weight: 600;
            }
            tr:nth-child(even) { background: #f8f9fa; }
            tr:hover { background: #e8f4f8; }
            
            .status-badge {
              padding: 4px 12px;
              border-radius: 20px;
              font-size: 11px;
              font-weight: 600;
              text-transform: uppercase;
            }
            .status-approved { background: #d1fae5; color: #059669; }
            .status-pending { background: #fef3c7; color: #d97706; }
            .status-rejected { background: #fee2e2; color: #dc2626; }
            .status-confirmed { background: #d1fae5; color: #059669; }
            
            .footer {
              margin-top: 40px;
              padding-top: 20px;
              border-top: 2px solid #e0e0e0;
              text-align: center;
              color: #666;
              font-size: 12px;
            }
            
            @media print {
              body { padding: 20px; }
              .stat-card { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              th { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Shkolla Profesionale Elbasan</h1>
            <p>Raport ${reportType === 'leaves' ? 'Lejesh' : reportType === 'substitutions' ? 'Zëvendësimesh' : 'i Kombinuar'}</p>
          </div>
          
          <div class="period">
            <strong>Periudha:</strong> ${format(startDate, 'dd MMMM yyyy', { locale: sq })} - ${format(endDate, 'dd MMMM yyyy', { locale: sq })}
          </div>

          ${reportType !== 'substitutions' ? `
            <div class="section">
              <h2>📊 Statistika Lejesh</h2>
              <div class="stats-grid">
                <div class="stat-card">
                  <h3>${leaveStats.total}</h3>
                  <p>Gjithsej Kërkesa</p>
                </div>
                <div class="stat-card success">
                  <h3>${leaveStats.approved}</h3>
                  <p>Të Aprovuara</p>
                </div>
                <div class="stat-card warning">
                  <h3>${leaveStats.pending}</h3>
                  <p>Në Pritje</p>
                </div>
                <div class="stat-card danger">
                  <h3>${leaveStats.rejected}</h3>
                  <p>Të Refuzuara</p>
                </div>
              </div>
              
              <table>
                <thead>
                  <tr>
                    <th>Mësuesi</th>
                    <th>Data Fillimit</th>
                    <th>Data Mbarimit</th>
                    <th>Arsyeja</th>
                    <th>Statusi</th>
                  </tr>
                </thead>
                <tbody>
                  ${leaveData.map(leave => `
                    <tr>
                      <td>${leave.profiles?.full_name || 'N/A'}</td>
                      <td>${format(new Date(leave.start_date), 'dd/MM/yyyy')}</td>
                      <td>${format(new Date(leave.end_date), 'dd/MM/yyyy')}</td>
                      <td>${leave.reason}</td>
                      <td>
                        <span class="status-badge status-${leave.status}">
                          ${leave.status === 'approved' ? 'Aprovuar' : leave.status === 'pending' ? 'Në Pritje' : 'Refuzuar'}
                        </span>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : ''}

          ${reportType !== 'leaves' ? `
            <div class="section">
              <h2>🔄 Statistika Zëvendësimesh</h2>
              <div class="stats-grid">
                <div class="stat-card">
                  <h3>${substitutionStats.total}</h3>
                  <p>Gjithsej Zëvendësime</p>
                </div>
                <div class="stat-card success">
                  <h3>${substitutionStats.confirmed}</h3>
                  <p>Të Konfirmuara</p>
                </div>
                <div class="stat-card warning">
                  <h3>${substitutionStats.pending}</h3>
                  <p>Në Pritje</p>
                </div>
              </div>
              
              <table>
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Mësuesi Origjinal</th>
                    <th>Zëvendësuesi</th>
                    <th>Klasa</th>
                    <th>Periudha</th>
                    <th>Statusi</th>
                  </tr>
                </thead>
                <tbody>
                  ${substitutionData.map(sub => `
                    <tr>
                      <td>${format(new Date(sub.substitution_date), 'dd/MM/yyyy')}</td>
                      <td>${sub.original_teacher?.full_name || 'N/A'}</td>
                      <td>${sub.substitute_teacher?.full_name || 'N/A'}</td>
                      <td>${sub.schedule_entries?.classes?.name || 'N/A'}</td>
                      <td>Ora ${sub.schedule_entries?.period || 'N/A'}</td>
                      <td>
                        <span class="status-badge status-${sub.status}">
                          ${sub.status === 'confirmed' ? 'Konfirmuar' : 'Në Pritje'}
                        </span>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : ''}

          <div class="footer">
            <p>Gjeneruar më: ${format(new Date(), 'dd MMMM yyyy, HH:mm', { locale: sq })}</p>
            <p>Shkolla Profesionale Elbasan - Sistemi i Menaxhimit të Orarit</p>
          </div>
        </body>
        </html>
      `);

      printWindow.document.close();
      printWindow.print();
      toast.success('PDF u gjenerua me sukses!');
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast.error('Gabim gjatë gjenerimit të PDF');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Eksporto Raport PDF
        </CardTitle>
        <CardDescription>
          Gjenero raporte të detajuara për lejet dhe zëvendësimet
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Lloji i Raportit</label>
            <Select value={reportType} onValueChange={(v) => setReportType(v as ReportType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="combined">I Kombinuar</SelectItem>
                <SelectItem value="leaves">Vetëm Lejet</SelectItem>
                <SelectItem value="substitutions">Vetëm Zëvendësimet</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Departamenti</label>
            <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DEPARTMENTS.map(dept => (
                  <SelectItem key={dept.id} value={dept.id}>{dept.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Data Fillimit</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !startDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {startDate ? format(startDate, 'dd/MM/yyyy') : "Zgjidh datën"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={startDate}
                  onSelect={(date) => date && setStartDate(date)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Data Mbarimit</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !endDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {endDate ? format(endDate, 'dd/MM/yyyy') : "Zgjidh datën"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={endDate}
                  onSelect={(date) => date && setEndDate(date)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>

        <Button 
          onClick={generatePDFContent} 
          disabled={loading}
          className="w-full"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Duke gjeneruar...
            </>
          ) : (
            <>
              <Download className="mr-2 h-4 w-4" />
              Gjenero & Shkarko PDF
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

export default ReportExport;
