-- Create user roles table for proper security
CREATE TYPE public.app_role AS ENUM ('admin', 'teacher');

CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Drop all policies that depend on the role column FIRST
DROP POLICY IF EXISTS "Only admin can manage classes" ON public.classes;
DROP POLICY IF EXISTS "Only admin can manage departments" ON public.departments;
DROP POLICY IF EXISTS "Only admin can manage schedule entries" ON public.schedule_entries;
DROP POLICY IF EXISTS "Only admin can manage substitutions" ON public.substitutions;
DROP POLICY IF EXISTS "Admin can view all leave requests" ON public.leave_requests;
DROP POLICY IF EXISTS "Admin can update leave requests" ON public.leave_requests;

-- Now we can safely remove role column from profiles
ALTER TABLE public.profiles DROP COLUMN role;

-- Clear any test data
DELETE FROM public.profiles;

-- Update RLS policies for profiles
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

-- New RLS policies for profiles
CREATE POLICY "Anyone can view profiles"
ON public.profiles
FOR SELECT
USING (true);

CREATE POLICY "Users can insert their own profile"
ON public.profiles
FOR INSERT
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
ON public.profiles
FOR UPDATE
USING (auth.uid() = id);

-- RLS policies for user_roles
CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles"
ON public.user_roles
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- Recreate policies using has_role function
CREATE POLICY "Only admin can manage classes"
ON public.classes
FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Only admin can manage departments"
ON public.departments
FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Only admin can manage schedule entries"
ON public.schedule_entries
FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Only admin can manage substitutions"
ON public.substitutions
FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admin can view all leave requests"
ON public.leave_requests
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admin can update leave requests"
ON public.leave_requests
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));

-- Create trigger function for new user profiles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, teacher_id, full_name, email)
  VALUES (
    NEW.id,
    (NEW.raw_user_meta_data->>'teacher_id')::INTEGER,
    NEW.raw_user_meta_data->>'full_name',
    NEW.email
  );
  
  -- Assign role based on teacher_id (1 = admin, others = teacher)
  IF (NEW.raw_user_meta_data->>'teacher_id')::INTEGER = 1 THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin');
  ELSE
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'teacher');
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for new users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();