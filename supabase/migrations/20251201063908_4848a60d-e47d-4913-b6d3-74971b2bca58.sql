-- First, delete all existing auth users and data
DO $$ 
DECLARE 
  user_record RECORD;
BEGIN
  FOR user_record IN SELECT id FROM auth.users LOOP
    DELETE FROM auth.users WHERE id = user_record.id;
  END LOOP;
END $$;

-- Delete all existing data from tables
TRUNCATE TABLE public.departments CASCADE;
TRUNCATE TABLE public.classes CASCADE;

-- Create departments
INSERT INTO public.departments (id, name, description) VALUES
  (gen_random_uuid(), 'TIK', 'Teknologji Informacioni dhe Komunikimi'),
  (gen_random_uuid(), 'EKONOMIK', 'Ekonomik'),
  (gen_random_uuid(), 'TERMOHIDRAULIKË', 'Termohidraulikë'),
  (gen_random_uuid(), 'KONFEKSIONE', 'Konfeksione'),
  (gen_random_uuid(), 'HOTELERI-TURIZËM', 'Hoteleri dhe Turizëm'),
  (gen_random_uuid(), 'SHMT', 'SHMT'),
  (gen_random_uuid(), 'MEKANIKE', 'Mekanike'),
  (gen_random_uuid(), 'ELEKTROTEKNIKE', 'Elektroteknike');

-- Get department IDs for class insertion
DO $$
DECLARE
  dept_tik uuid;
  dept_ekonomik uuid;
  dept_termo uuid;
  dept_konf uuid;
  dept_hotel uuid;
  dept_shmt uuid;
  dept_mek uuid;
  dept_elek uuid;
BEGIN
  SELECT id INTO dept_tik FROM public.departments WHERE name = 'TIK';
  SELECT id INTO dept_ekonomik FROM public.departments WHERE name = 'EKONOMIK';
  SELECT id INTO dept_termo FROM public.departments WHERE name = 'TERMOHIDRAULIKË';
  SELECT id INTO dept_konf FROM public.departments WHERE name = 'KONFEKSIONE';
  SELECT id INTO dept_hotel FROM public.departments WHERE name = 'HOTELERI-TURIZËM';
  SELECT id INTO dept_shmt FROM public.departments WHERE name = 'SHMT';
  SELECT id INTO dept_mek FROM public.departments WHERE name = 'MEKANIKE';
  SELECT id INTO dept_elek FROM public.departments WHERE name = 'ELEKTROTEKNIKE';

  -- TIK classes
  INSERT INTO public.classes (name, department_id) VALUES
    ('X A', dept_tik), ('X B', dept_tik), ('X C', dept_tik), ('X D', dept_tik),
    ('XI A', dept_tik), ('XI B', dept_tik), ('XI C', dept_tik), ('XI D', dept_tik),
    ('XII A', dept_tik), ('XII B', dept_tik), ('XII C', dept_tik),
    ('XIII A', dept_tik), ('XIII B', dept_tik), ('XIII C', dept_tik);

  -- EKONOMIK classes
  INSERT INTO public.classes (name, department_id) VALUES
    ('X', dept_ekonomik), ('XI', dept_ekonomik), ('XII', dept_ekonomik), ('XIII', dept_ekonomik);

  -- TERMOHIDRAULIKË classes
  INSERT INTO public.classes (name, department_id) VALUES
    ('Xa', dept_termo), ('Xb', dept_termo),
    ('XIa', dept_termo), ('XIb', dept_termo),
    ('XIIa', dept_termo), ('XIIb', dept_termo),
    ('XIIIa', dept_termo), ('XIIIb', dept_termo);

  -- KONFEKSIONE classes
  INSERT INTO public.classes (name, department_id) VALUES
    ('XII', dept_konf), ('XIII', dept_konf);

  -- HOTELERI-TURIZËM classes
  INSERT INTO public.classes (name, department_id) VALUES
    ('X A', dept_hotel), ('X B', dept_hotel), ('X C', dept_hotel),
    ('XI A', dept_hotel), ('XI B', dept_hotel), ('XI C', dept_hotel),
    ('XII A', dept_hotel), ('XII B', dept_hotel), ('XII C', dept_hotel),
    ('XIII A', dept_hotel), ('XIII B', dept_hotel);

  -- SHMT classes
  INSERT INTO public.classes (name, department_id) VALUES
    ('XA', dept_shmt), ('XB', dept_shmt), ('XC', dept_shmt), ('XD', dept_shmt),
    ('XI A', dept_shmt), ('XI B', dept_shmt), ('XI C', dept_shmt), ('XI D', dept_shmt),
    ('XII A', dept_shmt), ('XII B', dept_shmt), ('XII C', dept_shmt),
    ('XIII A', dept_shmt), ('XIII B', dept_shmt), ('XIII C', dept_shmt);

  -- MEKANIKE classes
  INSERT INTO public.classes (name, department_id) VALUES
    ('X', dept_mek), ('XI', dept_mek), ('XII', dept_mek), ('XIII', dept_mek);

  -- ELEKTROTEKNIKE classes
  INSERT INTO public.classes (name, department_id) VALUES
    ('X A', dept_elek), ('X B', dept_elek),
    ('XI A', dept_elek), ('XI B', dept_elek),
    ('XII A', dept_elek), ('XII B', dept_elek),
    ('XIII A', dept_elek), ('XIII B', dept_elek);
END $$;

-- Create all 118 teachers in auth.users
-- The handle_new_user trigger will automatically create profiles and assign roles
INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token)
VALUES
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'juljan.kasapi@gmail.com', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 1, 'full_name', 'Juljan Kasapi'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher2@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 2, 'full_name', 'Aldo Sula'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher3@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 3, 'full_name', 'Urani Sota'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher4@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 4, 'full_name', 'Entela Progri'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher5@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 5, 'full_name', 'Lidia Guda'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher6@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 6, 'full_name', 'Alda Jolldashi'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher7@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 7, 'full_name', 'Erisa Pajova'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher8@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 8, 'full_name', 'Valentina Pisha'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher9@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 9, 'full_name', 'Ersila Xhoxhi'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher10@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 10, 'full_name', 'Arisa Arapi'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher11@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 11, 'full_name', 'Esmerald Suparaku'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher12@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 12, 'full_name', 'Mustafa Shahinaj'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher13@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 13, 'full_name', 'Ina Allkja'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher14@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 14, 'full_name', 'Olimbiona Kallajxhiu'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher15@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 15, 'full_name', 'Albana Shyti'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher16@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 16, 'full_name', 'Mirela Sarja'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher17@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 17, 'full_name', 'Fabiola Grykshi'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher18@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 18, 'full_name', 'Oneda Rrasa'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher19@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 19, 'full_name', 'Laura Teqja'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher20@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 20, 'full_name', 'Dhurata Kamami'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher21@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 21, 'full_name', 'Elena Idrizi'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher22@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 22, 'full_name', 'Rudina Mita'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher23@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 23, 'full_name', 'Bruno Korumi'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher24@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 24, 'full_name', 'Adrian Sejdini'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher25@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 25, 'full_name', 'Kriton Zdrava'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher26@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 26, 'full_name', 'Florenc Hazizi'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher27@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 27, 'full_name', 'Artur Tabaku'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher28@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 28, 'full_name', 'Beneta Bejleri'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher29@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 29, 'full_name', 'Mirela Ballhysa'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher30@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 30, 'full_name', 'Valbona Belshaku'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher31@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 31, 'full_name', 'Aida Marku'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher32@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 32, 'full_name', 'Aida Tabaku'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher33@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 33, 'full_name', 'Naim Bashmili'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher34@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 34, 'full_name', 'Gerti Zabeli'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher35@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 35, 'full_name', 'Mustafa Mazhi'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher36@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 36, 'full_name', 'Ebjona Gjeli'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher37@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 37, 'full_name', 'X Hoteleri'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher38@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 38, 'full_name', 'Klement Kallajxhiu'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher39@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 39, 'full_name', 'Gent Biçaku'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher40@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 40, 'full_name', 'Klea Mita'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher41@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 41, 'full_name', 'Refiko Lushjani'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher42@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 42, 'full_name', 'Viron Greco'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher43@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 43, 'full_name', 'Maksim Kaja'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher44@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 44, 'full_name', 'Zyhra Qenani'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher45@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 45, 'full_name', 'Irena Cani'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher46@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 46, 'full_name', 'Almir Xhafa'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher47@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 47, 'full_name', 'Gazmor Kurti'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher48@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 48, 'full_name', 'Elvira Hasula'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher49@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 49, 'full_name', 'Alma Koçi'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher50@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 50, 'full_name', 'Hajdar Deliu'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher51@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 51, 'full_name', 'Armand Leksi'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher52@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 52, 'full_name', 'Maringlen Binjaku'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher53@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 53, 'full_name', 'Xhaferr Vercani'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher54@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 54, 'full_name', 'Agron Gongo'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher55@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 55, 'full_name', 'Gjergji Pisha'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher56@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 56, 'full_name', 'Bukurosh Pisha'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher57@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 57, 'full_name', 'Astrit Kello'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher58@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 58, 'full_name', 'Zyhdi Beqiraj'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher59@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 59, 'full_name', 'Ervin Shuli'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher60@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 60, 'full_name', 'Bardhyl Hidri'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher61@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 61, 'full_name', 'Faik Dardha'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher62@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 62, 'full_name', 'Kristaq Kreka'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher63@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 63, 'full_name', 'Eduart Voci'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher64@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 64, 'full_name', 'Bardhul Toda'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher65@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 65, 'full_name', 'Etleva Palluqi'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher66@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 66, 'full_name', 'Anila Hoxha'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher67@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 67, 'full_name', 'Albana Zeka'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher68@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 68, 'full_name', 'Manjola Tahiraj'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher69@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 69, 'full_name', 'Elda Zabeli'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher70@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 70, 'full_name', 'Jetmira Avllazagaj'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher71@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 71, 'full_name', 'Tesliko Gongo'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher72@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 72, 'full_name', 'Anjeza Islami'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher73@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 73, 'full_name', 'Klotilda Dedja'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher74@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 74, 'full_name', 'Alfred Kopani'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher75@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 75, 'full_name', 'Vrisidha Shkëlzeni'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher76@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 76, 'full_name', 'Eluerta Haskaj'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher77@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 77, 'full_name', 'Julian Hoxha'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher78@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 78, 'full_name', 'Flutura Cani'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher79@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 79, 'full_name', 'Marinela Kume'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher80@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 80, 'full_name', 'Alketa Angjellari'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher81@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 81, 'full_name', 'Alketa Kanani'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher82@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 82, 'full_name', 'Roland Baxhaku'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher83@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 83, 'full_name', 'Valbona Kapurani'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher84@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 84, 'full_name', 'Elena Jorgji'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher85@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 85, 'full_name', 'Alket Avllazagaj'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher86@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 86, 'full_name', 'Edlira Sharra'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher87@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 87, 'full_name', 'Dhurata Kaca'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher88@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 88, 'full_name', 'Ilda Xhyra'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher89@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 89, 'full_name', 'Mimoza Nuhu'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher90@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 90, 'full_name', 'Enkelejda Bedhija'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher91@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 91, 'full_name', 'Entela Sholla'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher92@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 92, 'full_name', 'Behexhet Kafexhiu'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher93@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 93, 'full_name', 'Elona Prodani'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher94@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 94, 'full_name', 'Dorina Hakani'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher95@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 95, 'full_name', 'Klodiana Memelli'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher96@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 96, 'full_name', 'Elona Kafexhiu'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher97@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 97, 'full_name', 'Amarda Himci'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher98@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 98, 'full_name', 'Engjëllushe Dardha'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher99@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 99, 'full_name', 'Aida Kurani'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher100@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 100, 'full_name', 'Artan Shabanaj'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher101@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 101, 'full_name', 'Sokol Fejzullahu'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher102@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 102, 'full_name', 'Valbona Spaho'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher103@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 103, 'full_name', 'Xhulio Arapi'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher104@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 104, 'full_name', 'Klajdi Broshka'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher105@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 105, 'full_name', 'Arsonela Duli'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher106@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 106, 'full_name', 'Sona Arapi'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher107@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 107, 'full_name', 'Mario Kovaçi'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher108@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 108, 'full_name', 'Silvana Zaimi'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher109@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 109, 'full_name', 'Merushe Qosja'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher110@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 110, 'full_name', 'Marina Nikolla'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher111@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 111, 'full_name', 'Krisi Shehu'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher112@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 112, 'full_name', 'Kristi Vito'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher113@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 113, 'full_name', 'Elsa Cerriku'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher114@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 114, 'full_name', 'Anjeza Toçi'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher115@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 115, 'full_name', 'Klaudia Kaloti'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher116@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 116, 'full_name', 'Elona Zdrava'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher117@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 117, 'full_name', 'Luljeta Kurti'), NOW(), NOW(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'teacher118@school.local', crypt('12345678', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', jsonb_build_object('teacher_id', 118, 'full_name', 'Marsela Miraku'), NOW(), NOW(), '', '', '', '');