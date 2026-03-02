import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ArrowLeft, Send, Mail, MailOpen } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  subject: string;
  content: string;
  read: boolean;
  created_at: string;
  sender_profile?: {
    full_name: string;
  };
  receiver_profile?: {
    full_name: string;
  };
}

interface Profile {
  id: string;
  full_name: string;
  teacher_id: number;
}

const Messages = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [teachers, setTeachers] = useState<Profile[]>([]);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [newMessage, setNewMessage] = useState({ receiver_id: "", subject: "", content: "" });
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  useEffect(() => {
    fetchMessages();
    fetchTeachers();
    subscribeToMessages();
  }, [profile]);

  const fetchMessages = async () => {
    try {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .or(`sender_id.eq.${profile?.id},receiver_id.eq.${profile?.id}`)
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Fetch sender and receiver profiles separately
      if (data && data.length > 0) {
        const userIds = [...new Set([
          ...data.map(m => m.sender_id),
          ...data.map(m => m.receiver_id)
        ])];

        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", userIds);

        const profileMap = new Map(profiles?.map(p => [p.id, p.full_name]));

        const messagesWithProfiles = data.map(msg => ({
          ...msg,
          sender_profile: { full_name: profileMap.get(msg.sender_id) || "Unknown" },
          receiver_profile: { full_name: profileMap.get(msg.receiver_id) || "Unknown" }
        }));

        setMessages(messagesWithProfiles);
        return;
      }

      setMessages([]);
    } catch (error) {
      console.error("Error fetching messages:", error);
    }
  };

  const fetchTeachers = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, teacher_id")
        .neq("id", profile?.id)
        .order("full_name");

      if (error) throw error;
      setTeachers(data || []);
    } catch (error) {
      console.error("Error fetching teachers:", error);
    }
  };

  const subscribeToMessages = () => {
    const channel = supabase
      .channel("messages")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
        },
        () => {
          fetchMessages();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const markAsRead = async (messageId: string) => {
    try {
      const { error } = await supabase
        .from("messages")
        .update({ read: true })
        .eq("id", messageId);

      if (error) throw error;
      fetchMessages();
    } catch (error) {
      console.error("Error marking message as read:", error);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.receiver_id || !newMessage.subject || !newMessage.content) {
      toast({
        title: "Gabim",
        description: "Ju lutem plotësoni të gjitha fushat.",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase.from("messages").insert({
        sender_id: profile?.id,
        receiver_id: newMessage.receiver_id,
        subject: newMessage.subject,
        content: newMessage.content,
      });

      if (error) throw error;

      toast({
        title: "Sukses",
        description: "Mesazhi u dërgua me sukses.",
      });

      setNewMessage({ receiver_id: "", subject: "", content: "" });
      setIsDialogOpen(false);
      fetchMessages();
    } catch (error) {
      console.error("Error sending message:", error);
      toast({
        title: "Gabim",
        description: "Nuk u arrit të dërgohet mesazhi.",
        variant: "destructive",
      });
    }
  };

  const filteredMessages = filter === "unread" 
    ? messages.filter(m => m.receiver_id === profile?.id && !m.read)
    : messages;

  const unreadCount = messages.filter(m => m.receiver_id === profile?.id && !m.read).length;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-4 md:p-8 max-w-7xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Mesazhet</h1>
              <p className="text-muted-foreground">
                Komunikoni me kolegët {unreadCount > 0 && `(${unreadCount} të palexuar)`}
              </p>
            </div>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Send className="h-4 w-4 mr-2" />
                Mesazh i Ri
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Dërgo Mesazh</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <Select
                  value={newMessage.receiver_id}
                  onValueChange={(value) => setNewMessage({ ...newMessage, receiver_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Zgjidhni marrësin" />
                  </SelectTrigger>
                  <SelectContent>
                    {teachers.map((teacher) => (
                      <SelectItem key={teacher.id} value={teacher.id}>
                        {teacher.full_name} (ID: {teacher.teacher_id})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Input
                  placeholder="Subjekti"
                  value={newMessage.subject}
                  onChange={(e) => setNewMessage({ ...newMessage, subject: e.target.value })}
                />

                <Textarea
                  placeholder="Mesazhi..."
                  rows={6}
                  value={newMessage.content}
                  onChange={(e) => setNewMessage({ ...newMessage, content: e.target.value })}
                />

                <Button onClick={sendMessage} className="w-full">
                  <Send className="h-4 w-4 mr-2" />
                  Dërgo
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex gap-2 mb-4">
          <Button
            variant={filter === "all" ? "default" : "outline"}
            onClick={() => setFilter("all")}
          >
            Të Gjitha
          </Button>
          <Button
            variant={filter === "unread" ? "default" : "outline"}
            onClick={() => setFilter("unread")}
          >
            Të Palexuara ({unreadCount})
          </Button>
        </div>

        <div className="grid gap-4">
          {filteredMessages.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Mail className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">Nuk ka mesazhe.</p>
              </CardContent>
            </Card>
          ) : (
            filteredMessages.map((message) => {
              const isReceived = message.receiver_id === profile?.id;
              const isUnread = isReceived && !message.read;

              return (
                <Card
                  key={message.id}
                  className={`cursor-pointer transition-colors hover:bg-muted/50 ${
                    isUnread ? "border-primary" : ""
                  }`}
                  onClick={() => {
                    setSelectedMessage(message);
                    if (isUnread) markAsRead(message.id);
                  }}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg flex items-center gap-2">
                        {isUnread ? (
                          <Mail className="h-4 w-4 text-primary" />
                        ) : (
                          <MailOpen className="h-4 w-4 text-muted-foreground" />
                        )}
                        {message.subject}
                      </CardTitle>
                      <Badge variant={isReceived ? "default" : "secondary"}>
                        {isReceived ? "Marrë" : "Dërguar"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        {isReceived
                          ? `Nga: ${message.sender_profile?.full_name}`
                          : `Për: ${message.receiver_profile?.full_name}`}
                      </span>
                      <span className="text-muted-foreground">
                        {format(new Date(message.created_at), "dd/MM/yyyy HH:mm")}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                      {message.content}
                    </p>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {selectedMessage && (
          <Dialog open={!!selectedMessage} onOpenChange={() => setSelectedMessage(null)}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{selectedMessage.subject}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>
                    {selectedMessage.receiver_id === profile?.id
                      ? `Nga: ${selectedMessage.sender_profile?.full_name}`
                      : `Për: ${selectedMessage.receiver_profile?.full_name}`}
                  </span>
                  <span>{format(new Date(selectedMessage.created_at), "dd/MM/yyyy HH:mm")}</span>
                </div>
                <div className="border-t pt-4">
                  <p className="whitespace-pre-wrap">{selectedMessage.content}</p>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
};

export default Messages;