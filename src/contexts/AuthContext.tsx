import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

interface UserRole {
  role: 'admin' | 'teacher';
}

interface Profile {
  id: string;
  teacher_id: number;
  full_name: string;
  email: string | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  userRole: 'admin' | 'teacher' | null;
  loading: boolean;
  signIn: (teacherId: number, password: string) => Promise<void>;
  signUp: (teacherId: number, fullName: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [userRole, setUserRole] = useState<'admin' | 'teacher' | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProfileAndRole = async (userId: string) => {
      try {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .single();
        
        if (profileData) {
          setProfile(profileData as Profile);
        }

        // Fetch user role
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', userId)
          .single();

        if (roleData) {
          setUserRole(roleData.role);
        }
      } catch (error) {
        console.error('Error fetching profile/role:', error);
      } finally {
        setLoading(false);
      }
    };

    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          setTimeout(() => fetchProfileAndRole(session.user.id), 0);
        } else {
          setProfile(null);
          setUserRole(null);
          setLoading(false);
        }
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        setTimeout(() => fetchProfileAndRole(session.user.id), 0);
      } else {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (teacherId: number, password: string) => {
    try {
      // Check if profile exists
      const { data: existingProfile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('teacher_id', teacherId)
        .single();

      if (profileError || !existingProfile) {
        toast.error('ID i gabuar. Ju lutem kontrolloni të dhënat tuaja.');
        return;
      }

      // Get email from profile
      const email = existingProfile.email;
      
      if (!email) {
        toast.error('Nuk ka email të regjistruar për këtë mësues.');
        return;
      }

      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      // Use the auth user id from the sign in response
      const authUserId = authData.user?.id;
      
      if (authUserId) {
        // Fetch role to determine navigation
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', authUserId)
          .single();

        toast.success('Keni hyrë me sukses!');
        navigate(roleData?.role === 'admin' ? '/admin' : '/dashboard');
      } else {
        toast.success('Keni hyrë me sukses!');
        navigate('/dashboard');
      }
    } catch (error: any) {
      console.error('Sign in error:', error);
      toast.error('ID ose fjalëkalim i gabuar. Ju lutem provoni përsëri.');
    }
  };

  const signUp = async (teacherId: number, fullName: string, email: string, password: string) => {
    try {
      // Check if this teacher ID already has an account
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('teacher_id', teacherId)
        .single();

      if (existingProfile) {
        toast.error('Ky mësues tashmë ka një llogari.');
        return;
      }

      // Create auth user
      const authEmail = email || `teacher${teacherId}@school.local`;
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: authEmail,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: {
            teacher_id: teacherId,
            full_name: fullName,
          }
        }
      });

      if (authError) throw authError;

      if (authData.user) {
        // Profili dhe roli do të krijohen automatikisht nga trigger-i handle_new_user në backend
        toast.success('Llogaria u krijua me sukses! Ju lutem hyni.');
        navigate('/auth');
      }
    } catch (error: any) {
      console.error('Sign up error:', error);
      toast.error(error.message || 'Gabim gjatë krijimit të llogarisë.');
    }
  };

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      
      setUser(null);
      setSession(null);
      setProfile(null);
      setUserRole(null);
      navigate('/auth');
      toast.success('Keni dalë me sukses!');
    } catch (error: any) {
      console.error('Sign out error:', error);
      toast.error('Gabim gjatë daljes.');
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, profile, userRole, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
