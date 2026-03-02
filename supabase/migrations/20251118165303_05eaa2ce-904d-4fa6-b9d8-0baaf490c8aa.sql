-- Create enum for user roles
CREATE TYPE user_role AS ENUM ('admin', 'teacher');

-- Create enum for lesson types
CREATE TYPE lesson_type AS ENUM ('theory', 'practice', 'practice_split');

-- Create enum for leave request status
CREATE TYPE leave_status AS ENUM ('pending', 'approved', 'rejected');

-- Create enum for day of week
CREATE TYPE day_of_week AS ENUM ('monday', 'tuesday', 'wednesday', 'thursday', 'friday');

-- Profiles table for all teachers
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  teacher_id INTEGER UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT,
  role user_role NOT NULL DEFAULT 'teacher',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Policies for profiles
CREATE POLICY "Users can view all profiles"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Departments table
CREATE TABLE public.departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view departments"
  ON public.departments FOR SELECT
  USING (true);

CREATE POLICY "Only admin can manage departments"
  ON public.departments FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Classes table
CREATE TABLE public.classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id UUID REFERENCES public.departments(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(department_id, name)
);

ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view classes"
  ON public.classes FOR SELECT
  USING (true);

CREATE POLICY "Only admin can manage classes"
  ON public.classes FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Schedule entries table
CREATE TABLE public.schedule_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID REFERENCES public.classes(id) ON DELETE CASCADE,
  day day_of_week NOT NULL,
  period INTEGER NOT NULL CHECK (period >= 1 AND period <= 7),
  lesson_type lesson_type NOT NULL,
  teacher_id INTEGER REFERENCES public.profiles(teacher_id) ON DELETE SET NULL,
  teacher_id_2 INTEGER REFERENCES public.profiles(teacher_id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(class_id, day, period)
);

ALTER TABLE public.schedule_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view schedule entries"
  ON public.schedule_entries FOR SELECT
  USING (true);

CREATE POLICY "Only admin can manage schedule entries"
  ON public.schedule_entries FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Leave requests table
CREATE TABLE public.leave_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id INTEGER REFERENCES public.profiles(teacher_id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  start_period INTEGER CHECK (start_period >= 1 AND start_period <= 7),
  end_period INTEGER CHECK (end_period >= 1 AND end_period <= 7),
  reason TEXT NOT NULL,
  status leave_status DEFAULT 'pending',
  admin_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teachers can view their own leave requests"
  ON public.leave_requests FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.teacher_id = leave_requests.teacher_id AND profiles.id = auth.uid()
    )
  );

CREATE POLICY "Teachers can create their own leave requests"
  ON public.leave_requests FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.teacher_id = leave_requests.teacher_id AND profiles.id = auth.uid()
    )
  );

CREATE POLICY "Admin can view all leave requests"
  ON public.leave_requests FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admin can update leave requests"
  ON public.leave_requests FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Substitutions table
CREATE TABLE public.substitutions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_entry_id UUID REFERENCES public.schedule_entries(id) ON DELETE CASCADE,
  original_teacher_id INTEGER REFERENCES public.profiles(teacher_id),
  substitute_teacher_id INTEGER REFERENCES public.profiles(teacher_id),
  substitution_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.substitutions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view substitutions"
  ON public.substitutions FOR SELECT
  USING (true);

CREATE POLICY "Only admin can manage substitutions"
  ON public.substitutions FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Notifications table
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL,
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id);

-- Insert departments
INSERT INTO public.departments (name) VALUES
  ('TIK'),
  ('EKONOMIK'),
  ('TERMOHIDRAULIKË'),
  ('KONFEKSIONE'),
  ('HOTELERI-TURIZËM'),
  ('SHMT'),
  ('MEKANIKE'),
  ('ELEKTROTEKNIKE');

-- Insert classes for TIK
INSERT INTO public.classes (department_id, name)
SELECT id, class_name FROM public.departments, 
  (VALUES ('X A'), ('X B'), ('X C'), ('X D'), ('XI A'), ('XI B'), ('XI C'), ('XI D'), 
   ('XII A'), ('XII B'), ('XII C'), ('XIII A'), ('XIII B'), ('XIII C')) AS t(class_name)
WHERE name = 'TIK';

-- Insert classes for EKONOMIK
INSERT INTO public.classes (department_id, name)
SELECT id, class_name FROM public.departments, 
  (VALUES ('X'), ('XI'), ('XII'), ('XIII')) AS t(class_name)
WHERE name = 'EKONOMIK';

-- Insert classes for TERMOHIDRAULIKË
INSERT INTO public.classes (department_id, name)
SELECT id, class_name FROM public.departments, 
  (VALUES ('X A'), ('X B'), ('XI A'), ('XI B'), ('XII A'), ('XII B'), ('XIII A'), ('XIII B')) AS t(class_name)
WHERE name = 'TERMOHIDRAULIKË';

-- Insert classes for KONFEKSIONE
INSERT INTO public.classes (department_id, name)
SELECT id, class_name FROM public.departments, 
  (VALUES ('XII'), ('XIII')) AS t(class_name)
WHERE name = 'KONFEKSIONE';

-- Insert classes for HOTELERI-TURIZËM
INSERT INTO public.classes (department_id, name)
SELECT id, class_name FROM public.departments, 
  (VALUES ('X A'), ('X B'), ('X C'), ('XI A'), ('XI B'), ('XI C'), 
   ('XII A'), ('XII B'), ('XII C'), ('XIII A'), ('XIII B')) AS t(class_name)
WHERE name = 'HOTELERI-TURIZËM';

-- Insert classes for SHMT
INSERT INTO public.classes (department_id, name)
SELECT id, class_name FROM public.departments, 
  (VALUES ('X A'), ('X B'), ('X C'), ('X D'), ('XI A'), ('XI B'), ('XI C'), ('XI D'), 
   ('XII A'), ('XII B'), ('XII C'), ('XIII A'), ('XIII B'), ('XIII C')) AS t(class_name)
WHERE name = 'SHMT';

-- Insert classes for MEKANIKE
INSERT INTO public.classes (department_id, name)
SELECT id, class_name FROM public.departments, 
  (VALUES ('X'), ('XI'), ('XII'), ('XIII')) AS t(class_name)
WHERE name = 'MEKANIKE';

-- Insert classes for ELEKTROTEKNIKE
INSERT INTO public.classes (department_id, name)
SELECT id, class_name FROM public.departments, 
  (VALUES ('X A'), ('X B'), ('XI A'), ('XI B'), ('XII A'), ('XII B'), ('XIII A'), ('XIII B')) AS t(class_name)
WHERE name = 'ELEKTROTEKNIKE';

-- Trigger for updating leave_requests updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_leave_requests_updated_at
BEFORE UPDATE ON public.leave_requests
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();