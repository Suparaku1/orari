import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Search, Download, FileText, RefreshCw } from 'lucide-react';
import { exportAuditLogToExcel } from '@/lib/exportUtils';
import Footer from '@/components/Footer';

interface AuditEntry {
  id: string;
  action: string;
  table_name: string;
  record_id: string | null;
  user_id: string | null;
  old_data: any;
  new_data: any;
  ip_address: unknown;
  user_agent: string | null;
  created_at: string;
}

const AuditLog = () => {
  const { userRole } = useAuth();
  const navigate = useNavigate();
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTable, setFilterTable] = useState<string>('all');
  const [filterAction, setFilterAction] = useState<string>('all');

  useEffect(() => {
    if (userRole !== 'admin') {
      navigate('/dashboard');
      return;
    }
    fetchLogs();
  }, [userRole, navigate]);

  const fetchLogs = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('audit_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500);

    if (!error && data) {
      setLogs(data);
    }
    setLoading(false);
  };

  const getActionBadge = (action: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      INSERT: 'default',
      UPDATE: 'secondary',
      DELETE: 'destructive',
    };
    return <Badge variant={variants[action] || 'outline'}>{action}</Badge>;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('sq-AL');
  };

  const getTableLabel = (table: string) => {
    const labels: Record<string, string> = {
      profiles: 'Profile',
      leave_requests: 'Kërkesa Lejesh',
      schedule_entries: 'Orari',
      substitutions: 'Zëvendësime',
      room_bookings: 'Rezervime',
      announcements: 'Njoftime',
      messages: 'Mesazhe',
    };
    return labels[table] || table;
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.table_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      JSON.stringify(log.new_data || log.old_data).toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesTable = filterTable === 'all' || log.table_name === filterTable;
    const matchesAction = filterAction === 'all' || log.action === filterAction;
    
    return matchesSearch && matchesTable && matchesAction;
  });

  const uniqueTables = [...new Set(logs.map(l => l.table_name))];

  const handleExport = () => {
    exportAuditLogToExcel(filteredLogs);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Duke ngarkuar regjistrin...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/admin')}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Regjistri i Auditimit</h1>
              <p className="text-sm text-muted-foreground">Shiko të gjitha ndryshimet në sistem</p>
            </div>
          </div>
          <Button onClick={handleExport} variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Eksporto Excel
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 flex-1">
        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="grid gap-4 md:grid-cols-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Kërko..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <Select value={filterTable} onValueChange={setFilterTable}>
                <SelectTrigger>
                  <SelectValue placeholder="Filtro sipas tabelës" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Të gjitha tabelat</SelectItem>
                  {uniqueTables.map(table => (
                    <SelectItem key={table} value={table}>
                      {getTableLabel(table)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterAction} onValueChange={setFilterAction}>
                <SelectTrigger>
                  <SelectValue placeholder="Filtro sipas veprimit" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Të gjitha veprimet</SelectItem>
                  <SelectItem value="INSERT">INSERT</SelectItem>
                  <SelectItem value="UPDATE">UPDATE</SelectItem>
                  <SelectItem value="DELETE">DELETE</SelectItem>
                </SelectContent>
              </Select>

              <Button variant="outline" onClick={fetchLogs}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Rifresko
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-4 mb-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{logs.length}</div>
              <p className="text-sm text-muted-foreground">Totali i Regjistrimeve</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-green-600">
                {logs.filter(l => l.action === 'INSERT').length}
              </div>
              <p className="text-sm text-muted-foreground">INSERT</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-blue-600">
                {logs.filter(l => l.action === 'UPDATE').length}
              </div>
              <p className="text-sm text-muted-foreground">UPDATE</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-red-600">
                {logs.filter(l => l.action === 'DELETE').length}
              </div>
              <p className="text-sm text-muted-foreground">DELETE</p>
            </CardContent>
          </Card>
        </div>

        {/* Log entries */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Regjistrimet ({filteredLogs.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {filteredLogs.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                Nuk u gjetën regjistra
              </p>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto">
                {filteredLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-4 border rounded-lg bg-muted/20 hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {getActionBadge(log.action)}
                          <Badge variant="outline">{getTableLabel(log.table_name)}</Badge>
                          <span className="text-sm text-muted-foreground">
                            {formatDate(log.created_at)}
                          </span>
                        </div>
                        
                        {log.new_data && (
                          <div className="mt-2">
                            <p className="text-xs text-muted-foreground mb-1">Të dhënat e reja:</p>
                            <pre className="text-xs bg-muted p-2 rounded overflow-x-auto max-w-full">
                              {JSON.stringify(log.new_data, null, 2).slice(0, 500)}
                              {JSON.stringify(log.new_data).length > 500 && '...'}
                            </pre>
                          </div>
                        )}
                        
                        {log.old_data && log.action !== 'INSERT' && (
                          <div className="mt-2">
                            <p className="text-xs text-muted-foreground mb-1">Të dhënat e vjetra:</p>
                            <pre className="text-xs bg-muted p-2 rounded overflow-x-auto max-w-full">
                              {JSON.stringify(log.old_data, null, 2).slice(0, 500)}
                              {JSON.stringify(log.old_data).length > 500 && '...'}
                            </pre>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      <Footer />
    </div>
  );
};

export default AuditLog;
