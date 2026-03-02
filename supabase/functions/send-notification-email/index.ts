import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationEmailRequest {
  type: 'leave_request' | 'leave_approved' | 'leave_rejected' | 'substitution_assigned';
  recipientEmail: string;
  recipientName: string;
  data: {
    teacherName?: string;
    startDate?: string;
    endDate?: string;
    reason?: string;
    adminNotes?: string;
    substitutionDate?: string;
    className?: string;
    period?: number;
  };
}

const getEmailContent = (type: string, data: any, recipientName: string) => {
  switch (type) {
    case 'leave_request':
      return {
        subject: 'Kërkesë e Re për Leje',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1a56db;">Kërkesë e Re për Leje</h2>
            <p>Përshëndetje ${recipientName},</p>
            <p>Është bërë një kërkesë e re për leje:</p>
            <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
              <p><strong>Mësuesi:</strong> ${data.teacherName}</p>
              <p><strong>Data Fillimit:</strong> ${data.startDate}</p>
              <p><strong>Data Mbarimit:</strong> ${data.endDate}</p>
              <p><strong>Arsyeja:</strong> ${data.reason}</p>
            </div>
            <p>Ju lutemi hyni në sistem për të shqyrtuar kërkesën.</p>
            <p>Me respekt,<br>Sistemi i Orarit</p>
          </div>
        `,
      };
    
    case 'leave_approved':
      return {
        subject: 'Kërkesa për Leje u Aprovua',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #059669;">Kërkesa për Leje u Aprovua</h2>
            <p>Përshëndetje ${recipientName},</p>
            <p>Kërkesa juaj për leje u aprovua:</p>
            <div style="background-color: #ecfdf5; padding: 16px; border-radius: 8px; margin: 16px 0;">
              <p><strong>Data Fillimit:</strong> ${data.startDate}</p>
              <p><strong>Data Mbarimit:</strong> ${data.endDate}</p>
              ${data.adminNotes ? `<p><strong>Shënime:</strong> ${data.adminNotes}</p>` : ''}
            </div>
            <p>Me respekt,<br>Sistemi i Orarit</p>
          </div>
        `,
      };
    
    case 'leave_rejected':
      return {
        subject: 'Kërkesa për Leje u Refuzua',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #dc2626;">Kërkesa për Leje u Refuzua</h2>
            <p>Përshëndetje ${recipientName},</p>
            <p>Na vjen keq, por kërkesa juaj për leje u refuzua:</p>
            <div style="background-color: #fef2f2; padding: 16px; border-radius: 8px; margin: 16px 0;">
              <p><strong>Data Fillimit:</strong> ${data.startDate}</p>
              <p><strong>Data Mbarimit:</strong> ${data.endDate}</p>
              ${data.adminNotes ? `<p><strong>Arsyeja:</strong> ${data.adminNotes}</p>` : ''}
            </div>
            <p>Me respekt,<br>Sistemi i Orarit</p>
          </div>
        `,
      };
    
    case 'substitution_assigned':
      return {
        subject: 'Zëvendësim i Caktuar',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1a56db;">Zëvendësim i Caktuar</h2>
            <p>Përshëndetje ${recipientName},</p>
            <p>Ju jeni caktuar si zëvendësues:</p>
            <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
              <p><strong>Data:</strong> ${data.substitutionDate}</p>
              <p><strong>Klasa:</strong> ${data.className}</p>
              <p><strong>Ora:</strong> ${data.period}</p>
            </div>
            <p>Me respekt,<br>Sistemi i Orarit</p>
          </div>
        `,
      };

    case 'teacher_message':
      return {
        subject: `[${data.category}] ${data.subject}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1a56db;">Mesazh i Ri nga Mësuesi</h2>
            <p>Përshëndetje ${recipientName},</p>
            <p>Keni marrë një mesazh të ri:</p>
            <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
              <p><strong>Nga:</strong> ${data.teacherName}</p>
              <p><strong>Kategoria:</strong> ${data.category}</p>
              <p><strong>Subjekti:</strong> ${data.subject}</p>
              <p style="margin-top: 12px; padding-top: 12px; border-top: 1px solid #e5e7eb;"><strong>Mesazhi:</strong></p>
              <p style="white-space: pre-wrap;">${data.message}</p>
            </div>
            <p>Ju lutemi hyni në sistem për të parë dhe përgjigjur mesazhin.</p>
            <p>Me respekt,<br>Sistemi i Orarit</p>
          </div>
        `,
      };
    
    default:
      return {
        subject: 'Njoftim nga Sistemi i Orarit',
        html: `<p>Keni një njoftim të ri. Hyni në sistem për detaje.</p>`,
      };
  }
};

const handler = async (req: Request): Promise<Response> => {
  console.log("send-notification-email function called");
  
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { type, recipientEmail, recipientName, data }: NotificationEmailRequest = await req.json();
    
    console.log(`Sending ${type} email to ${recipientEmail}`);

    const { subject, html } = getEmailContent(type, data, recipientName);

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "Shkolla Profesionale Elbasan <onboarding@resend.dev>",
        to: [recipientEmail],
        subject,
        html,
      }),
    });

    if (!res.ok) {
      const error = await res.text();
      console.error("Resend API error:", error);
      throw new Error(error);
    }

    const responseData = await res.json();
    console.log("Email sent successfully:", responseData);

    return new Response(JSON.stringify({ success: true, data: responseData }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error in send-notification-email function:", error);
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
