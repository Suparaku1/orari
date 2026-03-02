// Advanced PDF Export Utilities

export interface PDFExportOptions {
  title: string;
  subtitle?: string;
  orientation?: 'portrait' | 'landscape';
  includeHeader?: boolean;
  includeFooter?: boolean;
  includeDate?: boolean;
  styles?: string;
}

const defaultStyles = `
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { 
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
    padding: 20px; 
    color: #1a1a1a;
    line-height: 1.6;
  }
  .header { 
    text-align: center; 
    margin-bottom: 30px; 
    padding-bottom: 20px;
    border-bottom: 2px solid #3b82f6;
  }
  .header h1 { 
    color: #1e3a8a; 
    font-size: 24px;
    margin-bottom: 5px;
  }
  .header h2 { 
    color: #64748b; 
    font-size: 14px;
    font-weight: normal;
  }
  .header .date {
    color: #94a3b8;
    font-size: 12px;
    margin-top: 10px;
  }
  table { 
    width: 100%; 
    border-collapse: collapse; 
    margin-top: 20px;
    font-size: 11px;
  }
  th, td { 
    border: 1px solid #e2e8f0; 
    padding: 10px 12px; 
    text-align: left; 
  }
  th { 
    background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
    color: white;
    font-weight: 600;
    text-transform: uppercase;
    font-size: 10px;
    letter-spacing: 0.5px;
  }
  tr:nth-child(even) { background-color: #f8fafc; }
  tr:hover { background-color: #f1f5f9; }
  .footer { 
    margin-top: 30px; 
    padding-top: 20px;
    border-top: 1px solid #e2e8f0;
    text-align: center; 
    color: #94a3b8; 
    font-size: 10px;
  }
  .badge {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 12px;
    font-size: 10px;
    font-weight: 500;
  }
  .badge-success { background: #dcfce7; color: #166534; }
  .badge-warning { background: #fef3c7; color: #92400e; }
  .badge-danger { background: #fee2e2; color: #991b1b; }
  .badge-info { background: #dbeafe; color: #1e40af; }
  .stats-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 15px;
    margin-bottom: 25px;
  }
  .stat-card {
    background: #f8fafc;
    padding: 15px;
    border-radius: 8px;
    text-align: center;
    border: 1px solid #e2e8f0;
  }
  .stat-value {
    font-size: 24px;
    font-weight: bold;
    color: #1e3a8a;
  }
  .stat-label {
    font-size: 11px;
    color: #64748b;
    margin-top: 5px;
  }
  @media print {
    body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
    @page { 
      size: A4 landscape; 
      margin: 15mm;
    }
  }
`;

export const exportToPDF = (
  content: string,
  options: PDFExportOptions
): void => {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    console.error('Failed to open print window');
    return;
  }

  const pageSize = options.orientation === 'portrait' ? 'A4' : 'A4 landscape';
  const currentDate = new Date().toLocaleDateString('sq-AL', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="sq">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${options.title}</title>
      <style>
        ${defaultStyles}
        ${options.styles || ''}
        @page { size: ${pageSize}; }
      </style>
    </head>
    <body>
      ${options.includeHeader !== false ? `
        <div class="header">
          <h1>${options.title}</h1>
          ${options.subtitle ? `<h2>${options.subtitle}</h2>` : ''}
          ${options.includeDate !== false ? `<div class="date">Gjeneruar më: ${currentDate}</div>` : ''}
        </div>
      ` : ''}
      
      ${content}
      
      ${options.includeFooter !== false ? `
        <div class="footer">
          <p>Sistemi i Menaxhimit të Orarit - Shkolla Profesionale Elbasan</p>
          <p>© ${new Date().getFullYear()} - Të gjitha të drejtat e rezervuara</p>
        </div>
      ` : ''}
    </body>
    </html>
  `);

  printWindow.document.close();
  
  // Wait for content to load before printing
  printWindow.onload = () => {
    setTimeout(() => {
      printWindow.print();
    }, 250);
  };
};

// Export schedule to PDF
export const exportScheduleToPDF = (
  scheduleData: any[],
  className: string,
  days: string[],
  periods: number[]
) => {
  const dayLabels: Record<string, string> = {
    monday: 'E Hënë',
    tuesday: 'E Martë',
    wednesday: 'E Mërkurë',
    thursday: 'E Enjte',
    friday: 'E Premte',
  };

  let tableRows = '';
  periods.forEach(period => {
    let row = `<tr><td style="font-weight: bold; text-align: center;">Ora ${period}</td>`;
    days.forEach(day => {
      const entry = scheduleData.find(e => e.day === day.toLowerCase() && e.period === period);
      if (entry) {
        const typeClass = entry.lesson_type === 'theory' ? 'badge-info' : 'badge-success';
        const typeLabel = entry.lesson_type === 'theory' ? 'T' : 'P';
        row += `<td>
          <span class="badge ${typeClass}">${typeLabel}</span>
          ${entry.teacher_name || `ID: ${entry.teacher_id}`}
        </td>`;
      } else {
        row += '<td style="color: #94a3b8; text-align: center;">-</td>';
      }
    });
    row += '</tr>';
    tableRows += row;
  });

  const content = `
    <table>
      <thead>
        <tr>
          <th style="width: 80px;">Periudha</th>
          ${days.map(d => `<th>${dayLabels[d] || d}</th>`).join('')}
        </tr>
      </thead>
      <tbody>
        ${tableRows}
      </tbody>
    </table>
  `;

  exportToPDF(content, {
    title: `Orari - ${className}`,
    subtitle: 'Shkolla Profesionale Elbasan',
    orientation: 'landscape',
  });
};

// Export teachers report to PDF
export const exportTeachersReportToPDF = (teachers: any[]) => {
  const stats = {
    total: teachers.length,
    withEmail: teachers.filter(t => t.email).length,
    withPhone: teachers.filter(t => t.phone).length,
  };

  const content = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-value">${stats.total}</div>
        <div class="stat-label">Totali Mësuesve</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${stats.withEmail}</div>
        <div class="stat-label">Me Email</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${stats.withPhone}</div>
        <div class="stat-label">Me Telefon</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${Math.round((stats.withEmail / stats.total) * 100)}%</div>
        <div class="stat-label">Kontakt Komplet</div>
      </div>
    </div>
    
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>Emri i Plotë</th>
          <th>Email</th>
          <th>Telefon</th>
          <th>Departamenti</th>
        </tr>
      </thead>
      <tbody>
        ${teachers.map(t => `
          <tr>
            <td>${t.teacher_id}</td>
            <td>${t.full_name}</td>
            <td>${t.email || '-'}</td>
            <td>${t.phone || '-'}</td>
            <td>${t.department || '-'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;

  exportToPDF(content, {
    title: 'Raporti i Mësuesve',
    subtitle: 'Lista e plotë e stafit pedagogjik',
    orientation: 'portrait',
  });
};

// Export leave requests to PDF
export const exportLeaveRequestsToPDF = (requests: any[]) => {
  const statusBadge = (status: string) => {
    switch (status) {
      case 'approved': return '<span class="badge badge-success">Aprovuar</span>';
      case 'rejected': return '<span class="badge badge-danger">Refuzuar</span>';
      default: return '<span class="badge badge-warning">Në Pritje</span>';
    }
  };

  const content = `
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
        ${requests.map(r => `
          <tr>
            <td>${r.teacher_name || r.teacher_id}</td>
            <td>${new Date(r.start_date).toLocaleDateString('sq-AL')}</td>
            <td>${new Date(r.end_date).toLocaleDateString('sq-AL')}</td>
            <td>${r.reason}</td>
            <td>${statusBadge(r.status)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;

  exportToPDF(content, {
    title: 'Raporti i Kërkesave për Leje',
    subtitle: 'Historiku i lejeve të mësuesve',
    orientation: 'landscape',
  });
};

// Export substitutions report to PDF
export const exportSubstitutionsToPDF = (
  substitutions: any[],
  teachers: any[],
  month?: string
) => {
  const getTeacherName = (teacherId: number | null) => {
    if (!teacherId) return '-';
    const teacher = teachers.find(t => t.teacher_id === teacherId);
    return teacher ? teacher.full_name : `ID: ${teacherId}`;
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case 'confirmed': return '<span class="badge badge-success">Konfirmuar</span>';
      case 'cancelled': return '<span class="badge badge-danger">Anuluar</span>';
      case 'rejected': return '<span class="badge badge-danger">Refuzuar</span>';
      default: return '<span class="badge badge-warning">Në Pritje</span>';
    }
  };

  const stats = {
    total: substitutions.length,
    confirmed: substitutions.filter(s => s.status === 'confirmed').length,
    pending: substitutions.filter(s => s.status === 'pending').length,
    cancelled: substitutions.filter(s => s.status === 'cancelled' || s.status === 'rejected').length,
  };

  const content = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-value">${stats.total}</div>
        <div class="stat-label">Gjithsej</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="color: #059669;">${stats.confirmed}</div>
        <div class="stat-label">Konfirmuar</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="color: #d97706;">${stats.pending}</div>
        <div class="stat-label">Në Pritje</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="color: #dc2626;">${stats.cancelled}</div>
        <div class="stat-label">Anuluar</div>
      </div>
    </div>
    
    <table>
      <thead>
        <tr>
          <th>Data</th>
          <th>Mësuesi Origjinal</th>
          <th>Zëvendësuesi</th>
          <th>Statusi</th>
          <th>Shënime</th>
        </tr>
      </thead>
      <tbody>
        ${substitutions.map(s => `
          <tr>
            <td>${new Date(s.substitution_date).toLocaleDateString('sq-AL')}</td>
            <td>${getTeacherName(s.original_teacher_id)}</td>
            <td>${getTeacherName(s.substitute_teacher_id)}</td>
            <td>${statusBadge(s.status)}</td>
            <td>${s.notes || '-'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;

  exportToPDF(content, {
    title: 'Raporti i Zëvendësimeve',
    subtitle: month ? `Muaji: ${month}` : 'Lista e zëvendësimeve',
    orientation: 'landscape',
  });
};
