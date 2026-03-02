-- Add department column to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS department text;

-- Add leave_type column to leave_requests
ALTER TABLE public.leave_requests 
ADD COLUMN IF NOT EXISTS leave_type text DEFAULT 'personal';

-- Create automatic leave balance deduction trigger
CREATE OR REPLACE FUNCTION public.deduct_leave_balance()
RETURNS TRIGGER AS $$
DECLARE
  leave_duration integer;
  current_year text;
BEGIN
  -- Only process when status changes to 'approved'
  IF NEW.status = 'approved' AND (OLD.status IS NULL OR OLD.status != 'approved') THEN
    -- Calculate leave duration in days
    leave_duration := (NEW.end_date::date - NEW.start_date::date) + 1;
    current_year := EXTRACT(YEAR FROM NEW.start_date)::text || '-' || (EXTRACT(YEAR FROM NEW.start_date) + 1)::text;
    
    -- Update leave balance
    UPDATE public.leave_balance
    SET 
      used_days = used_days + leave_duration,
      remaining_days = remaining_days - leave_duration,
      updated_at = now()
    WHERE 
      teacher_id = NEW.teacher_id 
      AND leave_type = COALESCE(NEW.leave_type, 'personal')
      AND academic_year = current_year;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for leave balance deduction
DROP TRIGGER IF EXISTS trigger_deduct_leave_balance ON public.leave_requests;
CREATE TRIGGER trigger_deduct_leave_balance
  AFTER UPDATE ON public.leave_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.deduct_leave_balance();

-- Create schedule conflicts detection function
CREATE OR REPLACE FUNCTION public.check_schedule_conflict(
  p_day text,
  p_period integer,
  p_teacher_id integer,
  p_class_id uuid DEFAULT NULL
)
RETURNS TABLE(conflict_exists boolean, conflict_message text) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    true,
    'Mësuesi ka orë në klasën ' || c.name || ' në të njëjtën kohë'
  FROM public.schedule_entries se
  JOIN public.classes c ON c.id = se.class_id
  WHERE 
    se.day::text = p_day
    AND se.period = p_period
    AND (se.teacher_id = p_teacher_id OR se.teacher_id_2 = p_teacher_id)
    AND (p_class_id IS NULL OR se.class_id != p_class_id)
  LIMIT 1;
  
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, null::text;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create automatic leave reminder function for pending approvals
CREATE OR REPLACE FUNCTION public.create_pending_leave_reminder()
RETURNS void AS $$
DECLARE
  pending_leave RECORD;
  admin_record RECORD;
BEGIN
  -- Find leaves pending for more than 24 hours
  FOR pending_leave IN 
    SELECT lr.*, p.full_name as teacher_name
    FROM public.leave_requests lr
    JOIN public.profiles p ON p.teacher_id = lr.teacher_id
    WHERE lr.status = 'pending' 
    AND lr.created_at < now() - interval '24 hours'
  LOOP
    -- Create notification for each admin
    FOR admin_record IN 
      SELECT p.id 
      FROM public.profiles p
      JOIN public.user_roles ur ON ur.user_id = p.id
      WHERE ur.role = 'admin'
    LOOP
      INSERT INTO public.notifications (user_id, title, message, type, read)
      VALUES (
        admin_record.id,
        'Kërkesë Leje në Pritje',
        'Kërkesa e ' || pending_leave.teacher_name || ' është në pritje për më shumë se 24 orë',
        'leave_reminder',
        false
      )
      ON CONFLICT DO NOTHING;
    END LOOP;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create weekly teaching hours calculation function
CREATE OR REPLACE FUNCTION public.calculate_teacher_weekly_hours(p_teacher_id integer)
RETURNS TABLE(
  total_periods integer,
  theory_periods integer,
  practice_periods integer,
  classes_count integer
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::integer as total_periods,
    COUNT(*) FILTER (WHERE lesson_type = 'theory')::integer as theory_periods,
    COUNT(*) FILTER (WHERE lesson_type IN ('practice', 'practice_split'))::integer as practice_periods,
    COUNT(DISTINCT class_id)::integer as classes_count
  FROM public.schedule_entries
  WHERE teacher_id = p_teacher_id OR teacher_id_2 = p_teacher_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Add academic_year to leave_requests for better tracking
ALTER TABLE public.leave_requests 
ADD COLUMN IF NOT EXISTS academic_year text;

-- Create function to initialize leave balances for new academic year
CREATE OR REPLACE FUNCTION public.initialize_teacher_leave_balances(
  p_academic_year text,
  p_sick_days integer DEFAULT 15,
  p_vacation_days integer DEFAULT 30,
  p_personal_days integer DEFAULT 5
)
RETURNS void AS $$
BEGIN
  -- Initialize sick leave
  INSERT INTO public.leave_balance (teacher_id, leave_type, total_days, used_days, remaining_days, academic_year)
  SELECT 
    p.teacher_id,
    'sick',
    p_sick_days,
    0,
    p_sick_days,
    p_academic_year
  FROM public.profiles p
  WHERE NOT EXISTS (
    SELECT 1 FROM public.leave_balance lb 
    WHERE lb.teacher_id = p.teacher_id 
    AND lb.leave_type = 'sick' 
    AND lb.academic_year = p_academic_year
  );

  -- Initialize vacation leave
  INSERT INTO public.leave_balance (teacher_id, leave_type, total_days, used_days, remaining_days, academic_year)
  SELECT 
    p.teacher_id,
    'vacation',
    p_vacation_days,
    0,
    p_vacation_days,
    p_academic_year
  FROM public.profiles p
  WHERE NOT EXISTS (
    SELECT 1 FROM public.leave_balance lb 
    WHERE lb.teacher_id = p.teacher_id 
    AND lb.leave_type = 'vacation' 
    AND lb.academic_year = p_academic_year
  );

  -- Initialize personal leave
  INSERT INTO public.leave_balance (teacher_id, leave_type, total_days, used_days, remaining_days, academic_year)
  SELECT 
    p.teacher_id,
    'personal',
    p_personal_days,
    0,
    p_personal_days,
    p_academic_year
  FROM public.profiles p
  WHERE NOT EXISTS (
    SELECT 1 FROM public.leave_balance lb 
    WHERE lb.teacher_id = p.teacher_id 
    AND lb.leave_type = 'personal' 
    AND lb.academic_year = p_academic_year
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;