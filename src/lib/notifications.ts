import { supabase } from '@/integrations/supabase/client';

type NotificationType = 'leave_request' | 'leave_approved' | 'leave_rejected' | 'substitution_assigned';

interface NotificationData {
  teacherName?: string;
  startDate?: string;
  endDate?: string;
  reason?: string;
  adminNotes?: string;
  substitutionDate?: string;
  className?: string;
  period?: number;
}

export const sendNotificationEmail = async (
  type: NotificationType,
  recipientEmail: string,
  recipientName: string,
  data: NotificationData
) => {
  try {
    const { data: response, error } = await supabase.functions.invoke('send-notification-email', {
      body: {
        type,
        recipientEmail,
        recipientName,
        data,
      },
    });

    if (error) {
      console.error('Error sending notification email:', error);
      return { success: false, error };
    }

    return { success: true, data: response };
  } catch (err) {
    console.error('Error calling notification function:', err);
    return { success: false, error: err };
  }
};

export const createInAppNotification = async (
  userId: string,
  title: string,
  message: string,
  type: string
) => {
  try {
    const { error } = await supabase.from('notifications').insert({
      user_id: userId,
      title,
      message,
      type,
      read: false,
    });

    if (error) {
      console.error('Error creating notification:', error);
      return { success: false, error };
    }

    return { success: true };
  } catch (err) {
    console.error('Error creating notification:', err);
    return { success: false, error: err };
  }
};

// Helper to notify admins about new leave requests
export const notifyAdminsAboutLeaveRequest = async (
  teacherName: string,
  startDate: string,
  endDate: string,
  reason: string
) => {
  try {
    // Get all admin users
    const { data: adminRoles } = await supabase
      .from('user_roles')
      .select('user_id')
      .eq('role', 'admin');

    if (!adminRoles) return;

    // Get admin profiles
    const adminIds = adminRoles.map(r => r.user_id);
    const { data: adminProfiles } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .in('id', adminIds);

    if (!adminProfiles) return;

    // Send notifications to all admins
    for (const admin of adminProfiles) {
      // In-app notification
      await createInAppNotification(
        admin.id,
        'Kërkesë e Re për Leje',
        `${teacherName} ka bërë kërkesë për leje nga ${startDate} deri ${endDate}`,
        'leave_request'
      );

      // Email notification (if email exists)
      if (admin.email) {
        await sendNotificationEmail('leave_request', admin.email, admin.full_name, {
          teacherName,
          startDate,
          endDate,
          reason,
        });
      }
    }
  } catch (err) {
    console.error('Error notifying admins:', err);
  }
};

// Helper to notify teacher about leave decision
export const notifyTeacherAboutLeaveDecision = async (
  teacherId: number,
  approved: boolean,
  startDate: string,
  endDate: string,
  adminNotes?: string
) => {
  try {
    // Get teacher profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .eq('teacher_id', teacherId)
      .single();

    if (!profile) return;

    const type = approved ? 'leave_approved' : 'leave_rejected';
    const title = approved ? 'Leja u Aprovua' : 'Leja u Refuzua';
    const message = approved
      ? `Kërkesa juaj për leje nga ${startDate} deri ${endDate} u aprovua`
      : `Kërkesa juaj për leje nga ${startDate} deri ${endDate} u refuzua`;

    // In-app notification
    await createInAppNotification(profile.id, title, message, type);

    // Email notification (if email exists)
    if (profile.email) {
      await sendNotificationEmail(type, profile.email, profile.full_name, {
        startDate,
        endDate,
        adminNotes,
      });
    }
  } catch (err) {
    console.error('Error notifying teacher:', err);
  }
};

// Helper to notify substitute teacher
export const notifySubstituteTeacher = async (
  substituteTeacherId: number,
  substitutionDate: string,
  className: string,
  period: number
) => {
  try {
    // Get substitute teacher profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .eq('teacher_id', substituteTeacherId)
      .single();

    if (!profile) return;

    // In-app notification
    await createInAppNotification(
      profile.id,
      'Zëvendësim i Caktuar',
      `Jeni caktuar si zëvendësues më ${substitutionDate} për klasën ${className}, ora ${period}`,
      'substitution_assigned'
    );

    // Email notification (if email exists)
    if (profile.email) {
      await sendNotificationEmail('substitution_assigned', profile.email, profile.full_name, {
        substitutionDate,
        className,
        period,
      });
    }
  } catch (err) {
    console.error('Error notifying substitute:', err);
  }
};
