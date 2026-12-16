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
      contacts: {
        Row: {
          contents: string
          created_at: string
          deleted_at: string | null
          email: string
          id: number
          status: number
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          contents: string
          created_at?: string
          deleted_at?: string | null
          email?: string
          id?: number
          status?: number
          title: string
          updated_at?: string | null
        }
        Update: {
          contents?: string
          created_at?: string
          deleted_at?: string | null
          email?: string
          id?: number
          status?: number
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      memory_card_images: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: number
          image_url: string
          is_active: boolean
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: number
          image_url: string
          is_active?: boolean
          sort_order?: number
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: number
          image_url?: string
          is_active?: boolean
          sort_order?: number
        }
        Relationships: []
      }
      memory_levels: {
        Row: {
          col_count: number
          created_at: string
          id: number
          is_active: boolean
          row_count: number
        }
        ComputedFields: never
        Insert: {
          col_count: number
          created_at?: string
          id?: number
          is_active?: boolean
          row_count: number
        }
        Update: {
          col_count?: number
          created_at?: string
          id?: number
          is_active?: boolean
          row_count?: number
        }
        Relationships: []
      }
      memory_rankings: {
        Row: {
          created_at: string
          elapsed_ms: number
          id: number
          level_id: number
          moves: number
          nickname: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          elapsed_ms: number
          id?: number
          level_id: number
          moves: number
          nickname: string
        }
        Update: {
          created_at?: string
          elapsed_ms?: number
          id?: number
          level_id?: number
          moves?: number
          nickname?: string
        }
        Relationships: [
          {
            foreignKeyName: "memory_rankings_level_id_fkey"
            columns: ["level_id"]
            isOneToOne: false
            referencedRelation: "memory_levels"
            referencedColumns: ["id"]
          },
        ]
      }
      memory_sessions: {
        Row: {
          elapsed_ms: number | null
          finished_at: string | null
          id: string
          level_id: number
          moves: number | null
          started_at: string
          submitted: boolean
        }
        ComputedFields: never
        Insert: {
          elapsed_ms?: number | null
          finished_at?: string | null
          id?: string
          level_id: number
          moves?: number | null
          started_at?: string
          submitted?: boolean
        }
        Update: {
          elapsed_ms?: number | null
          finished_at?: string | null
          id?: string
          level_id?: number
          moves?: number | null
          started_at?: string
          submitted?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "memory_sessions_level_id_fkey"
            columns: ["level_id"]
            isOneToOne: false
            referencedRelation: "memory_levels"
            referencedColumns: ["id"]
          },
        ]
      }
      memory_settings: {
        Row: {
          back_image_url: string | null
          id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          back_image_url?: string | null
          id?: number
          updated_at?: string
        }
        Update: {
          back_image_url?: string | null
          id?: number
          updated_at?: string
        }
        Relationships: []
      }
      pentominos: {
        Row: {
          category: string | null
          created_at: string
          deleted_at: string | null
          difficulty: number
          download_count: number
          id: number
          is_official: boolean
          json_url: string
          key: string | null
          pieces: NonNullable<Json>
          show_answer_preview: boolean
          thumbnail_url: string
          title: string | null
          title_lang: string | null
          updated_at: string
          user_id: string | null
          view_count: number
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          deleted_at?: string | null
          difficulty?: number
          download_count?: number
          id?: number
          is_official?: boolean
          json_url: string
          key?: string | null
          pieces?: NonNullable<Json>
          show_answer_preview?: boolean
          thumbnail_url: string
          title?: string | null
          title_lang?: string | null
          updated_at?: string
          user_id?: string | null
          view_count?: number
        }
        Update: {
          category?: string | null
          created_at?: string
          deleted_at?: string | null
          difficulty?: number
          download_count?: number
          id?: number
          is_official?: boolean
          json_url?: string
          key?: string | null
          pieces?: NonNullable<Json>
          show_answer_preview?: boolean
          thumbnail_url?: string
          title?: string | null
          title_lang?: string | null
          updated_at?: string
          user_id?: string | null
          view_count?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          deleted_at: string | null
          email: string
          id: string
          status: number
          tier: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          email?: string
          id: string
          status?: number
          tier?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          email?: string
          id?: string
          status?: number
          tier?: number
          updated_at?: string
        }
        Relationships: []
      }
      shop_links: {
        Row: {
          created_at: string
          deleted_at: string | null
          description: string | null
          id: number
          is_active: boolean
          is_affiliate: boolean
          logo_url: string | null
          name: string
          sort_order: number
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          id?: number
          is_active?: boolean
          is_affiliate?: boolean
          logo_url?: string | null
          name: string
          sort_order?: number
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          id?: number
          is_active?: boolean
          is_affiliate?: boolean
          logo_url?: string | null
          name?: string
          sort_order?: number
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      tangrams: {
        Row: {
          category: string | null
          created_at: string
          deleted_at: string | null
          difficulty: number
          download_count: number
          id: number
          is_official: boolean
          json_url: string
          key: string | null
          show_answer_preview: boolean
          thumbnail_url: string
          title: string | null
          title_lang: string | null
          updated_at: string
          user_id: string | null
          view_count: number
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          deleted_at?: string | null
          difficulty?: number
          download_count?: number
          id?: number
          is_official?: boolean
          json_url?: string
          key?: string | null
          show_answer_preview?: boolean
          thumbnail_url?: string
          title?: string | null
          title_lang?: string | null
          updated_at?: string
          user_id?: string | null
          view_count?: number
        }
        Update: {
          category?: string | null
          created_at?: string
          deleted_at?: string | null
          difficulty?: number
          download_count?: number
          id?: number
          is_official?: boolean
          json_url?: string
          key?: string | null
          show_answer_preview?: boolean
          thumbnail_url?: string
          title?: string | null
          title_lang?: string | null
          updated_at?: string
          user_id?: string | null
          view_count?: number
        }
        Relationships: []
      }
      translation_meta: {
        Row: {
          created_at: string
          en: string
          id: number
          ja: string
          key: string
          ko: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          en?: string
          id?: number
          ja?: string
          key?: string
          ko?: string
        }
        Update: {
          created_at?: string
          en?: string
          id?: number
          ja?: string
          key?: string
          ko?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_user_tier: { Args: Record<PropertyKey, never>; Returns: number }
      increment_tangram_download: {
        Args: { p_tangram_id: number }
        Returns: undefined
      }
      increment_tangram_view: {
        Args: { p_tangram_id: number }
        Returns: undefined
      }
      is_admin: { Args: { uid: string }; Returns: boolean }
      is_valid_pentomino_pieces: { Args: { pieces: Json }; Returns: boolean }
      memory_finish: {
        Args: { p_moves: number; p_session_id: string }
        Returns: Json
      }
      memory_rank_of: {
        Args: { p_elapsed_ms: number; p_level_id: number; p_moves: number }
        Returns: number
      }
      memory_start: { Args: { p_level_id: number }; Returns: string }
      memory_submit: {
        Args: { p_nickname: string; p_session_id: string }
        Returns: number
      }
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
