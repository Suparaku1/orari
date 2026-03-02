import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const PASSWORD = "12345678";

const teachers = [
  { id: 1, name: "Juljan Kasapi", role: "admin" },
  { id: 2, name: "Aldo Sula", role: "teacher" },
  { id: 3, name: "Urani Sota", role: "teacher" },
  { id: 4, name: "Entela Progri", role: "teacher" },
  { id: 5, name: "Lidia Guda", role: "teacher" },
  { id: 6, name: "Alda Jolldashi", role: "teacher" },
  { id: 7, name: "Erisa Pajova", role: "teacher" },
  { id: 8, name: "Valentina Pisha", role: "teacher" },
  { id: 9, name: "Ersila Xhoxhi", role: "teacher" },
  { id: 10, name: "Arisa Arapi", role: "teacher" },
  { id: 11, name: "Esmerald Suparaku", role: "teacher" },
  { id: 12, name: "Mustafa Shahinaj", role: "teacher" },
  { id: 13, name: "Ina Allkja", role: "teacher" },
  { id: 14, name: "Olimbiona Kallajxhiu", role: "teacher" },
  { id: 15, name: "Albana Shyti", role: "teacher" },
  { id: 16, name: "Mirela Sarja", role: "teacher" },
  { id: 17, name: "Fabiola Grykshi", role: "teacher" },
  { id: 18, name: "Oneda Rrasa", role: "teacher" },
  { id: 19, name: "Laura Teqja", role: "teacher" },
  { id: 20, name: "Dhurata Kamami", role: "teacher" },
  { id: 21, name: "Elena Idrizi", role: "teacher" },
  { id: 22, name: "Rudina Mita", role: "teacher" },
  { id: 23, name: "Bruno Korumi", role: "teacher" },
  { id: 24, name: "Adrian Sejdini", role: "teacher" },
  { id: 25, name: "Kriton Zdrava", role: "teacher" },
  { id: 26, name: "Florenc Hazizi", role: "teacher" },
  { id: 27, name: "Artur Tabaku", role: "teacher" },
  { id: 28, name: "Beneta Bejleri", role: "teacher" },
  { id: 29, name: "Mirela Ballhysa", role: "teacher" },
  { id: 30, name: "Valbona Belshaku", role: "teacher" },
  { id: 31, name: "Aida Marku", role: "teacher" },
  { id: 32, name: "Aida Tabaku", role: "teacher" },
  { id: 33, name: "Naim Bashmili", role: "teacher" },
  { id: 34, name: "Gerti Zabeli", role: "teacher" },
  { id: 35, name: "Mustafa Mazhi", role: "teacher" },
  { id: 36, name: "Ebjona Gjeli", role: "teacher" },
  { id: 38, name: "Klement Kallajxhiu", role: "teacher" },
  { id: 39, name: "Gent Biçaku", role: "teacher" },
  { id: 40, name: "Klea Mita", role: "teacher" },
  { id: 41, name: "Refiko Lushjani", role: "teacher" },
  { id: 42, name: "Viron Greco", role: "teacher" },
  { id: 43, name: "Maksim Kaja", role: "teacher" },
  { id: 44, name: "Zyhra Qenani", role: "teacher" },
  { id: 45, name: "Irena Cani", role: "teacher" },
  { id: 46, name: "Almir Xhafa", role: "teacher" },
  { id: 47, name: "Gazmor Kurti", role: "teacher" },
  { id: 48, name: "Elvira Hasula", role: "teacher" },
  { id: 49, name: "Alma Koçi", role: "teacher" },
  { id: 50, name: "Hajdar Deliu", role: "teacher" },
  { id: 51, name: "Armand Leksi", role: "teacher" },
  { id: 52, name: "Maringlen Binjaku", role: "teacher" },
  { id: 53, name: "Xhaferr Vercani", role: "teacher" },
  { id: 54, name: "Agron Gongo", role: "teacher" },
  { id: 55, name: "Gjergji Pisha", role: "teacher" },
  { id: 56, name: "Bukurosh Pisha", role: "teacher" },
  { id: 57, name: "Astrit Kello", role: "teacher" },
  { id: 58, name: "Zyhdi Beqiraj", role: "teacher" },
  { id: 59, name: "Ervin Shuli", role: "teacher" },
  { id: 60, name: "Bardhyl Hidri", role: "teacher" },
  { id: 61, name: "Faik Dardha", role: "teacher" },
  { id: 62, name: "Kristaq Kreka", role: "teacher" },
  { id: 63, name: "Eduart Voci", role: "teacher" },
  { id: 64, name: "Bardhul Toda", role: "teacher" },
  { id: 65, name: "Etleva Palluqi", role: "teacher" },
  { id: 66, name: "Anila Hoxha", role: "teacher" },
  { id: 67, name: "Albana Zeka", role: "teacher" },
  { id: 68, name: "Blerina Çereni", role: "teacher" },
  { id: 69, name: "Elda Zabeli", role: "teacher" },
  { id: 70, name: "Jetmira Avllazagaj", role: "teacher" },
  { id: 71, name: "Tesliko Gongo", role: "teacher" },
  { id: 72, name: "Anjeza Islami", role: "teacher" },
  { id: 73, name: "Klotilda Dedja", role: "teacher" },
  { id: 74, name: "Alfred Kopani", role: "teacher" },
  { id: 75, name: "Vrisidha Shkëlzeni", role: "teacher" },
  { id: 76, name: "Eluerta Haskaj", role: "teacher" },
  { id: 77, name: "Julian Hoxha", role: "teacher" },
  { id: 78, name: "Flutura Cani", role: "teacher" },
  { id: 79, name: "Marinela Kume", role: "teacher" },
  { id: 80, name: "Alketa Angjellari", role: "teacher" },
  { id: 81, name: "Alketa Kanani", role: "teacher" },
  { id: 82, name: "Roland Baxhaku", role: "teacher" },
  { id: 83, name: "Valbona Kapurani", role: "teacher" },
  { id: 84, name: "Elena Jorgji", role: "teacher" },
  { id: 85, name: "Alket Avllazagaj", role: "teacher" },
  { id: 86, name: "Edlira Sharra", role: "teacher" },
  { id: 87, name: "Dhurata Kaca", role: "teacher" },
  { id: 88, name: "Ilda Xhyra", role: "teacher" },
  { id: 89, name: "Mimoza Nuhu", role: "teacher" },
  { id: 90, name: "Enkelejda Bedhija", role: "teacher" },
  { id: 91, name: "Entela Sholla", role: "teacher" },
  { id: 92, name: "Behexhet Kafexhiu", role: "teacher" },
  { id: 93, name: "Elona Prodani", role: "teacher" },
  { id: 94, name: "Dorina Hakani", role: "teacher" },
  { id: 95, name: "Klodiana Memelli", role: "teacher" },
  { id: 96, name: "Elona Kafexhiu", role: "teacher" },
  { id: 97, name: "Amarda Himci", role: "teacher" },
  { id: 98, name: "Engjëllushe Dardha", role: "teacher" },
  { id: 99, name: "Aida Kurani", role: "teacher" },
  { id: 100, name: "Artan Shabanaj", role: "teacher" },
  { id: 101, name: "Sokol Fejzullahu", role: "teacher" },
  { id: 102, name: "Krista Preçi", role: "teacher" },
  { id: 103, name: "Xhulio Arapi", role: "teacher" },
  { id: 104, name: "Klajdi Broshka", role: "teacher" },
  { id: 105, name: "Arsonela Duli", role: "teacher" },
  { id: 106, name: "Sona Arapi", role: "teacher" },
  { id: 107, name: "Mario Kovaçi", role: "teacher" },
  { id: 108, name: "Silvana Zaimi", role: "teacher" },
  { id: 109, name: "Merushe Qosja", role: "teacher" },
  { id: 110, name: "Marina Nikolla", role: "teacher" },
  { id: 111, name: "Krisi Shehu", role: "teacher" },
  { id: 112, name: "Kristi Vito", role: "teacher" },
  { id: 113, name: "Elsa Cerriku", role: "teacher" },
  { id: 114, name: "Anjeza Toçi", role: "teacher" },
  { id: 115, name: "Klaudia Kaloti", role: "teacher" },
  { id: 116, name: "Elona Zdrava", role: "teacher" },
  { id: 117, name: "Luljeta Kurti", role: "teacher" },
  { id: 118, name: "Marsela Miraku", role: "teacher" },
];

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    console.log("Starting reset-all-teachers...");

    // List all existing auth users
    const allUsers: any[] = [];
    let page = 1;
    while (true) {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) throw error;
      allUsers.push(...data.users);
      if (data.users.length < 1000) break;
      page++;
    }
    console.log(`Found ${allUsers.length} existing auth users`);

    const emailToUser = new Map<string, any>();
    for (const u of allUsers) {
      if (u.email) emailToUser.set(u.email.toLowerCase(), u);
    }

    const results = { created: 0, updated: 0, failed: 0, errors: [] as string[] };

    for (const teacher of teachers) {
      const email = `teacher${teacher.id}@school.local`;
      try {
        const existing = emailToUser.get(email.toLowerCase());
        let userId: string;

        if (existing) {
          // Update password
          userId = existing.id;
          const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
            password: PASSWORD,
            email_confirm: true,
          });
          if (error) {
            results.errors.push(`ID ${teacher.id}: update password failed: ${error.message}`);
            results.failed++;
            continue;
          }
          results.updated++;
        } else {
          // Create new user
          const { data, error } = await supabaseAdmin.auth.admin.createUser({
            email,
            password: PASSWORD,
            email_confirm: true,
            user_metadata: { teacher_id: teacher.id, full_name: teacher.name },
          });
          if (error) {
            results.errors.push(`ID ${teacher.id}: create failed: ${error.message}`);
            results.failed++;
            continue;
          }
          userId = data.user.id;
          results.created++;
        }

        // Ensure profile exists
        const { error: upsertErr } = await supabaseAdmin.from("profiles").upsert(
          { id: userId, teacher_id: teacher.id, full_name: teacher.name, email },
          { onConflict: "id" }
        );
        if (upsertErr) {
          // Try deleting old profile with same teacher_id first
          await supabaseAdmin.from("profiles").delete().eq("teacher_id", teacher.id).neq("id", userId);
          await supabaseAdmin.from("profiles").upsert(
            { id: userId, teacher_id: teacher.id, full_name: teacher.name, email },
            { onConflict: "id" }
          );
        }

        // Ensure role exists
        await supabaseAdmin.from("user_roles").delete().eq("user_id", userId);
        await supabaseAdmin.from("user_roles").insert({ user_id: userId, role: teacher.role });

      } catch (e: any) {
        results.errors.push(`ID ${teacher.id}: ${e.message}`);
        results.failed++;
      }
    }

    console.log(`Done: created=${results.created}, updated=${results.updated}, failed=${results.failed}`);

    return new Response(JSON.stringify({
      ok: true,
      summary: results,
      loginInfo: { email: "teacher{ID}@school.local", password: PASSWORD, example: "ID 1 → teacher1@school.local / 12345678" },
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error: any) {
    console.error("Fatal:", error);
    return new Response(JSON.stringify({ ok: false, error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
