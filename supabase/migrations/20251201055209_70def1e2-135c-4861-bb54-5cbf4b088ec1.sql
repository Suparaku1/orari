-- First, delete all existing auth users (this will cascade to profiles and user_roles)
DO $$ 
DECLARE 
  user_record RECORD;
BEGIN
  FOR user_record IN SELECT id FROM auth.users LOOP
    DELETE FROM auth.users WHERE id = user_record.id;
  END LOOP;
END $$;

-- Create the admin user in auth
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  email_change,
  email_change_token_new,
  recovery_token
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'juljan.kasapi@gmail.com',
  crypt('12345678', gen_salt('bf')),
  NOW(),
  '{"provider":"email","providers":["email"]}',
  jsonb_build_object('teacher_id', 1, 'full_name', 'Juljan Kasapi'),
  NOW(),
  NOW(),
  '',
  '',
  '',
  ''
);

-- The trigger handle_new_user will automatically create the profile and assign admin role