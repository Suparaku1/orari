import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, Mail, Phone, Briefcase, Save, Camera, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

const TeacherProfile = () => {
  const navigate = useNavigate();
  const { profile: authProfile } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [profile, setProfile] = useState({
    full_name: "",
    email: "",
    phone: "",
    bio: "",
    qualifications: [] as string[],
    work_history: "",
    avatar_url: "",
  });
  const [isEditing, setIsEditing] = useState(false);
  const [newQualification, setNewQualification] = useState("");

  useEffect(() => {
    if (authProfile) {
      fetchProfile();
    }
  }, [authProfile]);

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", authProfile?.id)
        .single();

      if (error) throw error;

      if (data) {
        setProfile({
          full_name: data.full_name || "",
          email: data.email || "",
          phone: data.phone || "",
          bio: data.bio || "",
          qualifications: data.qualifications || [],
          work_history: data.work_history || "",
          avatar_url: data.avatar_url || "",
        });
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    }
  };

  const updateProfile = async () => {
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          email: profile.email,
          phone: profile.phone,
          bio: profile.bio,
          qualifications: profile.qualifications,
          work_history: profile.work_history,
        })
        .eq("id", authProfile?.id);

      if (error) throw error;

      toast({
        title: "Sukses",
        description: "Profili u përditësua me sukses.",
      });

      setIsEditing(false);
    } catch (error) {
      console.error("Error updating profile:", error);
      toast({
        title: "Gabim",
        description: "Nuk u arrit të përditësohet profili.",
        variant: "destructive",
      });
    }
  };

  const addQualification = () => {
    if (newQualification.trim()) {
      setProfile({
        ...profile,
        qualifications: [...profile.qualifications, newQualification.trim()],
      });
      setNewQualification("");
    }
  };

  const removeQualification = (index: number) => {
    setProfile({
      ...profile,
      qualifications: profile.qualifications.filter((_, i) => i !== index),
    });
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !authProfile?.id) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Gabim",
        description: "Ju lutem zgjidhni një skedar imazhi.",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: "Gabim",
        description: "Imazhi duhet të jetë më i vogël se 2MB.",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);

    try {
      const fileExt = file.name.split(".").pop();
      const filePath = `${authProfile.id}/avatar.${fileExt}`;

      // Upload image to storage
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      // Update profile with new avatar URL
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl })
        .eq("id", authProfile.id);

      if (updateError) throw updateError;

      setProfile({ ...profile, avatar_url: publicUrl });

      toast({
        title: "Sukses",
        description: "Foto e profilit u përditësua me sukses.",
      });
    } catch (error) {
      console.error("Error uploading avatar:", error);
      toast({
        title: "Gabim",
        description: "Nuk u arrit të ngarkohet foto.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-4 md:p-8 max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Profili Im</h1>
              <p className="text-muted-foreground">Menaxhoni informacionin tuaj</p>
            </div>
          </div>

          {isEditing ? (
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => {
                setIsEditing(false);
                fetchProfile();
              }}>
                Anulo
              </Button>
              <Button onClick={updateProfile}>
                <Save className="h-4 w-4 mr-2" />
                Ruaj
              </Button>
            </div>
          ) : (
            <Button onClick={() => setIsEditing(true)}>Ndrysho</Button>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Informacion Bazik</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-6">
                <div className="relative group">
                  <Avatar className="h-24 w-24">
                    <AvatarImage src={profile.avatar_url} />
                    <AvatarFallback className="text-2xl">
                      {getInitials(profile.full_name)}
                    </AvatarFallback>
                  </Avatar>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleAvatarUpload}
                    accept="image/*"
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    {isUploading ? (
                      <Loader2 className="h-6 w-6 text-white animate-spin" />
                    ) : (
                      <Camera className="h-6 w-6 text-white" />
                    )}
                  </button>
                </div>
                <div className="space-y-1">
                  <h2 className="text-2xl font-bold">{profile.full_name}</h2>
                  <p className="text-muted-foreground">ID: {authProfile?.teacher_id}</p>
                  <p className="text-xs text-muted-foreground">Klikoni mbi foto për ta ndryshuar</p>
                </div>
              </div>

              <div className="grid gap-4">
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground mb-1">Email</p>
                    {isEditing ? (
                      <Input
                        type="email"
                        value={profile.email}
                        onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                        placeholder="email@shembull.com"
                      />
                    ) : (
                      <p className="font-medium">{profile.email || "Nuk është vendosur"}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground mb-1">Telefon</p>
                    {isEditing ? (
                      <Input
                        value={profile.phone}
                        onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                        placeholder="+355 XX XXX XXXX"
                      />
                    ) : (
                      <p className="font-medium">{profile.phone || "Nuk është vendosur"}</p>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Biografia</CardTitle>
            </CardHeader>
            <CardContent>
              {isEditing ? (
                <Textarea
                  value={profile.bio}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                  placeholder="Shkruani diçka për veten..."
                  rows={4}
                />
              ) : (
                <p className="text-muted-foreground whitespace-pre-wrap">
                  {profile.bio || "Nuk është vendosur"}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Briefcase className="h-5 w-5" />
                Kualifikimet
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {profile.qualifications.length === 0 ? (
                  <p className="text-muted-foreground">Nuk ka kualifikime të shtuar.</p>
                ) : (
                  profile.qualifications.map((qual, index) => (
                    <Badge key={index} variant="secondary" className="text-sm">
                      {qual}
                      {isEditing && (
                        <button
                          onClick={() => removeQualification(index)}
                          className="ml-2 hover:text-destructive"
                        >
                          ×
                        </button>
                      )}
                    </Badge>
                  ))
                )}
              </div>

              {isEditing && (
                <div className="flex gap-2">
                  <Input
                    value={newQualification}
                    onChange={(e) => setNewQualification(e.target.value)}
                    placeholder="Shtoni kualifikim..."
                    onKeyPress={(e) => e.key === "Enter" && addQualification()}
                  />
                  <Button onClick={addQualification} variant="outline">
                    Shto
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Historiku i Punës</CardTitle>
            </CardHeader>
            <CardContent>
              {isEditing ? (
                <Textarea
                  value={profile.work_history}
                  onChange={(e) => setProfile({ ...profile, work_history: e.target.value })}
                  placeholder="Përshkruani historikun tuaj të punës..."
                  rows={6}
                />
              ) : (
                <p className="text-muted-foreground whitespace-pre-wrap">
                  {profile.work_history || "Nuk është vendosur"}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default TeacherProfile;