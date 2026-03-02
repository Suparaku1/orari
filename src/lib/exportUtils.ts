import * as XLSX from 'xlsx';

// Export data to Excel
export const exportToExcel = (data: any[], filename: string, sheetName: string = 'Sheet1') => {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, `${filename}.xlsx`);
};

// Export schedule to Excel with formatting
export const exportScheduleToExcel = (
  scheduleData: any[],
  className: string,
  days: string[],
  periods: number[]
) => {
  const headers = ['Periudha', ...days];
  const rows: any[][] = [headers];

  periods.forEach(period => {
    const row: any[] = [`Periudha ${period}`];
    days.forEach(day => {
      const entry = scheduleData.find(e => e.day === day.toLowerCase() && e.period === period);
      if (entry) {
        let cellValue = entry.lesson_type === 'theory' ? 'T' : 'P';
        if (entry.teacher_id) cellValue += ` [${entry.teacher_id}]`;
        if (entry.teacher_id_2) cellValue += `/${entry.teacher_id_2}`;
        row.push(cellValue);
      } else {
        row.push('-');
      }
    });
    rows.push(row);
  });

  const worksheet = XLSX.utils.aoa_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, className || 'Orari');
  XLSX.writeFile(workbook, `orari_${className || 'eksport'}.xlsx`);
};

// Export teachers to Excel
export const exportTeachersToExcel = (teachers: any[]) => {
  const data = teachers.map(t => ({
    'ID': t.teacher_id,
    'Emri i Plotë': t.full_name,
    'Email': t.email || '',
    'Telefon': t.phone || '',
    'Departamenti': t.department_name || '',
    'Kualifikimet': t.qualifications?.join(', ') || '',
  }));
  exportToExcel(data, 'mesuesit', 'Mësuesit');
};

// Export leave requests to Excel
export const exportLeaveRequestsToExcel = (requests: any[]) => {
  const data = requests.map(r => ({
    'Mësuesi': r.teacher_name || r.teacher_id,
    'Data Fillimit': r.start_date,
    'Data Mbarimit': r.end_date,
    'Statusi': r.status,
    'Arsyeja': r.reason,
    'Krijuar': new Date(r.created_at).toLocaleDateString('sq-AL'),
  }));
  exportToExcel(data, 'kerkesa_lejesh', 'Kërkesat');
};

// Export audit log to Excel
export const exportAuditLogToExcel = (logs: any[]) => {
  const data = logs.map(l => ({
    'Veprimi': l.action,
    'Tabela': l.table_name,
    'Përdoruesi': l.user_email || l.user_id,
    'Koha': new Date(l.created_at).toLocaleString('sq-AL'),
    'Detaje': JSON.stringify(l.new_data || l.old_data || {}),
  }));
  exportToExcel(data, 'audit_log', 'Audit Log');
};

// Export substitutions to Excel
export const exportSubstitutionsToExcel = (substitutions: any[], teachers: any[]) => {
  const getTeacherName = (id: number | null) => {
    if (!id) return 'E pacaktuar';
    const teacher = teachers.find((t: any) => t.teacher_id === id);
    return teacher ? teacher.full_name : `ID: ${id}`;
  };

  const statusLabels: Record<string, string> = {
    pending: 'Në pritje',
    confirmed: 'Konfirmuar',
    cancelled: 'Anuluar',
  };

  const data = substitutions.map(s => ({
    'Data': format(new Date(s.substitution_date), 'dd/MM/yyyy'),
    'Mësuesi Origjinal': getTeacherName(s.original_teacher_id),
    'Zëvendësuesi': getTeacherName(s.substitute_teacher_id),
    'Statusi': statusLabels[s.status] || s.status,
    'Shënimet': s.notes || '',
    'Krijuar': new Date(s.created_at).toLocaleString('sq-AL'),
  }));
  exportToExcel(data, 'zevendesime', 'Zëvendësime');
};

import { format } from 'date-fns';

// Generate PDF (using browser print)
export const exportToPDF = (elementId: string, title: string) => {
  const element = document.getElementById(elementId);
  if (!element) return;

  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>${title}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f4f4f4; }
        h1 { color: #333; }
        @media print {
          body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        }
      </style>
    </head>
    <body>
      <h1>${title}</h1>
      ${element.innerHTML}
    </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.print();
};

// Print schedule
export const printSchedule = (className: string, scheduleHtml: string) => {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Orari - ${className}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #333; padding: 10px; text-align: center; }
        th { background-color: #4a5568; color: white; }
        .theory { background-color: #e2e8f0; }
        .practice { background-color: #c6f6d5; }
        .practice-split { background-color: #feebc8; }
        h1 { text-align: center; margin-bottom: 20px; }
        h2 { text-align: center; color: #666; }
      </style>
    </head>
    <body>
      <h1>Orari - ${className}</h1>
      <h2>Shkolla Profesionale Elbasan</h2>
      ${scheduleHtml}
      <p style="text-align: center; margin-top: 30px; color: #666;">
        Gjeneruar më: ${new Date().toLocaleDateString('sq-AL')}
      </p>
    </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.print();
};
