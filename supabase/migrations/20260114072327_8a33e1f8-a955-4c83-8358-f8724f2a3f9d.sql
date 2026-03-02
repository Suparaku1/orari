-- Drop existing SELECT policy and create new ones that allow public access for login
DROP POLICY IF EXISTS "Authenticated users can view profiles" ON public.profiles;

-- Create policy for public access to basic profile info (needed for login)
CREATE POLICY "Anyone can view basic profile info for login"
ON public.profiles
FOR SELECT
USING (true);

-- Note: The previous policy required auth.role() = 'authenticated' which prevented
-- unauthenticated users from looking up their profile email to login with teacher_id