export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          role: "member" | "admin" | "organizer";
          selected_charity_id: string | null;
          donation_percentage: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          role?: "member" | "admin" | "organizer";
          selected_charity_id?: string | null;
          donation_percentage?: number;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          role?: "member" | "admin" | "organizer";
          selected_charity_id?: string | null;
          donation_percentage?: number;
        };
      };
      scores: {
        Row: {
          id: string;
          user_id: string;
          score: number;
          played_at: string;
          course_name: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          user_id: string;
          score: number;
          played_at?: string;
          course_name?: string | null;
          notes?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["scores"]["Insert"]>;
      };
      charities: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          logo_url: string | null;
          website_url: string | null;
          is_active: boolean;
          total_raised: number;
          created_at: string;
        };
        Insert: {
          name: string;
          description?: string | null;
          logo_url?: string | null;
          website_url?: string | null;
          is_active?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["charities"]["Insert"]>;
      };
      draws: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          draw_date: string;
          status: "upcoming" | "open" | "closed" | "completed";
          prize_description: string | null;
          prize_value: number;
          max_entries: number | null;
          entry_fee: number;
          charity_id: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          title: string;
          draw_date: string;
          description?: string | null;
          status?: "upcoming" | "open" | "closed" | "completed";
          prize_description?: string | null;
          prize_value?: number;
          max_entries?: number | null;
          entry_fee?: number;
          charity_id?: string | null;
          created_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["draws"]["Insert"]>;
      };
      draw_entries: {
        Row: {
          id: string;
          draw_id: string;
          user_id: string;
          entry_number: number;
          created_at: string;
        };
        Insert: {
          draw_id: string;
          user_id: string;
          entry_number: number;
        };
        Update: Partial<Database["public"]["Tables"]["draw_entries"]["Insert"]>;
      };
      winners: {
        Row: {
          id: string;
          draw_id: string;
          user_id: string;
          prize_amount: number;
          charity_donation: number;
          position: number;
          match_count: number | null;
          matched_numbers: number[] | null;
          tier: "five_match" | "four_match" | "three_match" | null;
          claimed: boolean;
          claimed_at: string | null;
          created_at: string;
        };
        Insert: {
          draw_id: string;
          user_id: string;
          prize_amount?: number;
          charity_donation?: number;
          position?: number;
          match_count?: number;
          matched_numbers?: number[];
          tier?: "five_match" | "four_match" | "three_match";
          claimed?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["winners"]["Insert"]>;
      };
      draw_results: {
        Row: {
          id: string;
          draw_id: string;
          winning_numbers: number[];
          total_participants: number;
          five_match_count: number;
          four_match_count: number;
          three_match_count: number;
          executed_at: string;
          created_at: string;
        };
        Insert: {
          draw_id: string;
          winning_numbers: number[];
          total_participants?: number;
          five_match_count?: number;
          four_match_count?: number;
          three_match_count?: number;
        };
        Update: Partial<Database["public"]["Tables"]["draw_results"]["Insert"]>;
      };
      subscriptions: {
        Row: {
          id: string;
          user_id: string;
          plan: "birdie" | "eagle" | "albatross";
          status: "active" | "cancelled" | "past_due";
          current_period_end: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          plan: "birdie" | "eagle" | "albatross";
          status?: "active" | "cancelled" | "past_due";
          current_period_end: string;
        };
        Update: Partial<Database["public"]["Tables"]["subscriptions"]["Insert"]>;
      };
      events: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          date: string;
          location: string;
          image_url: string | null;
          max_participants: number;
          current_participants: number;
          charity_id: string;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["events"]["Row"], "id" | "created_at" | "current_participants">;
        Update: Partial<Database["public"]["Tables"]["events"]["Insert"]>;
      };
      donations: {
        Row: {
          id: string;
          user_id: string;
          charity_id: string;
          amount: number;
          message: string | null;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["donations"]["Row"], "id" | "created_at">;
        Update: Partial<Database["public"]["Tables"]["donations"]["Insert"]>;
      };
      event_registrations: {
        Row: {
          id: string;
          user_id: string;
          event_id: string;
          created_at: string;
        };
        Insert: { user_id: string; event_id: string };
        Update: Partial<Database["public"]["Tables"]["event_registrations"]["Insert"]>;
      };
      score_proofs: {
        Row: {
          id: string;
          user_id: string;
          score_id: string | null;
          file_path: string;
          file_url: string;
          status: "pending" | "approved" | "rejected";
          admin_notes: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_at: string;
        };
        Insert: {
          user_id: string;
          score_id?: string | null;
          file_path: string;
          file_url: string;
          status?: "pending" | "approved" | "rejected";
          admin_notes?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["score_proofs"]["Insert"]> & {
          reviewed_by?: string;
          reviewed_at?: string;
        };
      };
    };
    Views: {
      user_score_summary: {
        Row: {
          user_id: string;
          total_scores: number;
          avg_score: number;
          best_score: number;
          worst_score: number;
          recent_scores: number[];
        };
      };
      draw_leaderboard: {
        Row: {
          user_id: string;
          full_name: string | null;
          total_wins: number;
          total_prize: number;
          total_donated: number;
        };
      };
    };
  };
};

// Table row types
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Score = Database["public"]["Tables"]["scores"]["Row"];
export type Charity = Database["public"]["Tables"]["charities"]["Row"];
export type Draw = Database["public"]["Tables"]["draws"]["Row"];
export type DrawEntry = Database["public"]["Tables"]["draw_entries"]["Row"];
export type Winner = Database["public"]["Tables"]["winners"]["Row"];
export type DrawResult = Database["public"]["Tables"]["draw_results"]["Row"];
export type Subscription = Database["public"]["Tables"]["subscriptions"]["Row"];
export type Event = Database["public"]["Tables"]["events"]["Row"];
export type Donation = Database["public"]["Tables"]["donations"]["Row"];

// View types
export type UserScoreSummary = Database["public"]["Views"]["user_score_summary"]["Row"];
export type DrawLeaderboard = Database["public"]["Views"]["draw_leaderboard"]["Row"];
export type ScoreProof = Database["public"]["Tables"]["score_proofs"]["Row"];
