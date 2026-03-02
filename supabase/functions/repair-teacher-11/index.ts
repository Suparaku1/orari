import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// One-off repair for teacher ID 11 (Esmerald Suparaku)
const TEACHER_ID = 11;
const NEW_PASSWORD = "12345678";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // 1) Read the existing profile (created previously via import)
    const { data: existingProfile, error: profileReadError } = await supabaseAdmin
      .from("profiles")
      .select("id, teacher_id, full_name, email")
      .eq("teacher_id", TEACHER_ID)
      .single();

    if (profileReadError || !existingProfile) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: "Profile for teacher_id=11 not found.",
          details: profileReadError?.message,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 404 }
      );
    }

    const oldUserId = existingProfile.id as string;
    const email = (existingProfile.email || `teacher${TEACHER_ID}@school.local`) as string;
    const fullName = (existingProfile.full_name || "Unknown") as string;

    // 2) Create auth user (this is what actually enables login)
    // IMPORTANT:
    // We intentionally do NOT set teacher_id in metadata here.
    // Some installations have a unique constraint on profiles.teacher_id, and an auth trigger may
    // auto-create a profile using metadata.teacher_id. If the old profile still exists, that would
    // fail user creation. We'll attach teacher_id to the new profile after we migrate and delete the old one.
    let newUserId: string | null = null;

    const { data: createUserData, error: createUserError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: NEW_PASSWORD,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
      },
    });

    if (createUserError) {
      // If a previous attempt partially succeeded, the user may already exist.
      if (createUserError.message?.toLowerCase().includes("already been registered")) {
        const { data: listData, error: listError } = await supabaseAdmin.auth.admin.listUsers({
          page: 1,
          perPage: 1000,
        });

        if (listError) {
          return new Response(
            JSON.stringify({
              ok: false,
              error: "User already exists but could not list users to locate it.",
              details: listError.message,
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
          );
        }

        const found = listData.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
        if (!found?.id) {
          return new Response(
            JSON.stringify({
              ok: false,
              error: "User already exists but could not be found by email.",
              details: { email },
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
          );
        }

        newUserId = found.id;

        // Ensure password is correct (repair goal)
        const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(newUserId, {
          password: NEW_PASSWORD,
          email_confirm: true,
        });

        if (updateError) {
          return new Response(
            JSON.stringify({
              ok: false,
              error: "Found existing auth user but failed to set password.",
              details: updateError.message,
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
          );
        }
      } else {
        return new Response(
          JSON.stringify({
            ok: false,
            error: "Failed to create authentication user for teacher 11.",
            details: createUserError.message,
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
        );
      }
    }

    if (!newUserId) {
      if (!createUserData?.user?.id) {
        return new Response(
          JSON.stringify({
            ok: false,
            error: "Auth user creation returned no user id.",
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
        );
      }

      newUserId = createUserData.user.id;
    }

    // 3) Migrate references from old profile UUID to the new auth user UUID
    // (There are no enforced FK constraints, but we keep data continuity.)
    await supabaseAdmin.from("notifications").update({ user_id: newUserId }).eq("user_id", oldUserId);
    await supabaseAdmin.from("messages").update({ sender_id: newUserId }).eq("sender_id", oldUserId);
    await supabaseAdmin.from("messages").update({ receiver_id: newUserId }).eq("receiver_id", oldUserId);
    await supabaseAdmin.from("leave_comments").update({ user_id: newUserId }).eq("user_id", oldUserId);
    await supabaseAdmin.from("leave_templates").update({ created_by: newUserId }).eq("created_by", oldUserId);
    await supabaseAdmin.from("audit_log").update({ user_id: newUserId }).eq("user_id", oldUserId);
    await supabaseAdmin.from("document_shares").update({ uploaded_by: newUserId }).eq("uploaded_by", oldUserId);

    // 4) Remove old role/profile rows (so teacher_id=11 remains unique in practice)
    await supabaseAdmin.from("user_roles").delete().eq("user_id", oldUserId);
    await supabaseAdmin.from("profiles").delete().eq("id", oldUserId);

    // 5) Ensure profile + role exist for the NEW auth user
    // If a trigger created a profile already, update it; otherwise insert it.
    const { error: upsertProfileError } = await supabaseAdmin
      .from("profiles")
      .upsert(
        {
          id: newUserId,
          teacher_id: TEACHER_ID,
          full_name: fullName,
          email,
        },
        { onConflict: "id" }
      );

    if (upsertProfileError) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: "Auth user created, but failed to upsert profile.",
          details: upsertProfileError.message,
          newUserId,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
      );
    }

    // Reset role rows for safety (avoid duplicates)
    await supabaseAdmin.from("user_roles").delete().eq("user_id", newUserId);
    const { error: roleError } = await supabaseAdmin.from("user_roles").insert({
      user_id: newUserId,
      role: "teacher",
    });

    if (roleError) {
      // Not fatal for login, but role controls redirect and admin pages.
      console.error("Failed to set role for repaired user:", roleError);
    }

    return new Response(
      JSON.stringify({
        ok: true,
        message: "Teacher 11 repaired successfully.",
        teacher_id: TEACHER_ID,
        email,
        newUserId,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    );
  } catch (error: any) {
    console.error("repair-teacher-11 fatal error:", error);
    return new Response(
      JSON.stringify({ ok: false, error: error?.message || "Unknown error" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
