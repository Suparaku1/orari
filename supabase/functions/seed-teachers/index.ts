import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Teachers data with specific passwords as provided
const teachers = [
  { id: 1, name: "Juljan Kasapi", password: "12345678", role: "admin" },
  { id: 2, name: "Aldo Sula", password: "12345678", role: "teacher" },
  { id: 3, name: "Urani Sota", password: "123456783", role: "teacher" },
  { id: 4, name: "Entela Progri", password: "12345678", role: "teacher" },
  { id: 5, name: "Lidia Guda", password: "12345678", role: "teacher" },
  { id: 6, name: "Alda Jolldashi", password: "12345678", role: "teacher" },
  { id: 7, name: "Erisa Pajova", password: "12345678", role: "teacher" },
  { id: 8, name: "Valentina Pisha", password: "12345678", role: "teacher" },
  { id: 9, name: "Ersila Xhoxhi", password: "12345678", role: "teacher" },
  { id: 10, name: "Arisa Arapi", password: "12345678", role: "teacher" },
  { id: 11, name: "Esmerald Suparaku", password: "12345678", role: "teacher" },
  { id: 12, name: "Mustafa Shahinaj", password: "12345678", role: "teacher" },
  { id: 13, name: "Ina Allkja", password: "12345678", role: "teacher" },
  { id: 14, name: "Olimbiona Kallajxhiu", password: "12345678", role: "teacher" },
  { id: 15, name: "Albana Shyti", password: "12345678", role: "teacher" },
  { id: 16, name: "Mirela Sarja", password: "12345678", role: "teacher" },
  { id: 17, name: "Fabiola Grykshi", password: "12345678", role: "teacher" },
  { id: 18, name: "Oneda Rrasa", password: "12345678", role: "teacher" },
  { id: 19, name: "Laura Teqja", password: "12345678", role: "teacher" },
  { id: 20, name: "Dhurata Kamami", password: "12345678", role: "teacher" },
  { id: 21, name: "Elena Idrizi", password: "12345678", role: "teacher" },
  { id: 22, name: "Rudina Mita", password: "12345678", role: "teacher" },
  { id: 23, name: "Bruno Korumi", password: "12345678", role: "teacher" },
  { id: 24, name: "Adrian Sejdini", password: "12345678", role: "teacher" },
  { id: 25, name: "Kriton Zdrava", password: "12345678", role: "teacher" },
  { id: 26, name: "Florenc Hazizi", password: "12345678", role: "teacher" },
  { id: 27, name: "Artur Tabaku", password: "12345678", role: "teacher" },
  { id: 28, name: "Beneta Bejleri", password: "12345678", role: "teacher" },
  { id: 29, name: "Mirela Ballhysa", password: "12345678", role: "teacher" },
  { id: 30, name: "Valbona Belshaku", password: "12345678", role: "teacher" },
  { id: 31, name: "Aida Marku", password: "12345678", role: "teacher" },
  { id: 32, name: "Aida Tabaku", password: "12345678", role: "teacher" },
  { id: 33, name: "Naim Bashmili", password: "12345678", role: "teacher" },
  { id: 34, name: "Gerti Zabeli", password: "12345678", role: "teacher" },
  { id: 35, name: "Mustafa Mazhi", password: "12345678", role: "teacher" },
  { id: 36, name: "Ebjona Gjeli", password: "12345678", role: "teacher" },
  { id: 38, name: "Klement Kallajxhiu", password: "12345678", role: "teacher" },
  { id: 39, name: "Gent Biçaku", password: "12345678", role: "teacher" },
  { id: 40, name: "Klea Mita", password: "12345678", role: "teacher" },
  { id: 41, name: "Refiko Lushjani", password: "12345678", role: "teacher" },
  { id: 42, name: "Viron Greco", password: "12345678", role: "teacher" },
  { id: 43, name: "Maksim Kaja", password: "12345678", role: "teacher" },
  { id: 44, name: "Zyhra Qenani", password: "12345678", role: "teacher" },
  { id: 45, name: "Irena Cani", password: "12345678", role: "teacher" },
  { id: 46, name: "Almir Xhafa", password: "12345678", role: "teacher" },
  { id: 47, name: "Gazmor Kurti", password: "12345678", role: "teacher" },
  { id: 48, name: "Elvira Hasula", password: "12345678", role: "teacher" },
  { id: 49, name: "Alma Koçi", password: "12345678", role: "teacher" },
  { id: 50, name: "Hajdar Deliu", password: "12345678", role: "teacher" },
  { id: 51, name: "Armand Leksi", password: "12345678", role: "teacher" },
  { id: 52, name: "Maringlen Binjaku", password: "12345678", role: "teacher" },
  { id: 53, name: "Xhaferr Vercani", password: "12345678", role: "teacher" },
  { id: 54, name: "Agron Gongo", password: "12345678", role: "teacher" },
  { id: 55, name: "Gjergji Pisha", password: "12345678", role: "teacher" },
  { id: 56, name: "Bukurosh Pisha", password: "12345678", role: "teacher" },
  { id: 57, name: "Astrit Kello", password: "12345678", role: "teacher" },
  { id: 58, name: "Zyhdi Beqiraj", password: "12345678", role: "teacher" },
  { id: 59, name: "Ervin Shuli", password: "12345678", role: "teacher" },
  { id: 60, name: "Bardhyl Hidri", password: "12345678", role: "teacher" },
  { id: 61, name: "Faik Dardha", password: "12345678", role: "teacher" },
  { id: 62, name: "Kristaq Kreka", password: "12345678", role: "teacher" },
  { id: 63, name: "Eduart Voci", password: "12345678", role: "teacher" },
  { id: 64, name: "Bardhul Toda", password: "12345678", role: "teacher" },
  { id: 65, name: "Etleva Palluqi", password: "12345678", role: "teacher" },
  { id: 66, name: "Anila Hoxha", password: "12345678", role: "teacher" },
  { id: 67, name: "Albana Zeka", password: "12345678", role: "teacher" },
  { id: 68, name: "Blerina Çereni", password: "12345678", role: "teacher" },
  { id: 69, name: "Elda Zabeli", password: "12345678", role: "teacher" },
  { id: 70, name: "Jetmira Avllazagaj", password: "12345678", role: "teacher" },
  { id: 71, name: "Tesliko Gongo", password: "12345678", role: "teacher" },
  { id: 72, name: "Anjeza Islami", password: "12345678", role: "teacher" },
  { id: 73, name: "Klotilda Dedja", password: "12345678", role: "teacher" },
  { id: 74, name: "Alfred Kopani", password: "12345678", role: "teacher" },
  { id: 75, name: "Vrisidha Shkëlzeni", password: "12345678", role: "teacher" },
  { id: 76, name: "Eluerta Haskaj", password: "12345678", role: "teacher" },
  { id: 77, name: "Julian Hoxha", password: "12345678", role: "teacher" },
  { id: 78, name: "Flutura Cani", password: "12345678", role: "teacher" },
  { id: 79, name: "Marinela Kume", password: "12345678", role: "teacher" },
  { id: 80, name: "Alketa Angjellari", password: "12345678", role: "teacher" },
  { id: 81, name: "Alketa Kanani", password: "12345678", role: "teacher" },
  { id: 82, name: "Roland Baxhaku", password: "12345678", role: "teacher" },
  { id: 83, name: "Valbona Kapurani", password: "12345678", role: "teacher" },
  { id: 84, name: "Elena Jorgji", password: "12345678", role: "teacher" },
  { id: 85, name: "Alket Avllazagaj", password: "12345678", role: "teacher" },
  { id: 86, name: "Edlira Sharra", password: "12345678", role: "teacher" },
  { id: 87, name: "Dhurata Kaca", password: "12345678", role: "teacher" },
  { id: 88, name: "Ilda Xhyra", password: "12345678", role: "teacher" },
  { id: 89, name: "Mimoza Nuhu", password: "12345678", role: "teacher" },
  { id: 90, name: "Enkelejda Bedhija", password: "12345678", role: "teacher" },
  { id: 91, name: "Entela Sholla", password: "12345678", role: "teacher" },
  { id: 92, name: "Behexhet Kafexhiu", password: "12345678", role: "teacher" },
  { id: 93, name: "Elona Prodani", password: "12345678", role: "teacher" },
  { id: 94, name: "Dorina Hakani", password: "12345678", role: "teacher" },
  { id: 95, name: "Klodiana Memelli", password: "12345678", role: "teacher" },
  { id: 96, name: "Elona Kafexhiu", password: "12345678", role: "teacher" },
  { id: 97, name: "Amarda Himci", password: "12345678", role: "teacher" },
  { id: 98, name: "Engjëllushe Dardha", password: "12345678", role: "teacher" },
  { id: 99, name: "Aida Kurani", password: "12345678", role: "teacher" },
  { id: 100, name: "Artan Shabanaj", password: "12345678", role: "teacher" },
  { id: 101, name: "Sokol Fejzullahu", password: "12345678", role: "teacher" },
  { id: 102, name: "Krista Preçi", password: "12345678", role: "teacher" },
  { id: 103, name: "Xhulio Arapi", password: "12345678", role: "teacher" },
  { id: 104, name: "Klajdi Broshka", password: "12345678", role: "teacher" },
  { id: 105, name: "Arsonela Duli", password: "12345678", role: "teacher" },
  { id: 106, name: "Sona Arapi", password: "12345678", role: "teacher" },
  { id: 107, name: "Mario Kovaçi", password: "12345678", role: "teacher" },
  { id: 108, name: "Silvana Zaimi", password: "12345678", role: "teacher" },
  { id: 109, name: "Merushe Qosja", password: "12345678", role: "teacher" },
  { id: 110, name: "Marina Nikolla", password: "12345678", role: "teacher" },
  { id: 111, name: "Krisi Shehu", password: "12345678", role: "teacher" },
  { id: 112, name: "Kristi Vito", password: "12345678", role: "teacher" },
  { id: 113, name: "Elsa Cerriku", password: "12345678", role: "teacher" },
  { id: 114, name: "Anjeza Toçi", password: "12345678", role: "teacher" },
  { id: 115, name: "Klaudia Kaloti", password: "12345678", role: "teacher" },
  { id: 116, name: "Elona Zdrava", password: "12345678", role: "teacher" },
  { id: 117, name: "Luljeta Kurti", password: "12345678", role: "teacher" },
  { id: 118, name: "Marsela Miraku", password: "12345678", role: "teacher" },
];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    console.log('Starting to seed teachers with custom passwords...');
    
    const results: {
      success: Array<{ id: number; name: string; role: string }>;
      failed: Array<{ id: number; name: string; error: string }>;
      skipped: Array<{ id: number; name: string }>;
    } = {
      success: [],
      failed: [],
      skipped: []
    };

    for (const teacher of teachers) {
      try {
        // Check if profile already exists
        const { data: existingProfile } = await supabaseAdmin
          .from('profiles')
          .select('teacher_id')
          .eq('teacher_id', teacher.id)
          .single();

        if (existingProfile) {
          console.log(`Teacher ${teacher.id} (${teacher.name}) already exists, skipping...`);
          results.skipped.push({ id: teacher.id, name: teacher.name });
          continue;
        }

        // Create auth user with custom password
        const email = `teacher${teacher.id}@school.local`;
        
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
          email,
          password: teacher.password,
          email_confirm: true,
          user_metadata: {
            teacher_id: teacher.id,
            full_name: teacher.name,
          }
        });

        if (authError) {
          console.error(`Failed to create auth user for teacher ${teacher.id}:`, authError);
          results.failed.push({ id: teacher.id, name: teacher.name, error: authError.message });
          continue;
        }

        // Create profile
        const { error: profileError } = await supabaseAdmin
          .from('profiles')
          .insert({
            id: authData.user.id,
            teacher_id: teacher.id,
            full_name: teacher.name,
            email: email,
          });

        if (profileError) {
          console.error(`Failed to create profile for teacher ${teacher.id}:`, profileError);
          results.failed.push({ id: teacher.id, name: teacher.name, error: profileError.message });
          continue;
        }

        // Create user role
        const { error: roleError } = await supabaseAdmin
          .from('user_roles')
          .insert({
            user_id: authData.user.id,
            role: teacher.role as 'admin' | 'teacher',
          });

        if (roleError) {
          console.error(`Failed to create role for teacher ${teacher.id}:`, roleError);
          // Don't fail the whole operation, just log the error
          console.log(`Profile created but role assignment failed for ${teacher.name}`);
        }

        console.log(`Successfully created teacher ${teacher.id} (${teacher.name}) with role: ${teacher.role}`);
        results.success.push({ id: teacher.id, name: teacher.name, role: teacher.role });

      } catch (error: any) {
        console.error(`Error processing teacher ${teacher.id}:`, error);
        results.failed.push({ 
          id: teacher.id, 
          name: teacher.name, 
          error: error?.message || 'Unknown error'
        });
      }
    }

    console.log('Seeding completed!');
    console.log(`Success: ${results.success.length}`);
    console.log(`Failed: ${results.failed.length}`);
    console.log(`Skipped: ${results.skipped.length}`);

    return new Response(
      JSON.stringify({
        message: 'Teacher seeding completed',
        results,
        summary: {
          total: teachers.length,
          success: results.success.length,
          failed: results.failed.length,
          skipped: results.skipped.length,
        },
        loginInfo: {
          format: 'Email: teacher[ID]@school.local, Password: (as provided)',
          example: 'Admin: teacher1@school.local / 12345678',
          note: 'ID 1 (Juljan Kasapi) is Admin, all others are Teachers'
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error: any) {
    console.error('Fatal error:', error);
    return new Response(
      JSON.stringify({ error: error?.message || 'Unknown error occurred' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
