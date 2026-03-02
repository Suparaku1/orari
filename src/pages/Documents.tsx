import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ArrowLeft, Upload, File, FileText, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface Document {
  id: string;
  title: string;
  description: string | null;
  file_path: string;
  file_type: string;
  uploaded_by: string;
  is_public: boolean;
  created_at: string;
  uploader?: {
    full_name: string;
  };
}

const Documents = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { toast } = useToast();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newDoc, setNewDoc] = useState({
    title: "",
    description: "",
    is_public: false,
  });

  useEffect(() => {
    fetchDocuments();
  }, [profile]);

  const fetchDocuments = async () => {
    try {
      const { data, error } = await supabase
        .from("document_shares")
        .select(`
          *
        `)
        .order("created_at", { ascending: false });

      // Fetch uploader names separately
      if (data) {
        const uploaderIds = [...new Set(data.map(d => d.uploaded_by))];
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", uploaderIds);

        const profileMap = new Map(profiles?.map(p => [p.id, p.full_name]));
        
        const docsWithUploaders = data.map(doc => ({
          ...doc,
          uploader: { full_name: profileMap.get(doc.uploaded_by) || "Unknown" }
        }));
        
        setDocuments(docsWithUploaders);
        return;
      }

      if (error) throw error;
    } catch (error) {
      console.error("Error fetching documents:", error);
      toast({
        title: "Gabim",
        description: "Nuk u arritën të ngarkohen dokumentet.",
        variant: "destructive",
      });
    }
  };

  const uploadDocument = async () => {
    if (!newDoc.title) {
      toast({
        title: "Gabim",
        description: "Ju lutem jepni një titull për dokumentin.",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase.from("document_shares").insert({
        title: newDoc.title,
        description: newDoc.description,
        file_path: "/placeholder/document.pdf",
        file_type: "pdf",
        uploaded_by: profile?.id,
        is_public: newDoc.is_public,
      });

      if (error) throw error;

      toast({
        title: "Sukses",
        description: "Dokumenti u ngarkua me sukses.",
      });

      setNewDoc({ title: "", description: "", is_public: false });
      setIsDialogOpen(false);
      fetchDocuments();
    } catch (error) {
      console.error("Error uploading document:", error);
      toast({
        title: "Gabim",
        description: "Nuk u arrit të ngarkohet dokumenti.",
        variant: "destructive",
      });
    }
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case "pdf":
        return <FileText className="h-8 w-8 text-red-500" />;
      default:
        return <File className="h-8 w-8 text-muted-foreground" />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-4 md:p-8 max-w-7xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Dokumentet</h1>
              <p className="text-muted-foreground">Ndani dhe menaxhoni dokumente</p>
            </div>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Upload className="h-4 w-4 mr-2" />
                Ngarko Dokument
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Ngarko Dokument të Ri</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <Input
                  placeholder="Titulli i dokumentit"
                  value={newDoc.title}
                  onChange={(e) => setNewDoc({ ...newDoc, title: e.target.value })}
                />

                <Textarea
                  placeholder="Përshkrimi (opsional)"
                  rows={3}
                  value={newDoc.description}
                  onChange={(e) => setNewDoc({ ...newDoc, description: e.target.value })}
                />

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="is_public"
                    checked={newDoc.is_public}
                    onChange={(e) => setNewDoc({ ...newDoc, is_public: e.target.checked })}
                    className="rounded border-muted"
                  />
                  <label htmlFor="is_public" className="text-sm">
                    Bëje publik për të gjithë
                  </label>
                </div>

                <Button onClick={uploadDocument} className="w-full">
                  <Upload className="h-4 w-4 mr-2" />
                  Ngarko
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {documents.length === 0 ? (
            <Card className="col-span-full">
              <CardContent className="p-8 text-center">
                <File className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">Nuk ka dokumente.</p>
              </CardContent>
            </Card>
          ) : (
            documents.map((doc) => (
              <Card key={doc.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      {getFileIcon(doc.file_type)}
                      <CardTitle className="text-lg">{doc.title}</CardTitle>
                    </div>
                    {doc.is_public && <Badge>Publik</Badge>}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {doc.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {doc.description}
                    </p>
                  )}
                  <div className="text-xs text-muted-foreground space-y-1">
                    <p>Ngarkuar nga: {doc.uploader?.full_name}</p>
                    <p>{format(new Date(doc.created_at), "dd/MM/yyyy HH:mm")}</p>
                  </div>
                  <Button size="sm" variant="outline" className="w-full">
                    <Download className="h-4 w-4 mr-2" />
                    Shkarko
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Documents;