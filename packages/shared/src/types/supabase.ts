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
          theme_id: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: number
          image_url: string
          is_active?: boolean
          sort_order?: number
          theme_id?: number | null
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: number
          image_url?: string
          is_active?: boolean
          sort_order?: number
          theme_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "memory_card_images_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "memory_themes"
            referencedColumns: ["id"]
          },
        ]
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
      memory_themes: {
        Row: {
          back_image_url: string | null
          created_at: string
          id: number
          is_active: boolean
          name_en: string
          name_ja: string
          name_ko: string
        }
        ComputedFields: never
        Insert: {
          back_image_url?: string | null
          created_at?: string
          id?: number
          is_active?: boolean
          name_en: string
          name_ja: string
          name_ko: string
        }
        Update: {
          back_image_url?: string | null
          created_at?: string
          id?: number
          is_active?: boolean
          name_en?: string
          name_ja?: string
          name_ko?: string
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
      sequence_rankings: {
        Row: {
          board: string
          created_at: string
          elapsed_ms: number
          id: number
          nickname: string
          steps: number
        }
        ComputedFields: never
        Insert: {
          board: string
          created_at?: string
          elapsed_ms: number
          id?: number
          nickname: string
          steps: number
        }
        Update: {
          board?: string
          created_at?: string
          elapsed_ms?: number
          id?: number
          nickname?: string
          steps?: number
        }
        Relationships: []
      }
      sequence_sessions: {
        Row: {
          board: string
          elapsed_ms: number | null
          finished_at: string | null
          id: string
          started_at: string
          steps: number | null
          submitted: boolean
        }
        ComputedFields: never
        Insert: {
          board: string
          elapsed_ms?: number | null
          finished_at?: string | null
          id?: string
          started_at?: string
          steps?: number | null
          submitted?: boolean
        }
        Update: {
          board?: string
          elapsed_ms?: number | null
          finished_at?: string | null
          id?: string
          started_at?: string
          steps?: number | null
          submitted?: boolean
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
      sliding_daily: {
        Row: {
          created_at: string
          image_id: number
          puzzle_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          image_id: number
          puzzle_date: string
        }
        Update: {
          created_at?: string
          image_id?: number
          puzzle_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "sliding_daily_image_id_fkey"
            columns: ["image_id"]
            isOneToOne: false
            referencedRelation: "sliding_images"
            referencedColumns: ["id"]
          },
        ]
      }
      sliding_images: {
        Row: {
          author: string | null
          created_at: string
          deleted_at: string | null
          id: number
          image_url: string
          is_active: boolean
          sort_order: number
          source: string | null
          source_id: string | null
          source_url: string | null
          thumbnail_url: string
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: number
          image_url: string
          is_active?: boolean
          sort_order?: number
          source?: string | null
          source_id?: string | null
          source_url?: string | null
          thumbnail_url: string
        }
        Update: {
          author?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: number
          image_url?: string
          is_active?: boolean
          sort_order?: number
          source?: string | null
          source_id?: string | null
          source_url?: string | null
          thumbnail_url?: string
        }
        Relationships: []
      }
      sliding_levels: {
        Row: {
          created_at: string
          id: number
          is_active: boolean
          size: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          is_active?: boolean
          size: number
        }
        Update: {
          created_at?: string
          id?: number
          is_active?: boolean
          size?: number
        }
        Relationships: []
      }
      sliding_rankings: {
        Row: {
          created_at: string
          elapsed_ms: number
          id: number
          image_id: number
          level_id: number
          moves: number
          nickname: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          elapsed_ms: number
          id?: number
          image_id: number
          level_id: number
          moves: number
          nickname: string
        }
        Update: {
          created_at?: string
          elapsed_ms?: number
          id?: number
          image_id?: number
          level_id?: number
          moves?: number
          nickname?: string
        }
        Relationships: [
          {
            foreignKeyName: "sliding_rankings_image_id_fkey"
            columns: ["image_id"]
            isOneToOne: false
            referencedRelation: "sliding_images"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sliding_rankings_level_id_fkey"
            columns: ["level_id"]
            isOneToOne: false
            referencedRelation: "sliding_levels"
            referencedColumns: ["id"]
          },
        ]
      }
      sliding_sessions: {
        Row: {
          elapsed_ms: number | null
          finished_at: string | null
          id: string
          image_id: number | null
          level_id: number
          mode: string
          moves: number | null
          started_at: string
          submitted: boolean
        }
        ComputedFields: never
        Insert: {
          elapsed_ms?: number | null
          finished_at?: string | null
          id?: string
          image_id?: number | null
          level_id: number
          mode?: string
          moves?: number | null
          started_at?: string
          submitted?: boolean
        }
        Update: {
          elapsed_ms?: number | null
          finished_at?: string | null
          id?: string
          image_id?: number | null
          level_id?: number
          mode?: string
          moves?: number | null
          started_at?: string
          submitted?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "sliding_sessions_image_id_fkey"
            columns: ["image_id"]
            isOneToOne: false
            referencedRelation: "sliding_images"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sliding_sessions_level_id_fkey"
            columns: ["level_id"]
            isOneToOne: false
            referencedRelation: "sliding_levels"
            referencedColumns: ["id"]
          },
        ]
      }
      sudoku_levels: {
        Row: {
          box_cols: number
          box_rows: number
          created_at: string
          difficulty: string
          givens_max: number
          givens_min: number
          id: number
          is_active: boolean
          size: number
          symbol_set: string
        }
        ComputedFields: never
        Insert: {
          box_cols: number
          box_rows: number
          created_at?: string
          difficulty?: string
          givens_max: number
          givens_min: number
          id?: number
          is_active?: boolean
          size: number
          symbol_set?: string
        }
        Update: {
          box_cols?: number
          box_rows?: number
          created_at?: string
          difficulty?: string
          givens_max?: number
          givens_min?: number
          id?: number
          is_active?: boolean
          size?: number
          symbol_set?: string
        }
        Relationships: []
      }
      sudoku_puzzles: {
        Row: {
          created_at: string
          givens: string
          id: number
          level_id: number
          puzzle_date: string | null
          solution: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          givens: string
          id?: number
          level_id: number
          puzzle_date?: string | null
          solution: string
        }
        Update: {
          created_at?: string
          givens?: string
          id?: number
          level_id?: number
          puzzle_date?: string | null
          solution?: string
        }
        Relationships: [
          {
            foreignKeyName: "sudoku_puzzles_level_id_fkey"
            columns: ["level_id"]
            isOneToOne: false
            referencedRelation: "sudoku_levels"
            referencedColumns: ["id"]
          },
        ]
      }
      sudoku_rankings: {
        Row: {
          created_at: string
          elapsed_ms: number
          id: number
          nickname: string
          puzzle_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          elapsed_ms: number
          id?: number
          nickname: string
          puzzle_id: number
        }
        Update: {
          created_at?: string
          elapsed_ms?: number
          id?: number
          nickname?: string
          puzzle_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "sudoku_rankings_puzzle_id_fkey"
            columns: ["puzzle_id"]
            isOneToOne: false
            referencedRelation: "sudoku_puzzles"
            referencedColumns: ["id"]
          },
        ]
      }
      sudoku_sessions: {
        Row: {
          began: boolean
          elapsed_ms: number | null
          finished_at: string | null
          hints_used: number
          id: string
          mistakes: number
          mode: string
          puzzle_id: number
          started_at: string
          submitted: boolean
        }
        ComputedFields: never
        Insert: {
          began?: boolean
          elapsed_ms?: number | null
          finished_at?: string | null
          hints_used?: number
          id?: string
          mistakes?: number
          mode: string
          puzzle_id: number
          started_at?: string
          submitted?: boolean
        }
        Update: {
          began?: boolean
          elapsed_ms?: number | null
          finished_at?: string | null
          hints_used?: number
          id?: string
          mistakes?: number
          mode?: string
          puzzle_id?: number
          started_at?: string
          submitted?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "sudoku_sessions_puzzle_id_fkey"
            columns: ["puzzle_id"]
            isOneToOne: false
            referencedRelation: "sudoku_puzzles"
            referencedColumns: ["id"]
          },
        ]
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
      increment_pentomino_download: {
        Args: { p_pentomino_id: number }
        Returns: undefined
      }
      increment_pentomino_view: {
        Args: { p_pentomino_id: number }
        Returns: undefined
      }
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
      sequence_finish: {
        Args: { p_session_id: string; p_steps: number }
        Returns: Json
      }
      sequence_rank_of: {
        Args: { p_board: string; p_elapsed_ms: number; p_steps: number }
        Returns: number
      }
      sequence_start: { Args: { p_board: string }; Returns: string }
      sequence_submit: {
        Args: { p_nickname: string; p_session_id: string }
        Returns: number
      }
      sliding_daily_image: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          image_id: number
          puzzle_date: string
        }
        SetofOptions: {
          from: "*"
          to: "sliding_daily"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      sliding_daily_info: { Args: Record<PropertyKey, never>; Returns: Json }
      sliding_finish: {
        Args: { p_moves: number; p_session_id: string }
        Returns: Json
      }
      sliding_rank_of: {
        Args: {
          p_elapsed_ms: number
          p_image_id: number
          p_level_id: number
          p_moves: number
        }
        Returns: number
      }
      sliding_start: {
        Args: { p_image_id?: number; p_level_id: number; p_mode?: string }
        Returns: Json
      }
      sliding_submit: {
        Args: { p_nickname: string; p_session_id: string }
        Returns: number
      }
      sliding_today: { Args: Record<PropertyKey, never>; Returns: string }
      sudoku_admin_generate_daily: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      sudoku_admin_pool: {
        Args: Record<PropertyKey, never>
        Returns: {
          difficulty: string
          level_id: number
          size: number
          total: number
        }[]
      }
      sudoku_admin_puzzle: { Args: { p_puzzle_id: number }; Returns: Json }
      sudoku_admin_range: {
        Args: { p_from: string; p_to: string }
        Returns: {
          difficulty: string
          level_id: number
          puzzle_date: string
          puzzle_id: number
          rank_count: number
          size: number
        }[]
      }
      sudoku_begin: { Args: { p_session_id: string }; Returns: undefined }
      sudoku_can_place: {
        Args: {
          p_box_cols: number
          p_box_rows: number
          p_grid: number[]
          p_idx: number
          p_size: number
          p_val: number
        }
        Returns: boolean
      }
      sudoku_count: {
        Args: {
          p_box_cols: number
          p_box_rows: number
          p_grid: number[]
          p_limit: number
          p_size: number
        }
        Returns: number
      }
      sudoku_daily_info: { Args: { p_level_id: number }; Returns: Json }
      sudoku_fill: {
        Args: {
          p_box_cols: number
          p_box_rows: number
          p_grid: number[]
          p_size: number
        }
        Returns: number[]
      }
      sudoku_finish: {
        Args: { p_grid: string; p_session_id: string }
        Returns: Json
      }
      sudoku_generate: {
        Args: { p_date?: string; p_level_id: number }
        Returns: number
      }
      sudoku_generate_daily: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      sudoku_hint: {
        Args: { p_index: number; p_session_id: string }
        Returns: number
      }
      sudoku_rank_of: {
        Args: { p_elapsed_ms: number; p_puzzle_id: number }
        Returns: number
      }
      sudoku_sheet: {
        Args: { p_count?: number; p_level_id: number }
        Returns: {
          givens: string
          solution: string
        }[]
      }
      sudoku_start: {
        Args: { p_level_id: number; p_mode?: string; p_puzzle_id?: number }
        Returns: Json
      }
      sudoku_submit: {
        Args: { p_nickname: string; p_session_id: string }
        Returns: number
      }
      sudoku_to_text: { Args: { p_grid: number[] }; Returns: string }
      sudoku_today: { Args: Record<PropertyKey, never>; Returns: string }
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
