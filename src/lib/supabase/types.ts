/**
 * Supabase database types for the Nixtla web platform.
 *
 * Synced with the production schema (helnftllsvskaqzkxyyy).
 * Keep in sync with any database migrations.
 *
 * Usage:
 *   import type { Database, Tables, Enums } from "@/lib/supabase/types";
 *   import { createClient } from "@supabase/supabase-js";
 *   const client = createClient<Database>(url, key);
 */

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: number;
          email: string;
          name: string | null;
          /** Default: 'active' */
          status: string;
          details: UserDetails | null;
          hubspot_id: string | null;
          utms: Record<string, unknown> | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          email: string;
          name?: string | null;
          status?: string;
          details?: UserDetails | null;
          hubspot_id?: string | null;
          utms?: Record<string, unknown> | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: number;
          email?: string;
          name?: string | null;
          status?: string;
          details?: UserDetails | null;
          hubspot_id?: string | null;
          utms?: Record<string, unknown> | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      teams: {
        Row: {
          id: number;
          name: string;
          /** Default: 'active' */
          status: string;
          /** Credits balance. Default: 0 */
          credits: number;
          /** Default: 10000 */
          rate_limit_month: number;
          /** Default: 200 */
          rate_limit_minute: number;
          stripe_customer_id: string | null;
          pricing_version: string | null;
          stripe_next_invoice_in_cents: number | null;
          stripe_subscription_info: Record<string, unknown> | null;
          stripe_current_balance_in_cents: number | null;
          stripe_period_start: string | null;
          logo_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          name: string;
          status?: string;
          credits?: number;
          rate_limit_month?: number;
          rate_limit_minute?: number;
          stripe_customer_id?: string | null;
          pricing_version?: string | null;
          stripe_next_invoice_in_cents?: number | null;
          stripe_subscription_info?: Record<string, unknown> | null;
          stripe_current_balance_in_cents?: number | null;
          stripe_period_start?: string | null;
          logo_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: number;
          name?: string;
          status?: string;
          credits?: number;
          rate_limit_month?: number;
          rate_limit_minute?: number;
          stripe_customer_id?: string | null;
          pricing_version?: string | null;
          stripe_next_invoice_in_cents?: number | null;
          stripe_subscription_info?: Record<string, unknown> | null;
          stripe_current_balance_in_cents?: number | null;
          stripe_period_start?: string | null;
          logo_url?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      users_teams: {
        Row: {
          id: number;
          user: number;
          team: number;
          permissions: string;
          /** Default: 'active' */
          status: string;
          /** Billing role. Default: true */
          role_billing: boolean;
          /** User management role. Default: true */
          role_user: boolean;
          /** Admin role. Default: false */
          role_admin: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          user: number;
          team: number;
          permissions?: string;
          status?: string;
          role_billing?: boolean;
          role_user?: boolean;
          role_admin?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: number;
          user?: number;
          team?: number;
          permissions?: string;
          status?: string;
          role_billing?: boolean;
          role_user?: boolean;
          role_admin?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "users_teams_user_fkey";
            columns: ["user"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "users_teams_team_fkey";
            columns: ["team"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      keys: {
        Row: {
          id: number;
          value: string;
          name: string | null;
          team: number;
          owner: number | null;
          /** Default: 'active' */
          status: string;
          /** Allowed CORS origins. Default: ['*'] */
          allowed_origins: string[] | null;
          /** Default: 100000 */
          rate_limit_month: number;
          /** Default: 2000 */
          rate_limit_minute: number;
          created_at: string | null;
        };
        Insert: {
          id?: number;
          value: string;
          name?: string | null;
          team: number;
          owner?: number | null;
          status?: string;
          allowed_origins?: string[] | null;
          rate_limit_month?: number;
          rate_limit_minute?: number;
          created_at?: string | null;
        };
        Update: {
          id?: number;
          value?: string;
          name?: string | null;
          team?: number;
          owner?: number | null;
          status?: string;
          allowed_origins?: string[] | null;
          rate_limit_month?: number;
          rate_limit_minute?: number;
        };
        Relationships: [
          {
            foreignKeyName: "keys_team_fkey";
            columns: ["team"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "keys_owner_fkey";
            columns: ["owner"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      requests: {
        Row: {
          id: number;
          /** Unique string ID (alternative to numeric id) */
          id2: string | null;
          key: number | null;
          team: number | null;
          method: string;
          path: string;
          body: Record<string, unknown> | null;
          response_body: Record<string, unknown> | null;
          response_status: number | null;
          raw: Record<string, unknown> | null;
          modal_response: string | null;
          input_tokens: number | null;
          output_tokens: number | null;
          finetune_tokens: number | null;
          price_of_request_in_cents: number | null;
          created_at: string | null;
        };
        Insert: {
          id?: number;
          id2?: string | null;
          key?: number | null;
          team?: number | null;
          method: string;
          path: string;
          body?: Record<string, unknown> | null;
          response_body?: Record<string, unknown> | null;
          response_status?: number | null;
          raw?: Record<string, unknown> | null;
          modal_response?: string | null;
          input_tokens?: number | null;
          output_tokens?: number | null;
          finetune_tokens?: number | null;
          price_of_request_in_cents?: number | null;
          created_at?: string | null;
        };
        Update: {
          id?: number;
          id2?: string | null;
          key?: number | null;
          team?: number | null;
          method?: string;
          path?: string;
          body?: Record<string, unknown> | null;
          response_body?: Record<string, unknown> | null;
          response_status?: number | null;
          raw?: Record<string, unknown> | null;
          modal_response?: string | null;
          input_tokens?: number | null;
          output_tokens?: number | null;
          finetune_tokens?: number | null;
          price_of_request_in_cents?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "requests_key_fkey";
            columns: ["key"];
            isOneToOne: false;
            referencedRelation: "keys";
            referencedColumns: ["id"];
          },
        ];
      };
      logs: {
        Row: {
          id: number;
          event: string;
          /** Structured event properties (JSONB). Default: '{}' */
          properties: Record<string, unknown> | null;
          user_id: string | null;
          page_url: string | null;
          referrer: string | null;
          anonymous_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          event: string;
          properties?: Record<string, unknown> | null;
          user_id?: string | null;
          page_url?: string | null;
          referrer?: string | null;
          anonymous_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: number;
          event?: string;
          properties?: Record<string, unknown> | null;
          user_id?: string | null;
          page_url?: string | null;
          referrer?: string | null;
          anonymous_id?: string | null;
        };
        Relationships: [];
      };
      rate_limit_overrides: {
        Row: {
          /** UUID primary key */
          id: string;
          team_id: number;
          temporary_limit: number;
          revert_limit: number;
          expires_at: string;
          /** Default: false */
          applied: boolean | null;
          created_by: string | null;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          team_id: number;
          temporary_limit: number;
          revert_limit: number;
          expires_at: string;
          applied?: boolean | null;
          created_by?: string | null;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          team_id?: number;
          temporary_limit?: number;
          revert_limit?: number;
          expires_at?: string;
          applied?: boolean | null;
          created_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "rate_limit_overrides_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      stripe_webhooks: {
        Row: {
          id: number;
          data: Record<string, unknown> | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          data?: Record<string, unknown> | null;
          created_at?: string;
        };
        Update: {
          id?: number;
          data?: Record<string, unknown> | null;
        };
        Relationships: [];
      };
      payment_methods: {
        Row: {
          id: number;
          stripe_id: string;
          stripe_data: Record<string, unknown>;
          stripe_customer: string | null;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          stripe_id: string;
          stripe_data: Record<string, unknown>;
          stripe_customer?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: number;
          stripe_id?: string;
          stripe_data?: Record<string, unknown>;
          stripe_customer?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

// ────────────────────────────────────────────
// JSON column types
// ────────────────────────────────────────────

export interface UserDetails {
  company?: string;
  job_position?: string;
  intended_use?: string;
  stripe_customer_id?: string;
}

// ────────────────────────────────────────────
// Convenience aliases
// ────────────────────────────────────────────

/** Extract the Row type for a given table name. */
export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

/** Extract the Insert type for a given table name. */
export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];

/** Extract the Update type for a given table name. */
export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];

/** Extract an enum type by name. */
export type Enums<T extends keyof Database["public"]["Enums"]> =
  Database["public"]["Enums"][T];
