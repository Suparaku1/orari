-- =============================================
-- LEAVE BALANCE SYSTEM
-- =============================================
CREATE TABLE IF NOT EXISTS public.leave_balance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id integer NOT NULL,
  leave_type text NOT NULL,
  total_days integer NOT NULL DEFAULT 0,
  used_days integer NOT NULL DEFAULT 0,
  remaining_days integer NOT NULL DEFAULT 0,
  academic_year text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(teacher_id, leave_type, academic_year)
);

ALTER TABLE public.leave_balance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teachers can view their own leave balance"
ON public.leave_balance FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.teacher_id = leave_balance.teacher_id
    AND profiles.id = auth.uid()
  )
);

CREATE POLICY "Admin can view all leave balances"
ON public.leave_balance FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admin can manage leave balances"
ON public.leave_balance FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- =============================================
-- MESSAGING SYSTEM
-- =============================================
CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  subject text NOT NULL,
  content text NOT NULL,
  read boolean DEFAULT false,
  parent_message_id uuid REFERENCES public.messages(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own messages"
ON public.messages FOR SELECT
USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can send messages"
ON public.messages FOR INSERT
WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can update their received messages"
ON public.messages FOR UPDATE
USING (auth.uid() = receiver_id);

-- =============================================
-- LEAVE REQUEST COMMENTS
-- =============================================
CREATE TABLE IF NOT EXISTS public.leave_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  leave_request_id uuid REFERENCES public.leave_requests(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  comment text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.leave_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view comments on their leave requests"
ON public.leave_comments FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.leave_requests lr
    JOIN public.profiles p ON p.teacher_id = lr.teacher_id
    WHERE lr.id = leave_comments.leave_request_id
    AND p.id = auth.uid()
  ) OR has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Users can add comments to their leave requests"
ON public.leave_comments FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.leave_requests lr
    JOIN public.profiles p ON p.teacher_id = lr.teacher_id
    WHERE lr.id = leave_comments.leave_request_id
    AND p.id = auth.uid()
  ) OR has_role(auth.uid(), 'admin'::app_role)
);

-- =============================================
-- AUDIT LOG
-- =============================================
CREATE TABLE IF NOT EXISTS public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  table_name text NOT NULL,
  record_id uuid,
  old_data jsonb,
  new_data jsonb,
  ip_address inet,
  user_agent text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only admin can view audit log"
ON public.audit_log FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- =============================================
-- TEACHER AVAILABILITY
-- =============================================
CREATE TABLE IF NOT EXISTS public.teacher_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id integer NOT NULL,
  date date NOT NULL,
  is_available boolean DEFAULT true,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(teacher_id, date)
);

ALTER TABLE public.teacher_availability ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view teacher availability"
ON public.teacher_availability FOR SELECT
USING (true);

CREATE POLICY "Teachers can manage their own availability"
ON public.teacher_availability FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.teacher_id = teacher_availability.teacher_id
    AND profiles.id = auth.uid()
  )
);

CREATE POLICY "Admin can manage all availability"
ON public.teacher_availability FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- =============================================
-- DOCUMENT SHARING
-- =============================================
CREATE TABLE IF NOT EXISTS public.document_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  file_path text NOT NULL,
  file_type text NOT NULL,
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  is_public boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.document_shares ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view public documents"
ON public.document_shares FOR SELECT
USING (is_public = true);

CREATE POLICY "Users can view documents in their department"
ON public.document_shares FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
  )
);

CREATE POLICY "Users can upload documents"
ON public.document_shares FOR INSERT
WITH CHECK (auth.uid() = uploaded_by);

CREATE POLICY "Admin can manage all documents"
ON public.document_shares FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- =============================================
-- ANNOUNCEMENT BOARD
-- =============================================
CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  created_by uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  expires_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view active announcements"
ON public.announcements FOR SELECT
USING (expires_at IS NULL OR expires_at > now());

CREATE POLICY "Admin can manage announcements"
ON public.announcements FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- =============================================
-- ROOM BOOKINGS
-- =============================================
CREATE TABLE IF NOT EXISTS public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  capacity integer,
  equipment text[],
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.room_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES public.rooms(id) ON DELETE CASCADE,
  teacher_id integer NOT NULL,
  booking_date date NOT NULL,
  start_period integer NOT NULL,
  end_period integer NOT NULL,
  purpose text NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view rooms"
ON public.rooms FOR SELECT
USING (true);

CREATE POLICY "Admin can manage rooms"
ON public.rooms FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Everyone can view room bookings"
ON public.room_bookings FOR SELECT
USING (true);

CREATE POLICY "Teachers can create their own bookings"
ON public.room_bookings FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.teacher_id = room_bookings.teacher_id
    AND profiles.id = auth.uid()
  )
);

CREATE POLICY "Admin can manage all bookings"
ON public.room_bookings FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- =============================================
-- EXTENDED PROFILES
-- =============================================
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS phone text,
ADD COLUMN IF NOT EXISTS avatar_url text,
ADD COLUMN IF NOT EXISTS bio text,
ADD COLUMN IF NOT EXISTS department_id uuid REFERENCES public.departments(id),
ADD COLUMN IF NOT EXISTS qualifications text[],
ADD COLUMN IF NOT EXISTS work_history text,
ADD COLUMN IF NOT EXISTS preferences jsonb DEFAULT '{}';

-- =============================================
-- LEAVE REQUEST TEMPLATES
-- =============================================
CREATE TABLE IF NOT EXISTS public.leave_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  leave_type text NOT NULL,
  default_duration integer NOT NULL,
  default_reason text,
  created_by uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  is_public boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.leave_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view public templates"
ON public.leave_templates FOR SELECT
USING (is_public = true OR created_by = auth.uid());

CREATE POLICY "Users can create their own templates"
ON public.leave_templates FOR INSERT
WITH CHECK (created_by = auth.uid());

CREATE POLICY "Admin can manage all templates"
ON public.leave_templates FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- =============================================
-- DEPARTMENT HEADS
-- =============================================
ALTER TABLE public.departments
ADD COLUMN IF NOT EXISTS head_teacher_id integer,
ADD COLUMN IF NOT EXISTS description text;

-- =============================================
-- SUBSTITUTION ENHANCEMENTS
-- =============================================
ALTER TABLE public.substitutions
ADD COLUMN IF NOT EXISTS status text DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'declined')),
ADD COLUMN IF NOT EXISTS confirmed_at timestamptz,
ADD COLUMN IF NOT EXISTS notes text;

-- =============================================
-- TRIGGERS FOR UPDATED_AT
-- =============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_leave_balance_updated_at BEFORE UPDATE ON public.leave_balance
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_messages_updated_at BEFORE UPDATE ON public.messages
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_teacher_availability_updated_at BEFORE UPDATE ON public.teacher_availability
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_document_shares_updated_at BEFORE UPDATE ON public.document_shares
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_announcements_updated_at BEFORE UPDATE ON public.announcements
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_room_bookings_updated_at BEFORE UPDATE ON public.room_bookings
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- ENABLE REALTIME
-- =============================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.leave_comments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.announcements;
ALTER PUBLICATION supabase_realtime ADD TABLE public.room_bookings;