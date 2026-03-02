export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      announcements: {
        Row: {
          content: string
          created_at: string | null
          created_by: string | null
          expires_at: string | null
          id: string
          priority: string
          title: string
          updated_at: string | null
        }
        Insert: {
          content: string
          created_at?: string | null
          created_by?: string | null
          expires_at?: string | null
          id?: string
          priority?: string
          title: string
          updated_at?: string | null
        }
        Update: {
          content?: string
          created_at?: string | null
          created_by?: string | null
          expires_at?: string | null
          id?: string
          priority?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          created_at: string | null
          id: string
          ip_address: unknown
          new_data: Json | null
          old_data: Json | null
          record_id: string | null
          table_name: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string | null
          id?: string
          ip_address?: unknown
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: string
          ip_address?: unknown
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      classes: {
        Row: {
          created_at: string | null
          id: string
          name: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          name: string
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      document_shares: {
        Row: {
          created_at: string | null
          description: string | null
          file_path: string
          file_type: string
          id: string
          is_public: boolean | null
          title: string
          updated_at: string | null
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          file_path: string
          file_type: string
          id?: string
          is_public?: boolean | null
          title: string
          updated_at?: string | null
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          file_path?: string
          file_type?: string
          id?: string
          is_public?: boolean | null
          title?: string
          updated_at?: string | null
          uploaded_by?: string | null
        }
        Relationships: []
      }
      leave_balance: {
        Row: {
          academic_year: string
          created_at: string | null
          id: string
          leave_type: string
          remaining_days: number
          teacher_id: number
          total_days: number
          updated_at: string | null
          used_days: number
        }
        Insert: {
          academic_year: string
          created_at?: string | null
          id?: string
          leave_type: string
          remaining_days?: number
          teacher_id: number
          total_days?: number
          updated_at?: string | null
          used_days?: number
        }
        Update: {
          academic_year?: string
          created_at?: string | null
          id?: string
          leave_type?: string
          remaining_days?: number
          teacher_id?: number
          total_days?: number
          updated_at?: string | null
          used_days?: number
        }
        Relationships: []
      }
      leave_comments: {
        Row: {
          comment: string
          created_at: string | null
          id: string
          leave_request_id: string | null
          user_id: string | null
        }
        Insert: {
          comment: string
          created_at?: string | null
          id?: string
          leave_request_id?: string | null
          user_id?: string | null
        }
        Update: {
          comment?: string
          created_at?: string | null
          id?: string
          leave_request_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leave_comments_leave_request_id_fkey"
            columns: ["leave_request_id"]
            isOneToOne: false
            referencedRelation: "leave_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_requests: {
        Row: {
          academic_year: string | null
          admin_notes: string | null
          created_at: string | null
          end_date: string
          end_period: number | null
          id: string
          leave_type: string | null
          reason: string
          start_date: string
          start_period: number | null
          status: Database["public"]["Enums"]["leave_status"] | null
          teacher_id: number | null
          updated_at: string | null
        }
        Insert: {
          academic_year?: string | null
          admin_notes?: string | null
          created_at?: string | null
          end_date: string
          end_period?: number | null
          id?: string
          leave_type?: string | null
          reason: string
          start_date: string
          start_period?: number | null
          status?: Database["public"]["Enums"]["leave_status"] | null
          teacher_id?: number | null
          updated_at?: string | null
        }
        Update: {
          academic_year?: string | null
          admin_notes?: string | null
          created_at?: string | null
          end_date?: string
          end_period?: number | null
          id?: string
          leave_type?: string | null
          reason?: string
          start_date?: string
          start_period?: number | null
          status?: Database["public"]["Enums"]["leave_status"] | null
          teacher_id?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leave_requests_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["teacher_id"]
          },
        ]
      }
      leave_templates: {
        Row: {
          created_at: string | null
          created_by: string | null
          default_duration: number
          default_reason: string | null
          id: string
          is_public: boolean | null
          leave_type: string
          name: string
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          default_duration: number
          default_reason?: string | null
          id?: string
          is_public?: boolean | null
          leave_type: string
          name: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          default_duration?: number
          default_reason?: string | null
          id?: string
          is_public?: boolean | null
          leave_type?: string
          name?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          content: string
          created_at: string | null
          id: string
          parent_message_id: string | null
          read: boolean | null
          receiver_id: string | null
          sender_id: string | null
          subject: string
          updated_at: string | null
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          parent_message_id?: string | null
          read?: boolean | null
          receiver_id?: string | null
          sender_id?: string | null
          subject: string
          updated_at?: string | null
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          parent_message_id?: string | null
          read?: boolean | null
          receiver_id?: string | null
          sender_id?: string | null
          subject?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_parent_message_id_fkey"
            columns: ["parent_message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string | null
          id: string
          message: string
          read: boolean | null
          title: string
          type: string
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          message: string
          read?: boolean | null
          title: string
          type: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          message?: string
          read?: boolean | null
          title?: string
          type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string | null
          department: string | null
          email: string | null
          full_name: string
          id: string
          phone: string | null
          preferences: Json | null
          qualifications: string[] | null
          teacher_id: number
          work_history: string | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          department?: string | null
          email?: string | null
          full_name: string
          id: string
          phone?: string | null
          preferences?: Json | null
          qualifications?: string[] | null
          teacher_id: number
          work_history?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          department?: string | null
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          preferences?: Json | null
          qualifications?: string[] | null
          teacher_id?: number
          work_history?: string | null
        }
        Relationships: []
      }
      room_bookings: {
        Row: {
          booking_date: string
          created_at: string | null
          end_period: number
          id: string
          purpose: string
          room_id: string | null
          start_period: number
          status: string | null
          teacher_id: number
          updated_at: string | null
        }
        Insert: {
          booking_date: string
          created_at?: string | null
          end_period: number
          id?: string
          purpose: string
          room_id?: string | null
          start_period: number
          status?: string | null
          teacher_id: number
          updated_at?: string | null
        }
        Update: {
          booking_date?: string
          created_at?: string | null
          end_period?: number
          id?: string
          purpose?: string
          room_id?: string | null
          start_period?: number
          status?: string | null
          teacher_id?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "room_bookings_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      rooms: {
        Row: {
          capacity: number | null
          created_at: string | null
          equipment: string[] | null
          id: string
          name: string
        }
        Insert: {
          capacity?: number | null
          created_at?: string | null
          equipment?: string[] | null
          id?: string
          name: string
        }
        Update: {
          capacity?: number | null
          created_at?: string | null
          equipment?: string[] | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      schedule_entries: {
        Row: {
          class_id: string | null
          created_at: string | null
          day: Database["public"]["Enums"]["day_of_week"]
          id: string
          lesson_type: Database["public"]["Enums"]["lesson_type"]
          period: number
          teacher_id: number | null
          teacher_id_2: number | null
        }
        Insert: {
          class_id?: string | null
          created_at?: string | null
          day: Database["public"]["Enums"]["day_of_week"]
          id?: string
          lesson_type: Database["public"]["Enums"]["lesson_type"]
          period: number
          teacher_id?: number | null
          teacher_id_2?: number | null
        }
        Update: {
          class_id?: string | null
          created_at?: string | null
          day?: Database["public"]["Enums"]["day_of_week"]
          id?: string
          lesson_type?: Database["public"]["Enums"]["lesson_type"]
          period?: number
          teacher_id?: number | null
          teacher_id_2?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "schedule_entries_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_entries_teacher_id_2_fkey"
            columns: ["teacher_id_2"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["teacher_id"]
          },
          {
            foreignKeyName: "schedule_entries_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["teacher_id"]
          },
        ]
      }
      substitutions: {
        Row: {
          confirmed_at: string | null
          created_at: string | null
          id: string
          notes: string | null
          original_teacher_id: number | null
          schedule_entry_id: string | null
          status: string | null
          substitute_teacher_id: number | null
          substitution_date: string
        }
        Insert: {
          confirmed_at?: string | null
          created_at?: string | null
          id?: string
          notes?: string | null
          original_teacher_id?: number | null
          schedule_entry_id?: string | null
          status?: string | null
          substitute_teacher_id?: number | null
          substitution_date: string
        }
        Update: {
          confirmed_at?: string | null
          created_at?: string | null
          id?: string
          notes?: string | null
          original_teacher_id?: number | null
          schedule_entry_id?: string | null
          status?: string | null
          substitute_teacher_id?: number | null
          substitution_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "substitutions_original_teacher_id_fkey"
            columns: ["original_teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["teacher_id"]
          },
          {
            foreignKeyName: "substitutions_schedule_entry_id_fkey"
            columns: ["schedule_entry_id"]
            isOneToOne: false
            referencedRelation: "schedule_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "substitutions_substitute_teacher_id_fkey"
            columns: ["substitute_teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["teacher_id"]
          },
        ]
      }
      teacher_availability: {
        Row: {
          created_at: string | null
          date: string
          id: string
          is_available: boolean | null
          notes: string | null
          teacher_id: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          date: string
          id?: string
          is_available?: boolean | null
          notes?: string | null
          teacher_id: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          date?: string
          id?: string
          is_available?: boolean | null
          notes?: string | null
          teacher_id?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calculate_teacher_weekly_hours: {
        Args: { p_teacher_id: number }
        Returns: {
          classes_count: number
          practice_periods: number
          theory_periods: number
          total_periods: number
        }[]
      }
      check_schedule_conflict: {
        Args: {
          p_class_id?: string
          p_day: string
          p_period: number
          p_teacher_id: number
        }
        Returns: {
          conflict_exists: boolean
          conflict_message: string
        }[]
      }
      create_pending_leave_reminder: { Args: never; Returns: undefined }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      initialize_teacher_leave_balances: {
        Args: {
          p_academic_year: string
          p_personal_days?: number
          p_sick_days?: number
          p_vacation_days?: number
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "teacher"
      day_of_week: "monday" | "tuesday" | "wednesday" | "thursday" | "friday"
      leave_status: "pending" | "approved" | "rejected"
      lesson_type: "theory" | "practice" | "practice_split"
      user_role: "admin" | "teacher"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "teacher"],
      day_of_week: ["monday", "tuesday", "wednesday", "thursday", "friday"],
      leave_status: ["pending", "approved", "rejected"],
      lesson_type: ["theory", "practice", "practice_split"],
      user_role: ["admin", "teacher"],
    },
  },
} as const
