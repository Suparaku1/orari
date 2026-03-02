import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SubstitutionData {
  id: string;
  substitution_date: string;
  original_teacher_id: number;
  substitute_teacher_id: number | null;
  schedule_entry_id: string;
  status: string;
  notes?: string;
}

const sendEmail = async (to: string, subject: string, html: string) => {
  if (!RESEND_API_KEY) {
    console.error("RESEND_API_KEY not configured");
    return false;
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "Shkolla Profesionale Elbasan <onboarding@resend.dev>",
        to: [to],
        subject,
        html,
      }),
    });

    if (!res.ok) {
      const error = await res.text();
      console.error("Resend API error:", error);
      return false;
    }

    console.log("Email sent successfully to:", to);
    return true;
  } catch (error) {
    console.error("Error sending email:", error);
    return false;
  }
};

const handler = async (req: Request): Promise<Response> => {
  console.log("substitution-webhook function called");

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { substitution } = await req.json() as { substitution: SubstitutionData };
    
    if (!substitution) {
      throw new Error("No substitution data provided");
    }

    console.log("Processing substitution:", substitution);

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Supabase configuration missing");
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Get substitute teacher info
    let substituteProfile = null;
    if (substitution.substitute_teacher_id) {
      const { data } = await supabase
        .from("profiles")
        .select("full_name, email")
        .eq("teacher_id", substitution.substitute_teacher_id)
        .single();
      substituteProfile = data;
    }

    // Get original teacher info
    let originalProfile = null;
    if (substitution.original_teacher_id) {
      const { data } = await supabase
        .from("profiles")
        .select("full_name, email")
        .eq("teacher_id", substitution.original_teacher_id)
        .single();
      originalProfile = data;
    }

    // Get schedule entry info
    let scheduleInfo: { period: number; day: string; class_id: string } | null = null;
    let className = "Pa specifikuar";
    if (substitution.schedule_entry_id) {
      const { data: entryData } = await supabase
        .from("schedule_entries")
        .select("period, day, class_id")
        .eq("id", substitution.schedule_entry_id)
        .single();
      
      if (entryData) {
        scheduleInfo = entryData;
        
        // Get class name separately
        if (entryData.class_id) {
          const { data: classData } = await supabase
            .from("classes")
            .select("name")
            .eq("id", entryData.class_id)
            .single();
          if (classData) {
            className = classData.name;
          }
        }
      }
    }

    const period = scheduleInfo?.period || "Pa specifikuar";
    const dayLabels: Record<string, string> = {
      monday: "E Hënë",
      tuesday: "E Martë",
      wednesday: "E Mërkurë",
      thursday: "E Enjte",
      friday: "E Premte",
    };
    const dayName = scheduleInfo?.day ? dayLabels[scheduleInfo.day] || scheduleInfo.day : "";

    // Send email to substitute teacher
    if (substituteProfile?.email) {
      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a56db;">🔔 Zëvendësim i Ri i Caktuar</h2>
          <p>Përshëndetje ${substituteProfile.full_name},</p>
          <p>Ju jeni caktuar si zëvendësues për mësuesin <strong>${originalProfile?.full_name || "Pa specifikuar"}</strong>:</p>
          <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
            <p><strong>📅 Data:</strong> ${substitution.substitution_date}</p>
            <p><strong>📚 Klasa:</strong> ${className}</p>
            <p><strong>⏰ Ora:</strong> ${period} (${dayName})</p>
            ${substitution.notes ? `<p><strong>📝 Shënime:</strong> ${substitution.notes}</p>` : ""}
          </div>
          <p style="background-color: #fef3c7; padding: 12px; border-radius: 6px; border-left: 4px solid #f59e0b;">
            ⚠️ Ju lutemi konfirmoni ose refuzoni zëvendësimin duke hyrë në sistem.
          </p>
          <p>Me respekt,<br><strong>Sistemi i Orarit</strong></p>
        </div>
      `;

      await sendEmail(
        substituteProfile.email,
        `Zëvendësim i Ri - ${className} Ora ${period}`,
        html
      );
    }

    // Also notify original teacher that a substitute has been assigned
    if (originalProfile?.email && substitution.substitute_teacher_id) {
      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #059669;">✅ Zëvendësuesi u Caktua</h2>
          <p>Përshëndetje ${originalProfile.full_name},</p>
          <p>Një zëvendësues u caktua për orën tuaj:</p>
          <div style="background-color: #ecfdf5; padding: 16px; border-radius: 8px; margin: 16px 0;">
            <p><strong>👤 Zëvendësuesi:</strong> ${substituteProfile?.full_name || "Pa specifikuar"}</p>
            <p><strong>📅 Data:</strong> ${substitution.substitution_date}</p>
            <p><strong>📚 Klasa:</strong> ${className}</p>
            <p><strong>⏰ Ora:</strong> ${period} (${dayName})</p>
          </div>
          <p>Me respekt,<br><strong>Sistemi i Orarit</strong></p>
        </div>
      `;

      await sendEmail(
        originalProfile.email,
        `Zëvendësuesi u Caktua - ${className} Ora ${period}`,
        html
      );
    }

    // Create in-app notifications
    if (substituteProfile) {
      const { data: subUser } = await supabase
        .from("profiles")
        .select("id")
        .eq("teacher_id", substitution.substitute_teacher_id)
        .single();

      if (subUser) {
        await supabase.from("notifications").insert({
          user_id: subUser.id,
          title: "Zëvendësim i Ri",
          message: `Jeni caktuar si zëvendësues për ${className}, Ora ${period} më ${substitution.substitution_date}`,
          type: "substitution_assigned",
          read: false,
        });
      }
    }

    return new Response(
      JSON.stringify({ success: true, message: "Notifications sent" }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in substitution-webhook:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
