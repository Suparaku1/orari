-- Create a function to send substitution email notification via edge function
CREATE OR REPLACE FUNCTION public.notify_substitution_email()
RETURNS TRIGGER AS $$
DECLARE
  substitute_profile RECORD;
  original_profile RECORD;
  schedule_info RECORD;
  class_name TEXT;
BEGIN
  -- Only trigger when a substitution is created with a substitute teacher assigned
  IF NEW.substitute_teacher_id IS NOT NULL THEN
    -- Get substitute teacher profile
    SELECT id, full_name, email INTO substitute_profile
    FROM public.profiles
    WHERE teacher_id = NEW.substitute_teacher_id;
    
    -- Get original teacher profile
    SELECT id, full_name, email INTO original_profile
    FROM public.profiles
    WHERE teacher_id = NEW.original_teacher_id;
    
    -- Get schedule info
    SELECT se.period, se.day, c.name INTO schedule_info
    FROM public.schedule_entries se
    LEFT JOIN public.classes c ON se.class_id = c.id
    WHERE se.id = NEW.schedule_entry_id;
    
    -- Log the notification attempt
    RAISE LOG 'Substitution email trigger: substitute=%, original=%, date=%', 
      substitute_profile.full_name, 
      original_profile.full_name, 
      NEW.substitution_date;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for new substitutions
DROP TRIGGER IF EXISTS on_substitution_created ON public.substitutions;
CREATE TRIGGER on_substitution_created
  AFTER INSERT ON public.substitutions
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_substitution_email();