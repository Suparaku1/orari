import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bell, AlertCircle, Info, AlertTriangle } from "lucide-react";
import { format } from "date-fns";

interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: "low" | "normal" | "high" | "urgent";
  created_at: string;
  expires_at: string | null;
}

const AnnouncementBoard = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  useEffect(() => {
    fetchAnnouncements();
    subscribeToAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    try {
      const { data, error } = await supabase
        .from("announcements")
        .select("*")
        .or("expires_at.is.null,expires_at.gt." + new Date().toISOString())
        .order("priority", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(5);

      if (error) throw error;
      setAnnouncements((data as Announcement[]) || []);
    } catch (error) {
      console.error("Error fetching announcements:", error);
    }
  };

  const subscribeToAnnouncements = () => {
    const channel = supabase
      .channel("announcements")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "announcements",
        },
        () => {
          fetchAnnouncements();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case "urgent":
        return <AlertCircle className="h-5 w-5 text-destructive" />;
      case "high":
        return <AlertTriangle className="h-5 w-5 text-warning" />;
      case "normal":
        return <Bell className="h-5 w-5 text-primary" />;
      default:
        return <Info className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getPriorityBadge = (priority: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      urgent: "destructive",
      high: "default",
      normal: "secondary",
      low: "outline",
    };
    const labels: Record<string, string> = {
      urgent: "Urgjent",
      high: "I Lartë",
      normal: "Normal",
      low: "I Ulët",
    };
    return <Badge variant={variants[priority] || "outline"}>{labels[priority]}</Badge>;
  };

  if (announcements.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Njoftime
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {announcements.map((announcement) => (
          <div
            key={announcement.id}
            className="flex gap-3 p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
          >
            {getPriorityIcon(announcement.priority)}
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{announcement.title}</p>
                {getPriorityBadge(announcement.priority)}
              </div>
              <p className="text-sm text-muted-foreground">{announcement.content}</p>
              <p className="text-xs text-muted-foreground">
                {format(new Date(announcement.created_at), "dd/MM/yyyy HH:mm")}
              </p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

export default AnnouncementBoard;