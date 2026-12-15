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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      ai_evidence: {
        Row: {
          event_id: string | null
          id: string
          insight_id: string
          label: string | null
        }
        ComputedFields: never
        Insert: {
          event_id?: string | null
          id?: string
          insight_id: string
          label?: string | null
        }
        Update: {
          event_id?: string | null
          id?: string
          insight_id?: string
          label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_evidence_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_evidence_insight_id_fkey"
            columns: ["insight_id"]
            isOneToOne: false
            referencedRelation: "ai_insights"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_insights: {
        Row: {
          category: string
          confidence: string
          created_at: string
          generated_by: string
          id: string
          limitations: string | null
          observation: string
          patient_id: string
          timeframe: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          confidence?: string
          created_at?: string
          generated_by?: string
          id?: string
          limitations?: string | null
          observation: string
          patient_id: string
          timeframe?: string | null
        }
        Update: {
          category?: string
          confidence?: string
          created_at?: string
          generated_by?: string
          id?: string
          limitations?: string | null
          observation?: string
          patient_id?: string
          timeframe?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_insights_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      caregiver_predictions: {
        Row: {
          basis: string | null
          created_at: string
          hours_to_event: number | null
          id: string
          matched_event_id: string | null
          outcome: string
          patient_id: string
          predicted_at: string
          transcript: string | null
          window_hint: string | null
        }
        ComputedFields: never
        Insert: {
          basis?: string | null
          created_at?: string
          hours_to_event?: number | null
          id?: string
          matched_event_id?: string | null
          outcome?: string
          patient_id: string
          predicted_at?: string
          transcript?: string | null
          window_hint?: string | null
        }
        Update: {
          basis?: string | null
          created_at?: string
          hours_to_event?: number | null
          id?: string
          matched_event_id?: string | null
          outcome?: string
          patient_id?: string
          predicted_at?: string
          transcript?: string | null
          window_hint?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "caregiver_predictions_matched_event_id_fkey"
            columns: ["matched_event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caregiver_predictions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      clusters: {
        Row: {
          created_at: string
          ended_at: string | null
          external_key: string | null
          id: string
          notes: string | null
          patient_id: string
          started_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ended_at?: string | null
          external_key?: string | null
          id?: string
          notes?: string | null
          patient_id: string
          started_at?: string | null
        }
        Update: {
          created_at?: string
          ended_at?: string | null
          external_key?: string | null
          id?: string
          notes?: string | null
          patient_id?: string
          started_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clusters_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      event_observations: {
        Row: {
          detail: string | null
          event_id: string
          id: string
          label: string
          observed_at: string | null
          offset_seconds: number | null
          origin: string
          phase: string
        }
        ComputedFields: never
        Insert: {
          detail?: string | null
          event_id: string
          id?: string
          label: string
          observed_at?: string | null
          offset_seconds?: number | null
          origin?: string
          phase?: string
        }
        Update: {
          detail?: string | null
          event_id?: string
          id?: string
          label?: string
          observed_at?: string | null
          offset_seconds?: number | null
          origin?: string
          phase?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_observations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_timestamps: {
        Row: {
          event_id: string
          id: string
          marker: string
          occurred_at: string
          offset_seconds: number | null
        }
        ComputedFields: never
        Insert: {
          event_id: string
          id?: string
          marker: string
          occurred_at: string
          offset_seconds?: number | null
        }
        Update: {
          event_id?: string
          id?: string
          marker?: string
          occurred_at?: string
          offset_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "event_timestamps_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          caregiver_summary: string | null
          cluster_id: string | null
          cluster_position: string | null
          created_at: string
          duration_seconds: number | null
          ended_at: string | null
          event_type: string | null
          event_type_label: string | null
          id: string
          location: string | null
          notes: string | null
          patient_id: string
          raw: Json | null
          record_type: string
          recovery: string | null
          severity: string | null
          source: string
          started_at: string
          status: string
          time_known: boolean
          warning_minutes: number | null
        }
        ComputedFields: never
        Insert: {
          caregiver_summary?: string | null
          cluster_id?: string | null
          cluster_position?: string | null
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          event_type?: string | null
          event_type_label?: string | null
          id?: string
          location?: string | null
          notes?: string | null
          patient_id: string
          raw?: Json | null
          record_type?: string
          recovery?: string | null
          severity?: string | null
          source?: string
          started_at: string
          status?: string
          time_known?: boolean
          warning_minutes?: number | null
        }
        Update: {
          caregiver_summary?: string | null
          cluster_id?: string | null
          cluster_position?: string | null
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          event_type?: string | null
          event_type_label?: string | null
          id?: string
          location?: string | null
          notes?: string | null
          patient_id?: string
          raw?: Json | null
          record_type?: string
          recovery?: string | null
          severity?: string | null
          source?: string
          started_at?: string
          status?: string
          time_known?: boolean
          warning_minutes?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "events_cluster_id_fkey"
            columns: ["cluster_id"]
            isOneToOne: false
            referencedRelation: "clusters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      import_records: {
        Row: {
          created_at: string
          event_id: string | null
          flags: string[] | null
          id: string
          patient_id: string
          raw: NonNullable<Json>
          source_file: string | null
          source_row_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id?: string | null
          flags?: string[] | null
          id?: string
          patient_id: string
          raw: NonNullable<Json>
          source_file?: string | null
          source_row_id?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          event_id?: string | null
          flags?: string[] | null
          id?: string
          patient_id?: string
          raw?: NonNullable<Json>
          source_file?: string | null
          source_row_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "import_records_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_records_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      interventions: {
        Row: {
          event_id: string | null
          given_at: string | null
          id: string
          name: string
          notes: string | null
          outcome: string | null
          patient_id: string
        }
        ComputedFields: never
        Insert: {
          event_id?: string | null
          given_at?: string | null
          id?: string
          name: string
          notes?: string | null
          outcome?: string | null
          patient_id: string
        }
        Update: {
          event_id?: string | null
          given_at?: string | null
          id?: string
          name?: string
          notes?: string | null
          outcome?: string | null
          patient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "interventions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interventions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      medication_changes: {
        Row: {
          change_date: string
          change_type: string
          from_dose: string | null
          id: string
          medication_id: string | null
          medication_name: string
          notes: string | null
          patient_id: string
          reason: string | null
          serum_level: string | null
          to_dose: string | null
        }
        ComputedFields: never
        Insert: {
          change_date: string
          change_type: string
          from_dose?: string | null
          id?: string
          medication_id?: string | null
          medication_name: string
          notes?: string | null
          patient_id: string
          reason?: string | null
          serum_level?: string | null
          to_dose?: string | null
        }
        Update: {
          change_date?: string
          change_type?: string
          from_dose?: string | null
          id?: string
          medication_id?: string | null
          medication_name?: string
          notes?: string | null
          patient_id?: string
          reason?: string | null
          serum_level?: string | null
          to_dose?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "medication_changes_medication_id_fkey"
            columns: ["medication_id"]
            isOneToOne: false
            referencedRelation: "medications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medication_changes_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      medications: {
        Row: {
          adverse_effects: string | null
          created_at: string
          dose: number | null
          frequency: string | null
          id: string
          is_rescue: boolean
          name: string
          notes: string | null
          observed_effects: string | null
          patient_id: string
          route: string | null
          start_date: string | null
          stop_date: string | null
          unit: string | null
        }
        ComputedFields: never
        Insert: {
          adverse_effects?: string | null
          created_at?: string
          dose?: number | null
          frequency?: string | null
          id?: string
          is_rescue?: boolean
          name: string
          notes?: string | null
          observed_effects?: string | null
          patient_id: string
          route?: string | null
          start_date?: string | null
          stop_date?: string | null
          unit?: string | null
        }
        Update: {
          adverse_effects?: string | null
          created_at?: string
          dose?: number | null
          frequency?: string | null
          id?: string
          is_rescue?: boolean
          name?: string
          notes?: string | null
          observed_effects?: string | null
          patient_id?: string
          route?: string | null
          start_date?: string | null
          stop_date?: string | null
          unit?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "medications_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      notes: {
        Row: {
          body: string
          created_at: string
          event_id: string | null
          id: string
          origin: string
          patient_id: string
          transcript_raw: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          event_id?: string | null
          id?: string
          origin?: string
          patient_id: string
          transcript_raw?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          event_id?: string | null
          id?: string
          origin?: string
          patient_id?: string
          transcript_raw?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notes_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_access: {
        Row: {
          email: string | null
          id: string
          patient_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          email?: string | null
          id?: string
          patient_id: string
          user_id?: string | null
        }
        Update: {
          email?: string | null
          id?: string
          patient_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patient_access_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          baseline_description: string | null
          breed: string | null
          created_at: string
          date_of_birth: string | null
          id: string
          name: string
          notes: string | null
          sex: string | null
          slug: string
          species: string | null
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          baseline_description?: string | null
          breed?: string | null
          created_at?: string
          date_of_birth?: string | null
          id?: string
          name: string
          notes?: string | null
          sex?: string | null
          slug: string
          species?: string | null
          weight_kg?: number | null
        }
        Update: {
          baseline_description?: string | null
          breed?: string | null
          created_at?: string
          date_of_birth?: string | null
          id?: string
          name?: string
          notes?: string | null
          sex?: string | null
          slug?: string
          species?: string | null
          weight_kg?: number | null
        }
        Relationships: []
      }
      recovery_records: {
        Row: {
          bucket: string | null
          event_id: string
          id: string
          minutes: number | null
          notes: string | null
        }
        ComputedFields: never
        Insert: {
          bucket?: string | null
          event_id: string
          id?: string
          minutes?: number | null
          notes?: string | null
        }
        Update: {
          bucket?: string | null
          event_id?: string
          id?: string
          minutes?: number | null
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recovery_records_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          content: Json | null
          created_at: string
          id: string
          patient_id: string
          period_end: string | null
          period_start: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          content?: Json | null
          created_at?: string
          id?: string
          patient_id: string
          period_end?: string | null
          period_start?: string | null
          title: string
        }
        Update: {
          content?: Json | null
          created_at?: string
          id?: string
          patient_id?: string
          period_end?: string | null
          period_start?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      veterinary_visits: {
        Row: {
          id: string
          notes: string | null
          outcome: string | null
          patient_id: string
          provider: string | null
          reason: string | null
          visit_date: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          notes?: string | null
          outcome?: string | null
          patient_id: string
          provider?: string | null
          reason?: string | null
          visit_date: string
        }
        Update: {
          id?: string
          notes?: string | null
          outcome?: string | null
          patient_id?: string
          provider?: string | null
          reason?: string | null
          visit_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "veterinary_visits_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
