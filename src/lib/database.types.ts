export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      ad_delivery_events: {
        Row: {
          event_id: string
          occurred_at: string
          received_at: string
          serve_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          event_id: string
          occurred_at: string
          received_at?: string
          serve_id: string
          type: string
        }
        Update: {
          event_id?: string
          occurred_at?: string
          received_at?: string
          serve_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_delivery_events_serve_id_fkey"
            columns: ["serve_id"]
            referencedRelation: "ad_serves"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_event_intake: {
        Row: {
          accepted: number
          day: string
          received: number
          unknown_serve: number
        }
        ComputedFields: never
        Insert: {
          accepted: number
          day: string
          received: number
          unknown_serve: number
        }
        Update: {
          accepted?: number
          day?: string
          received?: number
          unknown_serve?: number
        }
        Relationships: []
      }
      ad_placements: {
        Row: {
          enabled: boolean
          placement: Database["public"]["Enums"]["banner_placement"]
          rollout_percent: number
          source_mode: string
          test_machine_ids: string[]
          type: Database["public"]["Enums"]["banner_type"]
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          enabled: boolean
          placement: Database["public"]["Enums"]["banner_placement"]
          rollout_percent: number
          source_mode: string
          test_machine_ids: string[]
          type: Database["public"]["Enums"]["banner_type"]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          enabled?: boolean
          placement?: Database["public"]["Enums"]["banner_placement"]
          rollout_percent?: number
          source_mode?: string
          test_machine_ids?: string[]
          type?: Database["public"]["Enums"]["banner_type"]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      ad_serves: {
        Row: {
          app_version: string | null
          campaign_id: string | null
          context_game_id: string | null
          duration_ms: number | null
          id: string
          machine_hash: string | null
          os: string | null
          outcome: string
          placement: Database["public"]["Enums"]["banner_placement"]
          rollout_arm: string | null
          served_at: string
          source: string
          type: Database["public"]["Enums"]["banner_type"] | null
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          campaign_id?: string | null
          context_game_id?: string | null
          duration_ms?: number | null
          id: string
          machine_hash?: string | null
          os?: string | null
          outcome: string
          placement: Database["public"]["Enums"]["banner_placement"]
          rollout_arm?: string | null
          served_at?: string
          source: string
          type?: Database["public"]["Enums"]["banner_type"] | null
        }
        Update: {
          app_version?: string | null
          campaign_id?: string | null
          context_game_id?: string | null
          duration_ms?: number | null
          id?: string
          machine_hash?: string | null
          os?: string | null
          outcome?: string
          placement?: Database["public"]["Enums"]["banner_placement"]
          rollout_arm?: string | null
          served_at?: string
          source?: string
          type?: Database["public"]["Enums"]["banner_type"] | null
        }
        Relationships: [
          {
            foreignKeyName: "ad_serves_campaign_id_fkey"
            columns: ["campaign_id"]
            referencedRelation: "banner_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      api_token_usage: {
        Row: {
          created_at: string
          error_message: string | null
          game_id: string | null
          game_slug: string | null
          id: string
          status_code: number
          success: boolean
          token_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          game_id?: string | null
          game_slug?: string | null
          id?: string
          status_code: number
          success: boolean
          token_id: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          game_id?: string | null
          game_slug?: string | null
          id?: string
          status_code?: number
          success?: boolean
          token_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_token_usage_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_token_usage_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
          {
            foreignKeyName: "api_token_usage_token_id_fkey"
            columns: ["token_id"]
            referencedRelation: "api_tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      api_tokens: {
        Row: {
          created_at: string
          id: string
          last_used_at: string | null
          name: string
          prefix: string
          revoked_at: string | null
          revoked_by: string | null
          token_hash: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_used_at?: string | null
          name: string
          prefix: string
          revoked_at?: string | null
          revoked_by?: string | null
          token_hash: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_used_at?: string | null
          name?: string
          prefix?: string
          revoked_at?: string | null
          revoked_by?: string | null
          token_hash?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_tokens_revoked_by_fkey"
            columns: ["revoked_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_tokens_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      archive_scan_queue: {
        Row: {
          archive_etag: string | null
          archive_path: string
          completed_at: string | null
          created_at: string
          error_message: string | null
          game_id: string | null
          id: string
          locked_at: string | null
          locked_by: string | null
          pending_bundles: Json | null
          priority: number
          report: Json | null
          retry_after: string | null
          retry_count: number
          slot: string
          started_at: string | null
          status: string
          verdict: string | null
          version_id: string | null
        }
        ComputedFields: never
        Insert: {
          archive_etag?: string | null
          archive_path: string
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          game_id?: string | null
          id?: string
          locked_at?: string | null
          locked_by?: string | null
          pending_bundles?: Json | null
          priority?: number
          report?: Json | null
          retry_after?: string | null
          retry_count?: number
          slot?: string
          started_at?: string | null
          status?: string
          verdict?: string | null
          version_id?: string | null
        }
        Update: {
          archive_etag?: string | null
          archive_path?: string
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          game_id?: string | null
          id?: string
          locked_at?: string | null
          locked_by?: string | null
          pending_bundles?: Json | null
          priority?: number
          report?: Json | null
          retry_after?: string | null
          retry_count?: number
          slot?: string
          started_at?: string | null
          status?: string
          verdict?: string | null
          version_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "archive_scan_queue_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "archive_scan_queue_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
          {
            foreignKeyName: "archive_scan_queue_version_id_fkey"
            columns: ["version_id"]
            referencedRelation: "game_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_email: string | null
          actor_user_id: string | null
          at: string
          entity_id: string
          entity_type: string
          id: number
          payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_user_id?: string | null
          at?: string
          entity_id: string
          entity_type: string
          id?: never
          payload: NonNullable<Json>
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_user_id?: string | null
          at?: string
          entity_id?: string
          entity_type?: string
          id?: never
          payload?: NonNullable<Json>
        }
        Relationships: []
      }
      authors: {
        Row: {
          created_at: string | null
          games_count: number | null
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          games_count?: number | null
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string | null
          games_count?: number | null
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      banner_campaigns: {
        Row: {
          archived_at: string | null
          created_at: string | null
          created_by: string | null
          end_date: string | null
          frequency_cap: number | null
          id: string
          image_path: string | null
          is_active: boolean | null
          link: string | null
          name: string
          placements: Database["public"]["Enums"]["banner_placement"][]
          price: number | null
          pricing_model: Database["public"]["Enums"]["ad_pricing_model"] | null
          priority: number
          start_date: string | null
          target_all_games: boolean | null
          target_game_slugs: string[] | null
          type: Database["public"]["Enums"]["banner_type"]
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string | null
          created_by?: string | null
          end_date?: string | null
          frequency_cap?: number | null
          id?: string
          image_path?: string | null
          is_active?: boolean | null
          link?: string | null
          name: string
          placements?: Database["public"]["Enums"]["banner_placement"][]
          price?: number | null
          pricing_model?: Database["public"]["Enums"]["ad_pricing_model"] | null
          priority?: number
          start_date?: string | null
          target_all_games?: boolean | null
          target_game_slugs?: string[] | null
          type: Database["public"]["Enums"]["banner_type"]
          updated_at?: string | null
        }
        Update: {
          archived_at?: string | null
          created_at?: string | null
          created_by?: string | null
          end_date?: string | null
          frequency_cap?: number | null
          id?: string
          image_path?: string | null
          is_active?: boolean | null
          link?: string | null
          name?: string
          placements?: Database["public"]["Enums"]["banner_placement"][]
          price?: number | null
          pricing_model?: Database["public"]["Enums"]["ad_pricing_model"] | null
          priority?: number
          start_date?: string | null
          target_all_games?: boolean | null
          target_game_slugs?: string[] | null
          type?: Database["public"]["Enums"]["banner_type"]
          updated_at?: string | null
        }
        Relationships: []
      }
      banner_impressions: {
        Row: {
          campaign_id: string
          created_at: string | null
          game_slug: string | null
          id: number
          impression_type: string
          machine_id: string | null
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string | null
          game_slug?: string | null
          id?: never
          impression_type: string
          machine_id?: string | null
        }
        Update: {
          campaign_id?: string
          created_at?: string | null
          game_slug?: string | null
          id?: never
          impression_type?: string
          machine_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "banner_impressions_campaign_id_fkey"
            columns: ["campaign_id"]
            referencedRelation: "banner_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      cron_edge_calls: {
        Row: {
          action: string | null
          created_at: string
          function_name: string
          request_id: number
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          created_at?: string
          function_name: string
          request_id: number
        }
        Update: {
          action?: string | null
          created_at?: string
          function_name?: string
          request_id?: number
        }
        Relationships: []
      }
      cron_failing_sources: {
        Row: {
          since: string
          source: string
        }
        ComputedFields: never
        Insert: {
          since?: string
          source: string
        }
        Update: {
          since?: string
          source?: string
        }
        Relationships: []
      }
      cron_failure_watch: {
        Row: {
          id: boolean
          runs_read_until: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          runs_read_until: string
        }
        Update: {
          id?: boolean
          runs_read_until?: string
        }
        Relationships: []
      }
      deleted_games: {
        Row: {
          deleted_at: string
          game_id: string
          id: string
          slug: string | null
          team: string | null
        }
        ComputedFields: never
        Insert: {
          deleted_at?: string
          game_id: string
          id?: string
          slug?: string | null
          team?: string | null
        }
        Update: {
          deleted_at?: string
          game_id?: string
          id?: string
          slug?: string | null
          team?: string | null
        }
        Relationships: []
      }
      failed_searches: {
        Row: {
          id: string
          query: string
          query_normalized: string
          searched_at: string | null
          source: string
          user_identifier: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          query: string
          query_normalized: string
          searched_at?: string | null
          source: string
          user_identifier?: string | null
        }
        Update: {
          id?: string
          query?: string
          query_normalized?: string
          searched_at?: string | null
          source?: string
          user_identifier?: string | null
        }
        Relationships: []
      }
      feedback_replies: {
        Row: {
          ai_verdict: Database["public"]["Enums"]["review_ai_verdict"] | null
          author_avatar_seed: string | null
          author_name: string | null
          author_role: Database["public"]["Enums"]["review_author_role"]
          created_at: string
          created_by: string | null
          edit_count: number
          edit_rejected_at: string | null
          edited_at: string | null
          feedback_id: string
          id: string
          last_edit_at: string | null
          machine_id: string | null
          message: string
          moderated_at: string | null
          moderated_by: string | null
          moderated_by_name: string | null
          moderated_via:
            | Database["public"]["Enums"]["review_moderation_source"]
            | null
          moderation: Database["public"]["Enums"]["review_moderation"] | null
          moderation_attempts: number
          moderation_reason:
            | Database["public"]["Enums"]["review_moderation_reason"]
            | null
          moderation_requested_at: string | null
          moderation_rev: number
          moderation_scores: Json | null
          parent_reply_id: string | null
          pending_text: string | null
          published_at: string | null
          rejected_text: string | null
          tg_moderation_message_id: number | null
        }
        ComputedFields: never
        Insert: {
          ai_verdict?: Database["public"]["Enums"]["review_ai_verdict"] | null
          author_avatar_seed?: string | null
          author_name?: string | null
          author_role?: Database["public"]["Enums"]["review_author_role"]
          created_at?: string
          created_by?: string | null
          edit_count?: number
          edit_rejected_at?: string | null
          edited_at?: string | null
          feedback_id: string
          id?: string
          last_edit_at?: string | null
          machine_id?: string | null
          message: string
          moderated_at?: string | null
          moderated_by?: string | null
          moderated_by_name?: string | null
          moderated_via?:
            | Database["public"]["Enums"]["review_moderation_source"]
            | null
          moderation?: Database["public"]["Enums"]["review_moderation"] | null
          moderation_attempts?: number
          moderation_reason?:
            | Database["public"]["Enums"]["review_moderation_reason"]
            | null
          moderation_requested_at?: string | null
          moderation_rev?: number
          moderation_scores?: Json | null
          parent_reply_id?: string | null
          pending_text?: string | null
          published_at?: string | null
          rejected_text?: string | null
          tg_moderation_message_id?: number | null
        }
        Update: {
          ai_verdict?: Database["public"]["Enums"]["review_ai_verdict"] | null
          author_avatar_seed?: string | null
          author_name?: string | null
          author_role?: Database["public"]["Enums"]["review_author_role"]
          created_at?: string
          created_by?: string | null
          edit_count?: number
          edit_rejected_at?: string | null
          edited_at?: string | null
          feedback_id?: string
          id?: string
          last_edit_at?: string | null
          machine_id?: string | null
          message?: string
          moderated_at?: string | null
          moderated_by?: string | null
          moderated_by_name?: string | null
          moderated_via?:
            | Database["public"]["Enums"]["review_moderation_source"]
            | null
          moderation?: Database["public"]["Enums"]["review_moderation"] | null
          moderation_attempts?: number
          moderation_reason?:
            | Database["public"]["Enums"]["review_moderation_reason"]
            | null
          moderation_requested_at?: string | null
          moderation_rev?: number
          moderation_scores?: Json | null
          parent_reply_id?: string | null
          pending_text?: string | null
          published_at?: string | null
          rejected_text?: string | null
          tg_moderation_message_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "feedback_replies_created_by_fkey"
            columns: ["created_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_replies_feedback_id_fkey"
            columns: ["feedback_id"]
            referencedRelation: "feedbacks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_replies_moderated_by_fkey"
            columns: ["moderated_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_replies_parent_reply_id_fkey"
            columns: ["parent_reply_id"]
            referencedRelation: "feedback_replies"
            referencedColumns: ["id"]
          },
        ]
      }
      feedbacks: {
        Row: {
          admin_note: string | null
          ai_verdict: Database["public"]["Enums"]["review_ai_verdict"] | null
          app_version: string | null
          arch: string | null
          author_avatar_seed: string | null
          author_name: string | null
          created_at: string
          edit_count: number
          edit_rejected_at: string | null
          edited_at: string | null
          game_id: string
          id: string
          is_public: boolean
          last_edit_at: string | null
          machine_id: string
          message: string
          moderated_at: string | null
          moderated_by: string | null
          moderated_by_name: string | null
          moderated_via:
            | Database["public"]["Enums"]["review_moderation_source"]
            | null
          moderation: Database["public"]["Enums"]["review_moderation"] | null
          moderation_attempts: number
          moderation_reason:
            | Database["public"]["Enums"]["review_moderation_reason"]
            | null
          moderation_requested_at: string | null
          moderation_rev: number
          moderation_scores: Json | null
          os_version: string | null
          pending_text: string | null
          platform: string | null
          published_at: string | null
          rejected_text: string | null
          screenshot_paths: string[] | null
          status: Database["public"]["Enums"]["feedback_status"]
          tg_group_message_id: number | null
          tg_moderation_message_id: number | null
          type: Database["public"]["Enums"]["feedback_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          ai_verdict?: Database["public"]["Enums"]["review_ai_verdict"] | null
          app_version?: string | null
          arch?: string | null
          author_avatar_seed?: string | null
          author_name?: string | null
          created_at?: string
          edit_count?: number
          edit_rejected_at?: string | null
          edited_at?: string | null
          game_id: string
          id?: string
          is_public?: boolean
          last_edit_at?: string | null
          machine_id: string
          message: string
          moderated_at?: string | null
          moderated_by?: string | null
          moderated_by_name?: string | null
          moderated_via?:
            | Database["public"]["Enums"]["review_moderation_source"]
            | null
          moderation?: Database["public"]["Enums"]["review_moderation"] | null
          moderation_attempts?: number
          moderation_reason?:
            | Database["public"]["Enums"]["review_moderation_reason"]
            | null
          moderation_requested_at?: string | null
          moderation_rev?: number
          moderation_scores?: Json | null
          os_version?: string | null
          pending_text?: string | null
          platform?: string | null
          published_at?: string | null
          rejected_text?: string | null
          screenshot_paths?: string[] | null
          status?: Database["public"]["Enums"]["feedback_status"]
          tg_group_message_id?: number | null
          tg_moderation_message_id?: number | null
          type: Database["public"]["Enums"]["feedback_type"]
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          ai_verdict?: Database["public"]["Enums"]["review_ai_verdict"] | null
          app_version?: string | null
          arch?: string | null
          author_avatar_seed?: string | null
          author_name?: string | null
          created_at?: string
          edit_count?: number
          edit_rejected_at?: string | null
          edited_at?: string | null
          game_id?: string
          id?: string
          is_public?: boolean
          last_edit_at?: string | null
          machine_id?: string
          message?: string
          moderated_at?: string | null
          moderated_by?: string | null
          moderated_by_name?: string | null
          moderated_via?:
            | Database["public"]["Enums"]["review_moderation_source"]
            | null
          moderation?: Database["public"]["Enums"]["review_moderation"] | null
          moderation_attempts?: number
          moderation_reason?:
            | Database["public"]["Enums"]["review_moderation_reason"]
            | null
          moderation_requested_at?: string | null
          moderation_rev?: number
          moderation_scores?: Json | null
          os_version?: string | null
          pending_text?: string | null
          platform?: string | null
          published_at?: string | null
          rejected_text?: string | null
          screenshot_paths?: string[] | null
          status?: Database["public"]["Enums"]["feedback_status"]
          tg_group_message_id?: number | null
          tg_moderation_message_id?: number | null
          type?: Database["public"]["Enums"]["feedback_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "feedbacks_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedbacks_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
          {
            foreignKeyName: "feedbacks_moderated_by_fkey"
            columns: ["moderated_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      game_authors: {
        Row: {
          author_id: string
          created_at: string | null
          game_id: string
          id: string
          is_primary: boolean | null
        }
        ComputedFields: never
        Insert: {
          author_id: string
          created_at?: string | null
          game_id: string
          id?: string
          is_primary?: boolean | null
        }
        Update: {
          author_id?: string
          created_at?: string | null
          game_id?: string
          id?: string
          is_primary?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "game_authors_author_id_fkey"
            columns: ["author_id"]
            referencedRelation: "authors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_authors_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_authors_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
        ]
      }
      game_counters_touched: {
        Row: {
          broadcast_pending: boolean
          game_id: string
          touched_at: string
        }
        ComputedFields: never
        Insert: {
          broadcast_pending?: boolean
          game_id: string
          touched_at?: string
        }
        Update: {
          broadcast_pending?: boolean
          game_id?: string
          touched_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_counters_touched_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_counters_touched_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
        ]
      }
      game_downloads: {
        Row: {
          downloaded_at: string | null
          game_id: string
          id: string
          is_first_session: boolean | null
          machine_id: string | null
          user_identifier: string
        }
        ComputedFields: never
        Insert: {
          downloaded_at?: string | null
          game_id: string
          id?: string
          is_first_session?: boolean | null
          machine_id?: string | null
          user_identifier: string
        }
        Update: {
          downloaded_at?: string | null
          game_id?: string
          id?: string
          is_first_session?: boolean | null
          machine_id?: string | null
          user_identifier?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_downloads_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_downloads_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
        ]
      }
      game_fundraising: {
        Row: {
          created_at: string
          donatello_goal_id: string | null
          donatello_slug: string | null
          game_id: string
          last_sync_error: string | null
          last_sync_status: string | null
          last_synced_at: string | null
          monobank_jar_long_id: string | null
          monobank_jar_short_id: string | null
          retry_after: string | null
          source: string
          synced_currency: string
          synced_current: number | null
          synced_goal: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          donatello_goal_id?: string | null
          donatello_slug?: string | null
          game_id: string
          last_sync_error?: string | null
          last_sync_status?: string | null
          last_synced_at?: string | null
          monobank_jar_long_id?: string | null
          monobank_jar_short_id?: string | null
          retry_after?: string | null
          source: string
          synced_currency?: string
          synced_current?: number | null
          synced_goal?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          donatello_goal_id?: string | null
          donatello_slug?: string | null
          game_id?: string
          last_sync_error?: string | null
          last_sync_status?: string | null
          last_synced_at?: string | null
          monobank_jar_long_id?: string | null
          monobank_jar_short_id?: string | null
          retry_after?: string | null
          source?: string
          synced_currency?: string
          synced_current?: number | null
          synced_goal?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_fundraising_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_fundraising_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
        ]
      }
      game_hide_reasons: {
        Row: {
          game_id: string
          hidden_at: string | null
          hidden_by: string | null
          reason: string
          reason_code: string | null
          reason_comment: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          game_id: string
          hidden_at?: string | null
          hidden_by?: string | null
          reason: string
          reason_code?: string | null
          reason_comment?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          game_id?: string
          hidden_at?: string | null
          hidden_by?: string | null
          reason?: string
          reason_code?: string | null
          reason_comment?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "game_hide_reasons_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_hide_reasons_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
          {
            foreignKeyName: "game_hide_reasons_hidden_by_fkey"
            columns: ["hidden_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_hide_reasons_updated_by_fkey"
            columns: ["updated_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      game_likes: {
        Row: {
          created_at: string
          game_id: string
          ip: string | null
          machine_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_id: string
          ip?: string | null
          machine_id: string
        }
        Update: {
          created_at?: string
          game_id?: string
          ip?: string | null
          machine_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_likes_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_likes_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
        ]
      }
      game_owners: {
        Row: {
          game_id: string
          granted_at: string
          granted_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          game_id: string
          granted_at?: string
          granted_by?: string | null
          user_id: string
        }
        Update: {
          game_id?: string
          granted_at?: string
          granted_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_owners_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_owners_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
          {
            foreignKeyName: "game_owners_granted_by_fkey"
            columns: ["granted_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_owners_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      game_subscriptions: {
        Row: {
          game_id: string
          id: string
          subscribed_at: string | null
          user_identifier: string
        }
        ComputedFields: never
        Insert: {
          game_id: string
          id?: string
          subscribed_at?: string | null
          user_identifier: string
        }
        Update: {
          game_id?: string
          id?: string
          subscribed_at?: string | null
          user_identifier?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_subscriptions_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_subscriptions_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
        ]
      }
      game_update_state: {
        Row: {
          auto_tech_prev_status:
            | Database["public"]["Enums"]["game_status"]
            | null
          created_at: string
          game_id: string
          last_build_at: string | null
          last_build_id: number | null
          last_notified_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_tech_prev_status?:
            | Database["public"]["Enums"]["game_status"]
            | null
          created_at?: string
          game_id: string
          last_build_at?: string | null
          last_build_id?: number | null
          last_notified_at?: string | null
          updated_at?: string
        }
        Update: {
          auto_tech_prev_status?:
            | Database["public"]["Enums"]["game_status"]
            | null
          created_at?: string
          game_id?: string
          last_build_at?: string | null
          last_build_id?: number | null
          last_notified_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_update_state_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_update_state_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
        ]
      }
      game_update_watch: {
        Row: {
          auto_tech_improvement: boolean | null
          created_at: string
          game_id: string
          notify_email: boolean | null
          notify_telegram: boolean | null
          updated_at: string
          user_id: string
          watch: boolean | null
        }
        ComputedFields: never
        Insert: {
          auto_tech_improvement?: boolean | null
          created_at?: string
          game_id: string
          notify_email?: boolean | null
          notify_telegram?: boolean | null
          updated_at?: string
          user_id: string
          watch?: boolean | null
        }
        Update: {
          auto_tech_improvement?: boolean | null
          created_at?: string
          game_id?: string
          notify_email?: boolean | null
          notify_telegram?: boolean | null
          updated_at?: string
          user_id?: string
          watch?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "game_update_watch_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_update_watch_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
          {
            foreignKeyName: "game_update_watch_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      game_version_authors: {
        Row: {
          author_id: string
          created_at: string | null
          id: string
          is_primary: boolean | null
          version_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          created_at?: string | null
          id?: string
          is_primary?: boolean | null
          version_id: string
        }
        Update: {
          author_id?: string
          created_at?: string | null
          id?: string
          is_primary?: boolean | null
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_version_authors_author_id_fkey"
            columns: ["author_id"]
            referencedRelation: "authors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_version_authors_version_id_fkey"
            columns: ["version_id"]
            referencedRelation: "game_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      game_version_fundraising: {
        Row: {
          created_at: string
          donatello_goal_id: string | null
          donatello_slug: string | null
          game_version_id: string
          monobank_jar_long_id: string | null
          monobank_jar_short_id: string | null
          source: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          donatello_goal_id?: string | null
          donatello_slug?: string | null
          game_version_id: string
          monobank_jar_long_id?: string | null
          monobank_jar_short_id?: string | null
          source: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          donatello_goal_id?: string | null
          donatello_slug?: string | null
          game_version_id?: string
          monobank_jar_long_id?: string | null
          monobank_jar_short_id?: string | null
          source?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_version_fundraising_game_version_id_fkey"
            columns: ["game_version_id"]
            referencedRelation: "game_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      game_versions: {
        Row: {
          achievements_archive_file_list: Json | null
          achievements_archive_hash: string | null
          achievements_archive_path: string | null
          achievements_archive_size: string | null
          achievements_third_party: string | null
          additional_path: string | null
          ai: string | null
          approved_at: string | null
          approved_by: string | null
          archive_file_list: Json | null
          archive_hash: string | null
          archive_path: string | null
          archive_size: string | null
          artwork_localized: boolean
          banner_path: string | null
          battlenet_archive_file_list: Json | null
          battlenet_archive_hash: string | null
          battlenet_archive_path: string | null
          battlenet_archive_size: string | null
          battlenet_store_url: string | null
          capsule_path: string | null
          created_at: string
          created_by: string
          description: string | null
          discord: string | null
          ea_archive_file_list: Json | null
          ea_archive_hash: string | null
          ea_archive_path: string | null
          ea_archive_size: string | null
          ea_store_url: string | null
          editing_progress: number
          epic_archive_file_list: Json | null
          epic_archive_hash: string | null
          epic_archive_path: string | null
          epic_archive_size: string | null
          epic_store_url: string | null
          fonts_progress: number | null
          fundraising_current: number | null
          fundraising_goal: number | null
          game_description: string | null
          game_id: string
          gog_archive_file_list: Json | null
          gog_archive_hash: string | null
          gog_archive_path: string | null
          gog_archive_size: string | null
          gog_store_url: string | null
          hide: boolean
          id: string
          install_paths:
            | Database["public"]["CompositeTypes"]["install_path_entry"][]
            | null
          installation_file_linux_path: string | null
          installation_file_windows_path: string | null
          is_active: boolean
          is_adult: boolean
          license_only: boolean
          logo_path: string | null
          name: string
          platforms: string[]
          scan_report: Json | null
          scan_status: string | null
          scanned_at: string | null
          screenshots: string[] | null
          search_keywords: string | null
          source_language: string | null
          status: Database["public"]["Enums"]["game_status"]
          steam_app_id: number | null
          steam_launch_options_linux: string | null
          steam_launch_options_macos: string | null
          steam_launch_options_windows: string | null
          steam_linux_archive_file_list: Json | null
          steam_linux_archive_hash: string | null
          steam_linux_archive_path: string | null
          steam_linux_archive_size: string | null
          steam_mac_archive_file_list: Json | null
          steam_mac_archive_hash: string | null
          steam_mac_archive_path: string | null
          steam_mac_archive_size: string | null
          support_url: string | null
          team: string
          telegram: string | null
          textures_progress: number | null
          threads: string | null
          thumbnail_path: string | null
          translation_progress: number
          twitch: string | null
          twitter: string | null
          updated_at: string
          uplay_archive_file_list: Json | null
          uplay_archive_hash: string | null
          uplay_archive_path: string | null
          uplay_archive_size: string | null
          uplay_store_url: string | null
          version: string | null
          video_url: string | null
          voice_archive_file_list: Json | null
          voice_archive_hash: string | null
          voice_archive_path: string | null
          voice_archive_size: string | null
          voice_progress: number | null
          website: string | null
          xbox_archive_file_list: Json | null
          xbox_archive_hash: string | null
          xbox_archive_path: string | null
          xbox_archive_size: string | null
          xbox_store_url: string | null
          youtube: string | null
        }
        ComputedFields: never
        Insert: {
          achievements_archive_file_list?: Json | null
          achievements_archive_hash?: string | null
          achievements_archive_path?: string | null
          achievements_archive_size?: string | null
          achievements_third_party?: string | null
          additional_path?: string | null
          ai?: string | null
          approved_at?: string | null
          approved_by?: string | null
          archive_file_list?: Json | null
          archive_hash?: string | null
          archive_path?: string | null
          archive_size?: string | null
          artwork_localized?: boolean
          banner_path?: string | null
          battlenet_archive_file_list?: Json | null
          battlenet_archive_hash?: string | null
          battlenet_archive_path?: string | null
          battlenet_archive_size?: string | null
          battlenet_store_url?: string | null
          capsule_path?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          discord?: string | null
          ea_archive_file_list?: Json | null
          ea_archive_hash?: string | null
          ea_archive_path?: string | null
          ea_archive_size?: string | null
          ea_store_url?: string | null
          editing_progress?: number
          epic_archive_file_list?: Json | null
          epic_archive_hash?: string | null
          epic_archive_path?: string | null
          epic_archive_size?: string | null
          epic_store_url?: string | null
          fonts_progress?: number | null
          fundraising_current?: number | null
          fundraising_goal?: number | null
          game_description?: string | null
          game_id: string
          gog_archive_file_list?: Json | null
          gog_archive_hash?: string | null
          gog_archive_path?: string | null
          gog_archive_size?: string | null
          gog_store_url?: string | null
          hide?: boolean
          id?: string
          install_paths?:
            | Database["public"]["CompositeTypes"]["install_path_entry"][]
            | null
          installation_file_linux_path?: string | null
          installation_file_windows_path?: string | null
          is_active?: boolean
          is_adult?: boolean
          license_only?: boolean
          logo_path?: string | null
          name: string
          platforms?: string[]
          scan_report?: Json | null
          scan_status?: string | null
          scanned_at?: string | null
          screenshots?: string[] | null
          search_keywords?: string | null
          source_language?: string | null
          status?: Database["public"]["Enums"]["game_status"]
          steam_app_id?: number | null
          steam_launch_options_linux?: string | null
          steam_launch_options_macos?: string | null
          steam_launch_options_windows?: string | null
          steam_linux_archive_file_list?: Json | null
          steam_linux_archive_hash?: string | null
          steam_linux_archive_path?: string | null
          steam_linux_archive_size?: string | null
          steam_mac_archive_file_list?: Json | null
          steam_mac_archive_hash?: string | null
          steam_mac_archive_path?: string | null
          steam_mac_archive_size?: string | null
          support_url?: string | null
          team: string
          telegram?: string | null
          textures_progress?: number | null
          threads?: string | null
          thumbnail_path?: string | null
          translation_progress?: number
          twitch?: string | null
          twitter?: string | null
          updated_at?: string
          uplay_archive_file_list?: Json | null
          uplay_archive_hash?: string | null
          uplay_archive_path?: string | null
          uplay_archive_size?: string | null
          uplay_store_url?: string | null
          version?: string | null
          video_url?: string | null
          voice_archive_file_list?: Json | null
          voice_archive_hash?: string | null
          voice_archive_path?: string | null
          voice_archive_size?: string | null
          voice_progress?: number | null
          website?: string | null
          xbox_archive_file_list?: Json | null
          xbox_archive_hash?: string | null
          xbox_archive_path?: string | null
          xbox_archive_size?: string | null
          xbox_store_url?: string | null
          youtube?: string | null
        }
        Update: {
          achievements_archive_file_list?: Json | null
          achievements_archive_hash?: string | null
          achievements_archive_path?: string | null
          achievements_archive_size?: string | null
          achievements_third_party?: string | null
          additional_path?: string | null
          ai?: string | null
          approved_at?: string | null
          approved_by?: string | null
          archive_file_list?: Json | null
          archive_hash?: string | null
          archive_path?: string | null
          archive_size?: string | null
          artwork_localized?: boolean
          banner_path?: string | null
          battlenet_archive_file_list?: Json | null
          battlenet_archive_hash?: string | null
          battlenet_archive_path?: string | null
          battlenet_archive_size?: string | null
          battlenet_store_url?: string | null
          capsule_path?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          discord?: string | null
          ea_archive_file_list?: Json | null
          ea_archive_hash?: string | null
          ea_archive_path?: string | null
          ea_archive_size?: string | null
          ea_store_url?: string | null
          editing_progress?: number
          epic_archive_file_list?: Json | null
          epic_archive_hash?: string | null
          epic_archive_path?: string | null
          epic_archive_size?: string | null
          epic_store_url?: string | null
          fonts_progress?: number | null
          fundraising_current?: number | null
          fundraising_goal?: number | null
          game_description?: string | null
          game_id?: string
          gog_archive_file_list?: Json | null
          gog_archive_hash?: string | null
          gog_archive_path?: string | null
          gog_archive_size?: string | null
          gog_store_url?: string | null
          hide?: boolean
          id?: string
          install_paths?:
            | Database["public"]["CompositeTypes"]["install_path_entry"][]
            | null
          installation_file_linux_path?: string | null
          installation_file_windows_path?: string | null
          is_active?: boolean
          is_adult?: boolean
          license_only?: boolean
          logo_path?: string | null
          name?: string
          platforms?: string[]
          scan_report?: Json | null
          scan_status?: string | null
          scanned_at?: string | null
          screenshots?: string[] | null
          search_keywords?: string | null
          source_language?: string | null
          status?: Database["public"]["Enums"]["game_status"]
          steam_app_id?: number | null
          steam_launch_options_linux?: string | null
          steam_launch_options_macos?: string | null
          steam_launch_options_windows?: string | null
          steam_linux_archive_file_list?: Json | null
          steam_linux_archive_hash?: string | null
          steam_linux_archive_path?: string | null
          steam_linux_archive_size?: string | null
          steam_mac_archive_file_list?: Json | null
          steam_mac_archive_hash?: string | null
          steam_mac_archive_path?: string | null
          steam_mac_archive_size?: string | null
          support_url?: string | null
          team?: string
          telegram?: string | null
          textures_progress?: number | null
          threads?: string | null
          thumbnail_path?: string | null
          translation_progress?: number
          twitch?: string | null
          twitter?: string | null
          updated_at?: string
          uplay_archive_file_list?: Json | null
          uplay_archive_hash?: string | null
          uplay_archive_path?: string | null
          uplay_archive_size?: string | null
          uplay_store_url?: string | null
          version?: string | null
          video_url?: string | null
          voice_archive_file_list?: Json | null
          voice_archive_hash?: string | null
          voice_archive_path?: string | null
          voice_archive_size?: string | null
          voice_progress?: number | null
          website?: string | null
          xbox_archive_file_list?: Json | null
          xbox_archive_hash?: string | null
          xbox_archive_path?: string | null
          xbox_archive_size?: string | null
          xbox_store_url?: string | null
          youtube?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "game_versions_approved_by_fkey"
            columns: ["approved_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_versions_created_by_fkey"
            columns: ["created_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_versions_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_versions_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
        ]
      }
      games: {
        Row: {
          achievements_archive_file_list: Json | null
          achievements_archive_hash: string | null
          achievements_archive_path: string | null
          achievements_archive_size: string | null
          achievements_third_party: string | null
          additional_path: string | null
          ai: string | null
          approved: boolean
          approved_at: string | null
          approved_by: string | null
          archive_file_list: Json | null
          archive_hash: string | null
          archive_path: string | null
          archive_size: string | null
          artwork_localized: boolean
          banner_path: string | null
          battlenet_archive_file_list: Json | null
          battlenet_archive_hash: string | null
          battlenet_archive_path: string | null
          battlenet_archive_size: string | null
          battlenet_store_url: string | null
          capsule_path: string | null
          created_at: string
          created_by: string
          description: string | null
          discord: string | null
          downloads: number | null
          downloads_30d: number
          ea_archive_file_list: Json | null
          ea_archive_hash: string | null
          ea_archive_path: string | null
          ea_archive_size: string | null
          ea_store_url: string | null
          editing_progress: number
          epic_archive_file_list: Json | null
          epic_archive_hash: string | null
          epic_archive_path: string | null
          epic_archive_size: string | null
          epic_store_url: string | null
          error_reviews: number
          fonts_progress: number | null
          fundraising_current: number | null
          fundraising_goal: number | null
          game_description: string | null
          gog_archive_file_list: Json | null
          gog_archive_hash: string | null
          gog_archive_path: string | null
          gog_archive_size: string | null
          gog_store_url: string | null
          hide: boolean
          id: string
          install_paths:
            | Database["public"]["CompositeTypes"]["install_path_entry"][]
            | null
          installation_file_linux_path: string | null
          installation_file_windows_path: string | null
          is_adult: boolean
          kind: Database["public"]["Enums"]["translation_kind"]
          last_download_milestone: number
          last_subscriber_milestone: number
          license_only: boolean
          likes: number
          logo_path: string | null
          name: string
          name_fts: unknown
          name_search: string | null
          platforms: string[]
          project_id: string | null
          reviews: number
          screenshots: string[] | null
          search_keywords: string | null
          slug: string
          source_language: string | null
          status: Database["public"]["Enums"]["game_status"]
          steam_app_id: number | null
          steam_launch_options_linux: string | null
          steam_launch_options_macos: string | null
          steam_launch_options_windows: string | null
          steam_linux_archive_file_list: Json | null
          steam_linux_archive_hash: string | null
          steam_linux_archive_path: string | null
          steam_linux_archive_size: string | null
          steam_mac_archive_file_list: Json | null
          steam_mac_archive_hash: string | null
          steam_mac_archive_path: string | null
          steam_mac_archive_size: string | null
          steam_tag_ids: number[] | null
          subscriptions: number | null
          support_url: string | null
          team: string
          telegram: string | null
          textures_progress: number | null
          threads: string | null
          thumbnail_path: string | null
          translation_progress: number
          translation_updated_at: string
          twitch: string | null
          twitter: string | null
          updated_at: string
          uplay_archive_file_list: Json | null
          uplay_archive_hash: string | null
          uplay_archive_path: string | null
          uplay_archive_size: string | null
          uplay_store_url: string | null
          version: string | null
          video_url: string | null
          voice_archive_file_list: Json | null
          voice_archive_hash: string | null
          voice_archive_path: string | null
          voice_archive_size: string | null
          voice_progress: number | null
          website: string | null
          workshop_id: string | null
          xbox_archive_file_list: Json | null
          xbox_archive_hash: string | null
          xbox_archive_path: string | null
          xbox_archive_size: string | null
          xbox_store_url: string | null
          youtube: string | null
        }
        ComputedFields: never
        Insert: {
          achievements_archive_file_list?: Json | null
          achievements_archive_hash?: string | null
          achievements_archive_path?: string | null
          achievements_archive_size?: string | null
          achievements_third_party?: string | null
          additional_path?: string | null
          ai?: string | null
          approved?: boolean
          approved_at?: string | null
          approved_by?: string | null
          archive_file_list?: Json | null
          archive_hash?: string | null
          archive_path?: string | null
          archive_size?: string | null
          artwork_localized?: boolean
          banner_path?: string | null
          battlenet_archive_file_list?: Json | null
          battlenet_archive_hash?: string | null
          battlenet_archive_path?: string | null
          battlenet_archive_size?: string | null
          battlenet_store_url?: string | null
          capsule_path?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          discord?: string | null
          downloads?: number | null
          downloads_30d?: number
          ea_archive_file_list?: Json | null
          ea_archive_hash?: string | null
          ea_archive_path?: string | null
          ea_archive_size?: string | null
          ea_store_url?: string | null
          editing_progress?: number
          epic_archive_file_list?: Json | null
          epic_archive_hash?: string | null
          epic_archive_path?: string | null
          epic_archive_size?: string | null
          epic_store_url?: string | null
          error_reviews?: number
          fonts_progress?: number | null
          fundraising_current?: number | null
          fundraising_goal?: number | null
          game_description?: string | null
          gog_archive_file_list?: Json | null
          gog_archive_hash?: string | null
          gog_archive_path?: string | null
          gog_archive_size?: string | null
          gog_store_url?: string | null
          hide?: boolean
          id?: string
          install_paths?:
            | Database["public"]["CompositeTypes"]["install_path_entry"][]
            | null
          installation_file_linux_path?: string | null
          installation_file_windows_path?: string | null
          is_adult?: boolean
          kind?: Database["public"]["Enums"]["translation_kind"]
          last_download_milestone?: number
          last_subscriber_milestone?: number
          license_only?: boolean
          likes?: number
          logo_path?: string | null
          name: string
          name_fts?: never
          name_search?: string | null
          platforms?: string[]
          project_id?: string | null
          reviews?: number
          screenshots?: string[] | null
          search_keywords?: string | null
          slug: string
          source_language?: string | null
          status?: Database["public"]["Enums"]["game_status"]
          steam_app_id?: number | null
          steam_launch_options_linux?: string | null
          steam_launch_options_macos?: string | null
          steam_launch_options_windows?: string | null
          steam_linux_archive_file_list?: Json | null
          steam_linux_archive_hash?: string | null
          steam_linux_archive_path?: string | null
          steam_linux_archive_size?: string | null
          steam_mac_archive_file_list?: Json | null
          steam_mac_archive_hash?: string | null
          steam_mac_archive_path?: string | null
          steam_mac_archive_size?: string | null
          steam_tag_ids?: number[] | null
          subscriptions?: number | null
          support_url?: string | null
          team: string
          telegram?: string | null
          textures_progress?: number | null
          threads?: string | null
          thumbnail_path?: string | null
          translation_progress?: number
          translation_updated_at?: string
          twitch?: string | null
          twitter?: string | null
          updated_at?: string
          uplay_archive_file_list?: Json | null
          uplay_archive_hash?: string | null
          uplay_archive_path?: string | null
          uplay_archive_size?: string | null
          uplay_store_url?: string | null
          version?: string | null
          video_url?: string | null
          voice_archive_file_list?: Json | null
          voice_archive_hash?: string | null
          voice_archive_path?: string | null
          voice_archive_size?: string | null
          voice_progress?: number | null
          website?: string | null
          workshop_id?: string | null
          xbox_archive_file_list?: Json | null
          xbox_archive_hash?: string | null
          xbox_archive_path?: string | null
          xbox_archive_size?: string | null
          xbox_store_url?: string | null
          youtube?: string | null
        }
        Update: {
          achievements_archive_file_list?: Json | null
          achievements_archive_hash?: string | null
          achievements_archive_path?: string | null
          achievements_archive_size?: string | null
          achievements_third_party?: string | null
          additional_path?: string | null
          ai?: string | null
          approved?: boolean
          approved_at?: string | null
          approved_by?: string | null
          archive_file_list?: Json | null
          archive_hash?: string | null
          archive_path?: string | null
          archive_size?: string | null
          artwork_localized?: boolean
          banner_path?: string | null
          battlenet_archive_file_list?: Json | null
          battlenet_archive_hash?: string | null
          battlenet_archive_path?: string | null
          battlenet_archive_size?: string | null
          battlenet_store_url?: string | null
          capsule_path?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          discord?: string | null
          downloads?: number | null
          downloads_30d?: number
          ea_archive_file_list?: Json | null
          ea_archive_hash?: string | null
          ea_archive_path?: string | null
          ea_archive_size?: string | null
          ea_store_url?: string | null
          editing_progress?: number
          epic_archive_file_list?: Json | null
          epic_archive_hash?: string | null
          epic_archive_path?: string | null
          epic_archive_size?: string | null
          epic_store_url?: string | null
          error_reviews?: number
          fonts_progress?: number | null
          fundraising_current?: number | null
          fundraising_goal?: number | null
          game_description?: string | null
          gog_archive_file_list?: Json | null
          gog_archive_hash?: string | null
          gog_archive_path?: string | null
          gog_archive_size?: string | null
          gog_store_url?: string | null
          hide?: boolean
          id?: string
          install_paths?:
            | Database["public"]["CompositeTypes"]["install_path_entry"][]
            | null
          installation_file_linux_path?: string | null
          installation_file_windows_path?: string | null
          is_adult?: boolean
          kind?: Database["public"]["Enums"]["translation_kind"]
          last_download_milestone?: number
          last_subscriber_milestone?: number
          license_only?: boolean
          likes?: number
          logo_path?: string | null
          name?: string
          name_fts?: never
          name_search?: string | null
          platforms?: string[]
          project_id?: string | null
          reviews?: number
          screenshots?: string[] | null
          search_keywords?: string | null
          slug?: string
          source_language?: string | null
          status?: Database["public"]["Enums"]["game_status"]
          steam_app_id?: number | null
          steam_launch_options_linux?: string | null
          steam_launch_options_macos?: string | null
          steam_launch_options_windows?: string | null
          steam_linux_archive_file_list?: Json | null
          steam_linux_archive_hash?: string | null
          steam_linux_archive_path?: string | null
          steam_linux_archive_size?: string | null
          steam_mac_archive_file_list?: Json | null
          steam_mac_archive_hash?: string | null
          steam_mac_archive_path?: string | null
          steam_mac_archive_size?: string | null
          steam_tag_ids?: number[] | null
          subscriptions?: number | null
          support_url?: string | null
          team?: string
          telegram?: string | null
          textures_progress?: number | null
          threads?: string | null
          thumbnail_path?: string | null
          translation_progress?: number
          translation_updated_at?: string
          twitch?: string | null
          twitter?: string | null
          updated_at?: string
          uplay_archive_file_list?: Json | null
          uplay_archive_hash?: string | null
          uplay_archive_path?: string | null
          uplay_archive_size?: string | null
          uplay_store_url?: string | null
          version?: string | null
          video_url?: string | null
          voice_archive_file_list?: Json | null
          voice_archive_hash?: string | null
          voice_archive_path?: string | null
          voice_archive_size?: string | null
          voice_progress?: number | null
          website?: string | null
          workshop_id?: string | null
          xbox_archive_file_list?: Json | null
          xbox_archive_hash?: string | null
          xbox_archive_path?: string | null
          xbox_archive_size?: string | null
          xbox_store_url?: string | null
          youtube?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "games_approved_by_fkey"
            columns: ["approved_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_created_by_fkey"
            columns: ["created_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      home_pick_games: {
        Row: {
          game_id: string
          position: number
          set_id: string
        }
        ComputedFields: never
        Insert: {
          game_id: string
          position: number
          set_id: string
        }
        Update: {
          game_id?: string
          position?: number
          set_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "home_pick_games_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "home_pick_games_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
          {
            foreignKeyName: "home_pick_games_set_id_fkey"
            columns: ["set_id"]
            referencedRelation: "home_pick_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      home_pick_sets: {
        Row: {
          created_by: string | null
          expires_at: string
          id: string
          source: string
          starts_at: string
          title: string | null
        }
        ComputedFields: never
        Insert: {
          created_by?: string | null
          expires_at: string
          id?: string
          source: string
          starts_at?: string
          title?: string | null
        }
        Update: {
          created_by?: string | null
          expires_at?: string
          id?: string
          source?: string
          starts_at?: string
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "home_pick_sets_created_by_fkey"
            columns: ["created_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      impact_report_sends: {
        Row: {
          attempts: number
          claimed_at: string | null
          created_at: string
          period: Database["public"]["Enums"]["impact_report_frequency"]
          period_start: string
          sent_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          claimed_at?: string | null
          created_at?: string
          period: Database["public"]["Enums"]["impact_report_frequency"]
          period_start: string
          sent_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          attempts?: number
          claimed_at?: string | null
          created_at?: string
          period?: Database["public"]["Enums"]["impact_report_frequency"]
          period_start?: string
          sent_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "impact_report_sends_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      kuli_imports: {
        Row: {
          game_id: string
        }
        ComputedFields: never
        Insert: {
          game_id: string
        }
        Update: {
          game_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kurin_imports_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kurin_imports_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
        ]
      }
      launcher_logs: {
        Row: {
          admin_note: string | null
          app_version: string | null
          arch: string | null
          crash_reason: string | null
          created_at: string
          id: string
          log_path: string | null
          machine_id: string
          message: string | null
          os_version: string | null
          platform: string | null
          status: Database["public"]["Enums"]["feedback_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          app_version?: string | null
          arch?: string | null
          crash_reason?: string | null
          created_at?: string
          id?: string
          log_path?: string | null
          machine_id: string
          message?: string | null
          os_version?: string | null
          platform?: string | null
          status?: Database["public"]["Enums"]["feedback_status"]
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          app_version?: string | null
          arch?: string | null
          crash_reason?: string | null
          created_at?: string
          id?: string
          log_path?: string | null
          machine_id?: string
          message?: string | null
          os_version?: string | null
          platform?: string | null
          status?: Database["public"]["Enums"]["feedback_status"]
          updated_at?: string
        }
        Relationships: []
      }
      launcher_sessions: {
        Row: {
          ad_rollout_arm: string | null
          app_version: string | null
          ended_at: string | null
          id: string
          is_first_launch: boolean | null
          started_at: string | null
          user_identifier: string
        }
        ComputedFields: never
        Insert: {
          ad_rollout_arm?: string | null
          app_version?: string | null
          ended_at?: string | null
          id?: string
          is_first_launch?: boolean | null
          started_at?: string | null
          user_identifier: string
        }
        Update: {
          ad_rollout_arm?: string | null
          app_version?: string | null
          ended_at?: string | null
          id?: string
          is_first_launch?: boolean | null
          started_at?: string | null
          user_identifier?: string
        }
        Relationships: []
      }
      mfa_backup_codes: {
        Row: {
          code_hash: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          user_id: string
        }
        Update: {
          code_hash?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mfa_backup_codes_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      news_broadcasts: {
        Row: {
          created_at: string
          key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
        }
        Update: {
          created_at?: string
          key?: string
        }
        Relationships: []
      }
      news_posts: {
        Row: {
          channel_id: number
          channel_username: string
          content_html: string | null
          edited_at: string | null
          entities: Json | null
          id: number
          images: NonNullable<Json>
          ingested_at: string
          is_deleted: boolean
          posted_at: string
          raw_text: string | null
          tags: string[]
          telegram_message_id: number
          title: string | null
        }
        ComputedFields: never
        Insert: {
          channel_id: number
          channel_username?: string
          content_html?: string | null
          edited_at?: string | null
          entities?: Json | null
          id?: number
          images?: NonNullable<Json>
          ingested_at?: string
          is_deleted?: boolean
          posted_at: string
          raw_text?: string | null
          tags?: string[]
          telegram_message_id: number
          title?: string | null
        }
        Update: {
          channel_id?: number
          channel_username?: string
          content_html?: string | null
          edited_at?: string | null
          entities?: Json | null
          id?: number
          images?: NonNullable<Json>
          ingested_at?: string
          is_deleted?: boolean
          posted_at?: string
          raw_text?: string | null
          tags?: string[]
          telegram_message_id?: number
          title?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          actor_id: string | null
          body: string | null
          created_at: string
          game_id: string | null
          id: string
          is_read: boolean
          link: string | null
          metadata: Json | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          body?: string | null
          created_at?: string
          game_id?: string | null
          id?: string
          is_read?: boolean
          link?: string | null
          metadata?: Json | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          actor_id?: string | null
          body?: string | null
          created_at?: string
          game_id?: string | null
          id?: string
          is_read?: boolean
          link?: string | null
          metadata?: Json | null
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_actor_id_fkey"
            columns: ["actor_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      paid_ad_limits: {
        Row: {
          count: number
          day: string
          game_id: string
          ip_hash: string
        }
        ComputedFields: never
        Insert: {
          count: number
          day: string
          game_id: string
          ip_hash: string
        }
        Update: {
          count?: number
          day?: string
          game_id?: string
          ip_hash?: string
        }
        Relationships: []
      }
      rejected_playtime: {
        Row: {
          game_id: string
          id: string
          playtime_minutes: number
          recorded_at: string | null
          steam_app_id: number
          user_identifier: string
        }
        ComputedFields: never
        Insert: {
          game_id: string
          id?: string
          playtime_minutes: number
          recorded_at?: string | null
          steam_app_id: number
          user_identifier: string
        }
        Update: {
          game_id?: string
          id?: string
          playtime_minutes?: number
          recorded_at?: string | null
          steam_app_id?: number
          user_identifier?: string
        }
        Relationships: []
      }
      review_alerts: {
        Row: {
          key: string
          resolved_at: string | null
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          key: string
          resolved_at?: string | null
          sent_at: string
        }
        Update: {
          key?: string
          resolved_at?: string | null
          sent_at?: string
        }
        Relationships: []
      }
      review_authors: {
        Row: {
          avatar_seed: string
          created_at: string
          ip: string | null
          machine_id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          avatar_seed: string
          created_at?: string
          ip?: string | null
          machine_id: string
          name: string
        }
        Update: {
          avatar_seed?: string
          created_at?: string
          ip?: string | null
          machine_id?: string
          name?: string
        }
        Relationships: []
      }
      review_bans: {
        Row: {
          banned_by: string | null
          banned_by_name: string | null
          created_at: string
          entry_id: string | null
          entry_kind: string | null
          id: string
          machine_id: string
          reason: Database["public"]["Enums"]["review_moderation_reason"]
          source: Database["public"]["Enums"]["review_moderation_source"]
        }
        ComputedFields: never
        Insert: {
          banned_by?: string | null
          banned_by_name?: string | null
          created_at?: string
          entry_id?: string | null
          entry_kind?: string | null
          id?: string
          machine_id: string
          reason: Database["public"]["Enums"]["review_moderation_reason"]
          source: Database["public"]["Enums"]["review_moderation_source"]
        }
        Update: {
          banned_by?: string | null
          banned_by_name?: string | null
          created_at?: string
          entry_id?: string | null
          entry_kind?: string | null
          id?: string
          machine_id?: string
          reason?: Database["public"]["Enums"]["review_moderation_reason"]
          source?: Database["public"]["Enums"]["review_moderation_source"]
        }
        Relationships: [
          {
            foreignKeyName: "review_bans_banned_by_fkey"
            columns: ["banned_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      review_cleanup_jobs: {
        Row: {
          attempts: number
          claimed_at: string | null
          created_at: string
          feedback_id: string | null
          id: number
          paths: string[] | null
          tg_message_id: number | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          claimed_at?: string | null
          created_at?: string
          feedback_id?: string | null
          id?: never
          paths?: string[] | null
          tg_message_id?: number | null
        }
        Update: {
          attempts?: number
          claimed_at?: string | null
          created_at?: string
          feedback_id?: string | null
          id?: never
          paths?: string[] | null
          tg_message_id?: number | null
        }
        Relationships: []
      }
      review_nickname_spins: {
        Row: {
          adjective: string
          adjective_feminine: string
          avatar_seed: string
          claim_attempted_at: string | null
          claim_attempts: number
          created_at: string
          id: string
          ip: string | null
          machine_id: string
          name: string
          noun: string
          noun_gender: string
          superseded_at: string | null
        }
        ComputedFields: never
        Insert: {
          adjective: string
          adjective_feminine: string
          avatar_seed: string
          claim_attempted_at?: string | null
          claim_attempts?: number
          created_at?: string
          id?: string
          ip?: string | null
          machine_id: string
          name?: never
          noun: string
          noun_gender: string
          superseded_at?: string | null
        }
        Update: {
          adjective?: string
          adjective_feminine?: string
          avatar_seed?: string
          claim_attempted_at?: string | null
          claim_attempts?: number
          created_at?: string
          id?: string
          ip?: string | null
          machine_id?: string
          name?: never
          noun?: string
          noun_gender?: string
          superseded_at?: string | null
        }
        Relationships: []
      }
      slug_redirects: {
        Row: {
          created_at: string | null
          id: string
          new_path: string
          old_path: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          new_path: string
          old_path: string
        }
        Update: {
          created_at?: string | null
          id?: string
          new_path?: string
          old_path?: string
        }
        Relationships: []
      }
      steam_apps: {
        Row: {
          app_id: number
          created_at: string
          installdir: string | null
          name: string
          tag_ids: number[] | null
        }
        ComputedFields: never
        Insert: {
          app_id: number
          created_at?: string
          installdir?: string | null
          name: string
          tag_ids?: number[] | null
        }
        Update: {
          app_id?: number
          created_at?: string
          installdir?: string | null
          name?: string
          tag_ids?: number[] | null
        }
        Relationships: []
      }
      steam_curator_sync: {
        Row: {
          blurb: string | null
          game_id: string | null
          id: number
          link_url: string | null
          recommendation_state: number | null
          status: string | null
          steam_app_id: number
          synced_at: string | null
        }
        ComputedFields: never
        Insert: {
          blurb?: string | null
          game_id?: string | null
          id?: number
          link_url?: string | null
          recommendation_state?: number | null
          status?: string | null
          steam_app_id: number
          synced_at?: string | null
        }
        Update: {
          blurb?: string | null
          game_id?: string | null
          id?: number
          link_url?: string | null
          recommendation_state?: number | null
          status?: string | null
          steam_app_id?: number
          synced_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "steam_curator_sync_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "steam_curator_sync_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
        ]
      }
      steam_guide_status_history: {
        Row: {
          changed_by: string | null
          comment: string | null
          created_at: string | null
          guide_id: string
          id: string
          new_status: string
          old_status: string | null
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          comment?: string | null
          created_at?: string | null
          guide_id: string
          id?: string
          new_status: string
          old_status?: string | null
        }
        Update: {
          changed_by?: string | null
          comment?: string | null
          created_at?: string | null
          guide_id?: string
          id?: string
          new_status?: string
          old_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "steam_guide_status_history_changed_by_fkey"
            columns: ["changed_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "steam_guide_status_history_guide_id_fkey"
            columns: ["guide_id"]
            referencedRelation: "steam_guides"
            referencedColumns: ["id"]
          },
        ]
      }
      steam_guides: {
        Row: {
          author_name: string | null
          author_steam_id: string | null
          comment: string | null
          created_at_steam: string | null
          description: string | null
          discovered_at: string | null
          favorited: number | null
          id: string
          matched_keyword: string | null
          notified: boolean | null
          status: string | null
          status_changed_at: string | null
          status_changed_by: string | null
          steam_app_id: number | null
          steam_app_name: string | null
          steam_id: string
          tags: string[] | null
          title: string | null
          type: string | null
          updated_at_steam: string | null
          url: string | null
          views: number | null
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          author_steam_id?: string | null
          comment?: string | null
          created_at_steam?: string | null
          description?: string | null
          discovered_at?: string | null
          favorited?: number | null
          id?: string
          matched_keyword?: string | null
          notified?: boolean | null
          status?: string | null
          status_changed_at?: string | null
          status_changed_by?: string | null
          steam_app_id?: number | null
          steam_app_name?: string | null
          steam_id: string
          tags?: string[] | null
          title?: string | null
          type?: string | null
          updated_at_steam?: string | null
          url?: string | null
          views?: number | null
        }
        Update: {
          author_name?: string | null
          author_steam_id?: string | null
          comment?: string | null
          created_at_steam?: string | null
          description?: string | null
          discovered_at?: string | null
          favorited?: number | null
          id?: string
          matched_keyword?: string | null
          notified?: boolean | null
          status?: string | null
          status_changed_at?: string | null
          status_changed_by?: string | null
          steam_app_id?: number | null
          steam_app_name?: string | null
          steam_id?: string
          tags?: string[] | null
          title?: string | null
          type?: string | null
          updated_at_steam?: string | null
          url?: string | null
          views?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "steam_guides_status_changed_by_fkey"
            columns: ["status_changed_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      steam_guides_sync_state: {
        Row: {
          id: number
          last_sync_at: string | null
          total_synced: number | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          last_sync_at?: string | null
          total_synced?: number | null
        }
        Update: {
          id?: number
          last_sync_at?: string | null
          total_synced?: number | null
        }
        Relationships: []
      }
      steam_library_rate_limits: {
        Row: {
          created_at: string
          machine_id: string
          request_count: number
          reset_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          machine_id: string
          request_count?: number
          reset_date?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          machine_id?: string
          request_count?: number
          reset_date?: string
          updated_at?: string
        }
        Relationships: []
      }
      steam_tag_names: {
        Row: {
          name: string
          tagid: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          name: string
          tagid: number
          updated_at?: string
        }
        Update: {
          name?: string
          tagid?: number
          updated_at?: string
        }
        Relationships: []
      }
      store_game_map: {
        Row: {
          egs_namespace: string | null
          egs_offer_id: string | null
          fetched_at: string
          gog_product_id: string | null
          steam_app_id: number
        }
        ComputedFields: never
        Insert: {
          egs_namespace?: string | null
          egs_offer_id?: string | null
          fetched_at?: string
          gog_product_id?: string | null
          steam_app_id: number
        }
        Update: {
          egs_namespace?: string | null
          egs_offer_id?: string | null
          fetched_at?: string
          gog_product_id?: string | null
          steam_app_id?: number
        }
        Relationships: []
      }
      store_price_cache: {
        Row: {
          broadcast_pending: boolean
          currency: string | null
          discount_ends_at: string | null
          discount_percent: number
          fetched_at: string
          original_minor: number | null
          price_minor: number | null
          steam_app_id: number
          store: string
          touched_at: string
        }
        ComputedFields: never
        Insert: {
          broadcast_pending?: boolean
          currency?: string | null
          discount_ends_at?: string | null
          discount_percent?: number
          fetched_at?: string
          original_minor?: number | null
          price_minor?: number | null
          steam_app_id: number
          store: string
          touched_at?: string
        }
        Update: {
          broadcast_pending?: boolean
          currency?: string | null
          discount_ends_at?: string | null
          discount_percent?: number
          fetched_at?: string
          original_minor?: number | null
          price_minor?: number | null
          steam_app_id?: number
          store?: string
          touched_at?: string
        }
        Relationships: []
      }
      support_clicks: {
        Row: {
          clicked_at: string | null
          game_id: string
          id: string
          user_identifier: string
        }
        ComputedFields: never
        Insert: {
          clicked_at?: string | null
          game_id: string
          id?: string
          user_identifier: string
        }
        Update: {
          clicked_at?: string | null
          game_id?: string
          id?: string
          user_identifier?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_clicks_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_clicks_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
        ]
      }
      support_message_links: {
        Row: {
          created_at: string
          group_message_id: number
          user_id: number
          user_message_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_message_id: number
          user_id: number
          user_message_id: number
        }
        Update: {
          created_at?: string
          group_message_id?: number
          user_id?: number
          user_message_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "support_message_links_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "user_threads"
            referencedColumns: ["user_id"]
          },
        ]
      }
      telegram_channel_queue: {
        Row: {
          content_type: string
          created_at: string
          error_message: string | null
          id: string
          message_text: string
          metadata: Json | null
          priority: number
          retry_count: number | null
          scheduled_at: string
          sent_at: string | null
          status: string
          telegram_message_id: number | null
        }
        ComputedFields: never
        Insert: {
          content_type: string
          created_at?: string
          error_message?: string | null
          id?: string
          message_text: string
          metadata?: Json | null
          priority?: number
          retry_count?: number | null
          scheduled_at?: string
          sent_at?: string | null
          status?: string
          telegram_message_id?: number | null
        }
        Update: {
          content_type?: string
          created_at?: string
          error_message?: string | null
          id?: string
          message_text?: string
          metadata?: Json | null
          priority?: number
          retry_count?: number | null
          scheduled_at?: string
          sent_at?: string | null
          status?: string
          telegram_message_id?: number | null
        }
        Relationships: []
      }
      telegram_channel_sent_games: {
        Row: {
          content_type: string
          game_id: string
          id: string
          rotation_cycle: number | null
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          content_type: string
          game_id: string
          id?: string
          rotation_cycle?: number | null
          sent_at?: string
        }
        Update: {
          content_type?: string
          game_id?: string
          id?: string
          rotation_cycle?: number | null
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "telegram_channel_sent_games_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telegram_channel_sent_games_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
        ]
      }
      telegram_channel_state: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      translation_monetization_consents: {
        Row: {
          actor_user_id: string
          capacity: string
          created_at: string
          enabled: boolean
          game_id: string
          id: number
          terms_snapshot: string | null
          terms_version: string | null
        }
        ComputedFields: never
        Insert: {
          actor_user_id: string
          capacity: string
          created_at?: string
          enabled: boolean
          game_id: string
          id?: never
          terms_snapshot?: string | null
          terms_version?: string | null
        }
        Update: {
          actor_user_id?: string
          capacity?: string
          created_at?: string
          enabled?: boolean
          game_id?: string
          id?: never
          terms_snapshot?: string | null
          terms_version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "translation_monetization_consents_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "translation_monetization_consents_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
        ]
      }
      translation_playtime: {
        Row: {
          game_id: string
          id: string
          playtime_minutes: number
          recorded_at: string | null
          steam_app_id: number
          user_identifier: string
        }
        ComputedFields: never
        Insert: {
          game_id: string
          id?: string
          playtime_minutes: number
          recorded_at?: string | null
          steam_app_id: number
          user_identifier: string
        }
        Update: {
          game_id?: string
          id?: string
          playtime_minutes?: number
          recorded_at?: string | null
          steam_app_id?: number
          user_identifier?: string
        }
        Relationships: [
          {
            foreignKeyName: "translation_playtime_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "translation_playtime_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
        ]
      }
      translation_request_likes: {
        Row: {
          created_at: string
          ip_hash: string
          machine_id: string
          request_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ip_hash: string
          machine_id: string
          request_id: string
        }
        Update: {
          created_at?: string
          ip_hash?: string
          machine_id?: string
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "translation_request_likes_request_id_fkey"
            columns: ["request_id"]
            referencedRelation: "translation_request_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "translation_request_likes_request_id_fkey"
            columns: ["request_id"]
            referencedRelation: "translation_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      translation_request_limits: {
        Row: {
          count: number
          day: string
          ip_hash: string
        }
        ComputedFields: never
        Insert: {
          count: number
          day: string
          ip_hash: string
        }
        Update: {
          count?: number
          day?: string
          ip_hash?: string
        }
        Relationships: []
      }
      translation_request_submissions: {
        Row: {
          comment: string | null
          created_at: string
          email: string | null
          id: string
          name: string | null
          request_id: string
          source: string
          steam_app_id: number | null
          store_url: string | null
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string | null
          request_id: string
          source: string
          steam_app_id?: number | null
          store_url?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string | null
          request_id?: string
          source?: string
          steam_app_id?: number | null
          store_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "translation_request_submissions_request_id_fkey"
            columns: ["request_id"]
            referencedRelation: "translation_request_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "translation_request_submissions_request_id_fkey"
            columns: ["request_id"]
            referencedRelation: "translation_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      translation_requests: {
        Row: {
          commission_percent: number | null
          cover_path: string | null
          created_at: string
          created_by: string | null
          first_name_key: string | null
          game_id: string | null
          icon_path: string | null
          id: string
          likes: number
          link_key: string | null
          name: string
          name_fts: unknown
          name_key: string | null
          number: number
          requests_count: number
          reviewed_at: string | null
          reviewed_by: string | null
          revision: number
          source: string
          status: string
          steam_app_id: number | null
          store_url: string | null
        }
        ComputedFields: never
        Insert: {
          commission_percent?: number | null
          cover_path?: string | null
          created_at?: string
          created_by?: string | null
          first_name_key?: string | null
          game_id?: string | null
          icon_path?: string | null
          id?: string
          likes?: number
          link_key?: never
          name: string
          name_fts?: never
          name_key?: never
          number?: never
          requests_count?: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          revision?: number
          source: string
          status?: string
          steam_app_id?: number | null
          store_url?: string | null
        }
        Update: {
          commission_percent?: number | null
          cover_path?: string | null
          created_at?: string
          created_by?: string | null
          first_name_key?: string | null
          game_id?: string | null
          icon_path?: string | null
          id?: string
          likes?: number
          link_key?: never
          name?: string
          name_fts?: never
          name_key?: never
          number?: never
          requests_count?: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          revision?: number
          source?: string
          status?: string
          steam_app_id?: number | null
          store_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "translation_requests_created_by_fkey"
            columns: ["created_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "translation_requests_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "translation_requests_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
          {
            foreignKeyName: "translation_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      translation_stats_snapshots: {
        Row: {
          day: string
          downloads: number
          game_id: string
          likes: number
          rank: number | null
          ranked_count: number
          taken_at: string
        }
        ComputedFields: never
        Insert: {
          day: string
          downloads: number
          game_id: string
          likes: number
          rank?: number | null
          ranked_count: number
          taken_at?: string
        }
        Update: {
          day?: string
          downloads?: number
          game_id?: string
          likes?: number
          rank?: number | null
          ranked_count?: number
          taken_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "translation_stats_snapshots_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "translation_stats_snapshots_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
        ]
      }
      translation_uninstalls: {
        Row: {
          game_id: string
          id: string
          uninstalled_at: string | null
          user_identifier: string
        }
        ComputedFields: never
        Insert: {
          game_id: string
          id?: string
          uninstalled_at?: string | null
          user_identifier: string
        }
        Update: {
          game_id?: string
          id?: string
          uninstalled_at?: string | null
          user_identifier?: string
        }
        Relationships: [
          {
            foreignKeyName: "translation_uninstalls_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "translation_uninstalls_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
        ]
      }
      twitch_app_token: {
        Row: {
          access_token: string
          expires_at: string
          id: boolean
        }
        ComputedFields: never
        Insert: {
          access_token: string
          expires_at: string
          id?: boolean
        }
        Update: {
          access_token?: string
          expires_at?: string
          id?: boolean
        }
        Relationships: []
      }
      twitch_blocked_streamers: {
        Row: {
          added_by: string | null
          created_at: string
          display_name: string
          login: string
          note: string | null
          twitch_user_id: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string
          display_name: string
          login: string
          note?: string | null
          twitch_user_id: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          display_name?: string
          login?: string
          note?: string | null
          twitch_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "twitch_blocked_streamers_added_by_fkey"
            columns: ["added_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      twitch_game_links: {
        Row: {
          checked_at: string | null
          game_key: string
          listed: boolean
          name: string
          source: string
          steam_app_id: number | null
          twitch_game_id: string | null
          twitch_game_name: string | null
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          checked_at?: string | null
          game_key: string
          listed?: boolean
          name: string
          source?: string
          steam_app_id?: number | null
          twitch_game_id?: string | null
          twitch_game_name?: string | null
          updated_by?: string | null
        }
        Update: {
          checked_at?: string | null
          game_key?: string
          listed?: boolean
          name?: string
          source?: string
          steam_app_id?: number | null
          twitch_game_id?: string | null
          twitch_game_name?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "twitch_game_links_updated_by_fkey"
            columns: ["updated_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      twitch_streams: {
        Row: {
          game_ids: string[]
          language: string
          started_at: string
          stream_id: string
          tags: string[]
          thumbnail_url: string
          title: string
          twitch_game_id: string
          user_id: string
          user_login: string
          user_name: string
          verified: boolean
          viewer_count: number
        }
        ComputedFields: never
        Insert: {
          game_ids: string[]
          language: string
          started_at: string
          stream_id: string
          tags?: string[]
          thumbnail_url: string
          title: string
          twitch_game_id: string
          user_id: string
          user_login: string
          user_name: string
          verified: boolean
          viewer_count: number
        }
        Update: {
          game_ids?: string[]
          language?: string
          started_at?: string
          stream_id?: string
          tags?: string[]
          thumbnail_url?: string
          title?: string
          twitch_game_id?: string
          user_id?: string
          user_login?: string
          user_name?: string
          verified?: boolean
          viewer_count?: number
        }
        Relationships: []
      }
      twitch_streams_state: {
        Row: {
          error: string | null
          fetched_at: string | null
          id: boolean
          ok: boolean
        }
        ComputedFields: never
        Insert: {
          error?: string | null
          fetched_at?: string | null
          id?: boolean
          ok?: boolean
        }
        Update: {
          error?: string | null
          fetched_at?: string | null
          id?: boolean
          ok?: boolean
        }
        Relationships: []
      }
      twitch_verified_streamers: {
        Row: {
          added_by: string | null
          created_at: string
          display_name: string
          login: string
          note: string | null
          twitch_user_id: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string
          display_name: string
          login: string
          note?: string | null
          twitch_user_id: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          display_name?: string
          login?: string
          note?: string | null
          twitch_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "twitch_verified_streamers_added_by_fkey"
            columns: ["added_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_threads: {
        Row: {
          created_at: string | null
          first_name: string | null
          is_banned: boolean | null
          thread_id: number
          user_id: number
          username: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          first_name?: string | null
          is_banned?: boolean | null
          thread_id: number
          user_id: number
          username?: string | null
        }
        Update: {
          created_at?: string | null
          first_name?: string | null
          is_banned?: boolean | null
          thread_id?: number
          user_id?: number
          username?: string | null
        }
        Relationships: []
      }
      users: {
        Row: {
          analytics_enabled: boolean
          approval_email: boolean
          approval_telegram: boolean
          approved: boolean
          approved_at: string | null
          approved_by: string | null
          created_at: string
          email: string
          email_notifications: boolean
          feedback_email_notifications: boolean
          feedback_telegram: boolean
          full_name: string | null
          game_update_auto_tech: boolean
          game_update_email: boolean
          game_update_telegram: boolean
          game_update_watch: boolean
          id: string
          impact_report_frequency: Database["public"]["Enums"]["impact_report_frequency"]
          notification_prefs: NonNullable<Json>
          reuse_submit_fields: boolean
          role: Database["public"]["Enums"]["user_role"]
          telegram_chat_ids: number[] | null
          telegram_link_token: string | null
          telegram_notifications: boolean
          tg_signup_message_id: number | null
          unsubscribe_token: string
          updated_at: string
          verified_user: boolean
          workshop_update_email: boolean
          workshop_update_telegram: boolean
        }
        ComputedFields: never
        Insert: {
          analytics_enabled?: boolean
          approval_email?: boolean
          approval_telegram?: boolean
          approved?: boolean
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          email: string
          email_notifications?: boolean
          feedback_email_notifications?: boolean
          feedback_telegram?: boolean
          full_name?: string | null
          game_update_auto_tech?: boolean
          game_update_email?: boolean
          game_update_telegram?: boolean
          game_update_watch?: boolean
          id?: string
          impact_report_frequency?: Database["public"]["Enums"]["impact_report_frequency"]
          notification_prefs?: NonNullable<Json>
          reuse_submit_fields?: boolean
          role?: Database["public"]["Enums"]["user_role"]
          telegram_chat_ids?: number[] | null
          telegram_link_token?: string | null
          telegram_notifications?: boolean
          tg_signup_message_id?: number | null
          unsubscribe_token?: string
          updated_at?: string
          verified_user?: boolean
          workshop_update_email?: boolean
          workshop_update_telegram?: boolean
        }
        Update: {
          analytics_enabled?: boolean
          approval_email?: boolean
          approval_telegram?: boolean
          approved?: boolean
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          email?: string
          email_notifications?: boolean
          feedback_email_notifications?: boolean
          feedback_telegram?: boolean
          full_name?: string | null
          game_update_auto_tech?: boolean
          game_update_email?: boolean
          game_update_telegram?: boolean
          game_update_watch?: boolean
          id?: string
          impact_report_frequency?: Database["public"]["Enums"]["impact_report_frequency"]
          notification_prefs?: NonNullable<Json>
          reuse_submit_fields?: boolean
          role?: Database["public"]["Enums"]["user_role"]
          telegram_chat_ids?: number[] | null
          telegram_link_token?: string | null
          telegram_notifications?: boolean
          tg_signup_message_id?: number | null
          unsubscribe_token?: string
          updated_at?: string
          verified_user?: boolean
          workshop_update_email?: boolean
          workshop_update_telegram?: boolean
        }
        Relationships: []
      }
    }
    Views: {
      games_grouped: {
        Row: {
          banner_path: string | null
          capsule_path: string | null
          created_at: string | null
          downloads: number | null
          has_manual: boolean | null
          has_voice: boolean | null
          is_adult: boolean | null
          latest_updated_at: string | null
          name: string | null
          name_fts: unknown
          rating: number | null
          slug: string | null
          translations: Json | null
          translations_count: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      monthly_activity: {
        Row: {
          active_players: number | null
          downloads: number | null
          hours: number | null
          month: string | null
          returning_players: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      translation_hours: {
        Row: {
          game_id: string | null
          hours: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "translation_playtime_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "translation_playtime_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
        ]
      }
      translation_monetization: {
        Row: {
          game_id: string | null
          status: Database["public"]["Enums"]["monetization_status"] | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "game_owners_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_owners_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
        ]
      }
      translation_request_cards: {
        Row: {
          commission_percent: number | null
          cover_path: string | null
          created_at: string | null
          editing_progress: number | null
          game_id: string | null
          goal: number | null
          icon_path: string | null
          id: string | null
          likes: number | null
          name: string | null
          name_fts: unknown
          number: number | null
          public_stage: string | null
          raised: number | null
          requests_after_rejection: number | null
          requests_count: number | null
          revision: number | null
          source: string | null
          stage: string | null
          status: string | null
          steam_app_id: number | null
          store_url: string | null
          translation_approved: boolean | null
          translation_hide: boolean | null
          translation_name: string | null
          translation_progress: number | null
          translation_public: boolean | null
          translation_slug: string | null
          translation_status: Database["public"]["Enums"]["game_status"] | null
          translation_team: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "translation_requests_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "translation_requests_game_id_fkey"
            columns: ["game_id"]
            referencedRelation: "trending_games_cache"
            referencedColumns: ["game_id"]
          },
        ]
      }
      trending_games_cache: {
        Row: {
          downloads: number | null
          game_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      ack_impact_report_messages: {
        Args: { p_msg_ids: number[] }
        Returns: number
      }
      add_game_subscription: {
        Args: { p_game_id: string; p_user_identifier: string }
        Returns: undefined
      }
      apply_auto_tech_improvement: {
        Args: { p_game_id: string }
        Returns: Database["public"]["Enums"]["game_status"]
      }
      apply_review_moderation: {
        Args: {
          p_ai_verdict?: Database["public"]["Enums"]["review_ai_verdict"]
          p_by?: string
          p_by_name?: string
          p_decision: string
          p_expected_outcome?: string
          p_id: string
          p_kind: string
          p_reason?: Database["public"]["Enums"]["review_moderation_reason"]
          p_rev: number
          p_scores?: Json
          p_source: Database["public"]["Enums"]["review_moderation_source"]
        }
        Returns: Json
      }
      apply_scan_slot: {
        Args: {
          p_entry: Json
          p_expect_etag?: string
          p_slot: string
          p_version_id: string
        }
        Returns: undefined
      }
      begin_review_claim: {
        Args: { p_ip: string; p_machine_id: string; p_spin_id: string }
        Returns: Json
      }
      begin_review_moderation: {
        Args: { p_id: string; p_kind: string; p_rev: number }
        Returns: Json
      }
      broadcast_game_counters: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      broadcast_store_discounts: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      call_edge_function: {
        Args: { p_body: Json; p_function: string; p_timeout_ms?: number }
        Returns: number
      }
      can_read_game_archive: {
        Args: { object_name: string; object_owner: string }
        Returns: boolean
      }
      can_upload_game_archive: {
        Args: { object_name: string }
        Returns: boolean
      }
      check_download_rate_limit: {
        Args: {
          p_game_id: string
          p_max_downloads?: number
          p_size_threshold_mb?: number
          p_time_window_hours?: number
          p_user_identifier: string
        }
        Returns: {
          allowed: boolean
          downloads_today: number
          max_allowed: number
          next_available_at: string
        }[]
      }
      check_steam_library_rate_limit: {
        Args: { p_daily_limit?: number; p_machine_id: string }
        Returns: number
      }
      check_twitch_snapshot: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      claim_impact_report_send: {
        Args: {
          p_period: Database["public"]["Enums"]["impact_report_frequency"]
          p_period_start: string
          p_user_id: string
        }
        Returns: boolean
      }
      claim_review_alert: {
        Args: { p_every?: string; p_key: string }
        Returns: boolean
      }
      claim_review_author: {
        Args: { p_ip: string; p_machine_id: string; p_spin_id: string }
        Returns: Json
      }
      claim_review_cleanup_jobs: {
        Args: { p_limit?: number }
        Returns: {
          attempts: number
          feedback_id: string
          id: number
          paths: string[]
          tg_message_id: number
        }[]
      }
      claim_stale_review_moderation: {
        Args: { p_limit?: number }
        Returns: {
          attempts: number
          id: string
          kind: string
          rev: number
        }[]
      }
      cleanup_steam_library_rate_limits: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      custom_access_token_hook: { Args: { event: Json }; Returns: Json }
      deal_review_nickname: {
        Args: {
          p_adjectives?: Json
          p_hold_adjective?: boolean
          p_hold_avatar?: boolean
          p_hold_noun?: boolean
          p_ip?: string
          p_machine_id: string
          p_nouns?: Json
          p_spin_id?: string
        }
        Returns: Json
      }
      due_twitch_game_links: {
        Args: { p_limit: number }
        Returns: {
          checked_at: string | null
          game_key: string
          listed: boolean
          name: string
          source: string
          steam_app_id: number | null
          twitch_game_id: string | null
          twitch_game_name: string | null
          updated_by: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "twitch_game_links"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      each: { Args: { hs: unknown }; Returns: Record<string, unknown>[] }
      edit_review_entry: {
        Args: { p_entry_id: string; p_machine_id: string; p_text: string }
        Returns: Json
      }
      finish_review_cleanup_jobs: { Args: { p_ids: number[] }; Returns: number }
      fuzzy_search_games: {
        Args: {
          limit_val?: number
          search_query: string
          search_query_translit?: string
          similarity_threshold?: number
        }
        Returns: {
          banner_path: string
          capsule_path: string
          created_at: string
          downloads: number
          has_manual: boolean
          has_voice: boolean
          is_adult: boolean
          latest_updated_at: string
          name: string
          name_fts: unknown
          rating: number
          slug: string
          translations: Json
          translations_count: number
        }[]
      }
      game_update_defaults: {
        Args: { p_game_id: string }
        Returns: {
          auto_tech: boolean
          email_ready: boolean
          notify_email: boolean
          notify_telegram: boolean
          target_user_id: string
          telegram_ready: boolean
          watch: boolean
        }[]
      }
      generate_author_slug: { Args: { author_name: string }; Returns: string }
      generate_auto_home_picks: { Args: { p_force?: boolean }; Returns: string }
      get_active_users: {
        Args: { p_end_date?: string; p_start_date?: string }
        Returns: {
          dau: number
          mau: number
          wau: number
        }[]
      }
      get_ad_delivery_report: {
        Args: { p_from: string; p_to: string }
        Returns: {
          campaign_id: string
          capped: number
          clicks: number
          day: string
          disabled: number
          filled: number
          is_placement_total: boolean
          machines: number
          no_fill: number
          out_of_rollout: number
          p50_duration_ms: number
          p95_duration_ms: number
          placement: Database["public"]["Enums"]["banner_placement"]
          requests: number
          rollout_arm: string
          source: string
          type: Database["public"]["Enums"]["banner_type"]
          viewable: number
          views: number
          without_context: number
        }[]
      }
      get_banner_context: {
        Args: {
          p_game_id?: string
          p_machine_hash?: string
          p_machine_id?: string
          p_placement: Database["public"]["Enums"]["banner_placement"]
          p_types: Database["public"]["Enums"]["banner_type"][]
        }
        Returns: {
          ads_enabled: boolean
          campaigns: Database["public"]["Tables"]["banner_campaigns"]["Row"][]
          capped_ids: string[]
          is_kuli: boolean
          last_shown_id: string
          slots: Database["public"]["Tables"]["ad_placements"]["Row"][]
        }[]
      }
      get_banner_impression_stats: {
        Args: { p_campaign_ids: string[] }
        Returns: {
          campaign_id: string
          clicks: number
          views: number
        }[]
      }
      get_daily_active_users: {
        Args: { p_end_date?: string; p_start_date?: string }
        Returns: {
          day: string
          unique_users: number
        }[]
      }
      get_downloads_per_player: {
        Args: { p_end_date?: string; p_start_date?: string }
        Returns: {
          downloads_count: number
          percentage: number
          players_count: number
        }[]
      }
      get_failed_searches_statistics: {
        Args: {
          p_end_date?: string
          p_limit?: number
          p_search?: string
          p_sort?: string
          p_source?: string
          p_start_date?: string
        }
        Returns: {
          last_searched_at: string
          query_normalized: string
          search_count: number
          sources: string[]
          unique_users: number
        }[]
      }
      get_failed_searches_summary: {
        Args: { p_end_date?: string; p_start_date?: string }
        Returns: {
          from_launcher: number
          from_web: number
          total_failed_searches: number
          unique_queries: number
          unique_users_searched: number
        }[]
      }
      get_first_session_downloads: {
        Args: { p_end_date?: string; p_start_date?: string }
        Returns: {
          conversion_rate: number
          first_session_downloads: number
          total_first_launches: number
        }[]
      }
      get_game_counters: {
        Args: { p_since?: string }
        Returns: {
          downloads: number
          downloads_30d: number
          error_reviews: number
          game_id: string
          likes: number
          reviews: number
          subscriptions: number
          touched_at: string
        }[]
      }
      get_game_download_statistics: {
        Args: { p_end_date?: string; p_start_date?: string }
        Returns: {
          ai: string
          downloads: number
          id: string
          name: string
          status: Database["public"]["Enums"]["game_status"]
          team: string
          textures_progress: number
          translation_progress: number
          voice_archive_path: string
        }[]
      }
      get_game_reviews: {
        Args: {
          p_cursor?: string
          p_focus_id?: string
          p_game_id: string
          p_limit?: number
          p_machine_id?: string
          p_type?: Database["public"]["Enums"]["feedback_type"]
        }
        Returns: Json
      }
      get_game_translations: {
        Args: { p_slug: string }
        Returns: {
          achievements_archive_file_list: Json | null
          achievements_archive_hash: string | null
          achievements_archive_path: string | null
          achievements_archive_size: string | null
          achievements_third_party: string | null
          additional_path: string | null
          ai: string | null
          approved: boolean
          approved_at: string | null
          approved_by: string | null
          archive_file_list: Json | null
          archive_hash: string | null
          archive_path: string | null
          archive_size: string | null
          artwork_localized: boolean
          banner_path: string | null
          battlenet_archive_file_list: Json | null
          battlenet_archive_hash: string | null
          battlenet_archive_path: string | null
          battlenet_archive_size: string | null
          battlenet_store_url: string | null
          capsule_path: string | null
          created_at: string
          created_by: string
          description: string | null
          discord: string | null
          downloads: number | null
          downloads_30d: number
          ea_archive_file_list: Json | null
          ea_archive_hash: string | null
          ea_archive_path: string | null
          ea_archive_size: string | null
          ea_store_url: string | null
          editing_progress: number
          epic_archive_file_list: Json | null
          epic_archive_hash: string | null
          epic_archive_path: string | null
          epic_archive_size: string | null
          epic_store_url: string | null
          error_reviews: number
          fonts_progress: number | null
          fundraising_current: number | null
          fundraising_goal: number | null
          game_description: string | null
          gog_archive_file_list: Json | null
          gog_archive_hash: string | null
          gog_archive_path: string | null
          gog_archive_size: string | null
          gog_store_url: string | null
          hide: boolean
          id: string
          install_paths:
            | Database["public"]["CompositeTypes"]["install_path_entry"][]
            | null
          installation_file_linux_path: string | null
          installation_file_windows_path: string | null
          is_adult: boolean
          kind: Database["public"]["Enums"]["translation_kind"]
          last_download_milestone: number
          last_subscriber_milestone: number
          license_only: boolean
          likes: number
          logo_path: string | null
          name: string
          name_fts: unknown
          name_search: string | null
          platforms: string[]
          project_id: string | null
          reviews: number
          screenshots: string[] | null
          search_keywords: string | null
          slug: string
          source_language: string | null
          status: Database["public"]["Enums"]["game_status"]
          steam_app_id: number | null
          steam_launch_options_linux: string | null
          steam_launch_options_macos: string | null
          steam_launch_options_windows: string | null
          steam_linux_archive_file_list: Json | null
          steam_linux_archive_hash: string | null
          steam_linux_archive_path: string | null
          steam_linux_archive_size: string | null
          steam_mac_archive_file_list: Json | null
          steam_mac_archive_hash: string | null
          steam_mac_archive_path: string | null
          steam_mac_archive_size: string | null
          steam_tag_ids: number[] | null
          subscriptions: number | null
          support_url: string | null
          team: string
          telegram: string | null
          textures_progress: number | null
          threads: string | null
          thumbnail_path: string | null
          translation_progress: number
          translation_updated_at: string
          twitch: string | null
          twitter: string | null
          updated_at: string
          uplay_archive_file_list: Json | null
          uplay_archive_hash: string | null
          uplay_archive_path: string | null
          uplay_archive_size: string | null
          uplay_store_url: string | null
          version: string | null
          video_url: string | null
          voice_archive_file_list: Json | null
          voice_archive_hash: string | null
          voice_archive_path: string | null
          voice_archive_size: string | null
          voice_progress: number | null
          website: string | null
          workshop_id: string | null
          xbox_archive_file_list: Json | null
          xbox_archive_hash: string | null
          xbox_archive_path: string | null
          xbox_archive_size: string | null
          xbox_store_url: string | null
          youtube: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "games"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_games_statistics: {
        Args: { p_end_date?: string; p_start_date?: string }
        Returns: {
          ai: number
          completed: number
          fully_translated: number
          in_progress: number
          planned: number
          tech_improvement: number
          total: number
          with_textures: number
          with_voice: number
        }[]
      }
      get_home_picks: {
        Args: Record<PropertyKey, never>
        Returns: {
          expires_at: string
          game_ids: string[]
          starts_at: string
          title: string
        }[]
      }
      get_impact_report: {
        Args: {
          p_period: Database["public"]["Enums"]["impact_report_frequency"]
          p_period_start: string
          p_user_ids?: string[]
        }
        Returns: {
          email: string
          full_name: string
          games: Json
          unsubscribe_token: string
          user_id: string
          users_count: number
          users_count_prev: number
        }[]
      }
      get_landing_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          dau: number
          total_creators: number
          total_downloads: number
          total_playtime_hours: number
          total_supporters: number
          total_unique_players: number
        }[]
      }
      get_legacy_feedback_replies: {
        Args: { p_limit?: number; p_machine_id: string; p_since: string }
        Returns: Json
      }
      get_machine_review_events: {
        Args: { p_limit?: number; p_machine_id: string; p_since: string }
        Returns: Json
      }
      get_players_with_downloads: {
        Args: { p_end_date?: string; p_start_date?: string }
        Returns: {
          percentage: number
          players_with_downloads: number
          total_unique_players: number
        }[]
      }
      get_playtime_by_game: {
        Args: { p_end_date?: string; p_limit?: number; p_start_date?: string }
        Returns: {
          avg_session_minutes: number
          game_id: string
          game_name: string
          total_playtime_hours: number
          total_sessions: number
          unique_players: number
        }[]
      }
      get_playtime_statistics: {
        Args: { p_end_date?: string; p_start_date?: string }
        Returns: {
          avg_session_minutes: number
          total_playtime_hours: number
          total_records: number
          unique_games: number
          unique_players: number
        }[]
      }
      get_review_author: { Args: { p_machine_id: string }; Returns: Json }
      get_review_bans: {
        Args: { p_cursor?: string; p_limit?: number; p_offset?: number }
        Returns: Json
      }
      get_review_machine_entries: {
        Args: {
          p_cursor?: string
          p_id: string
          p_kind: string
          p_limit?: number
          p_offset?: number
        }
        Returns: Json
      }
      get_review_moderation_queue: {
        Args: {
          p_cursor?: string
          p_limit?: number
          p_offset?: number
          p_state?: string
        }
        Returns: Json
      }
      get_store_discounts: {
        Args: { p_since?: string }
        Returns: {
          discount_percent: number
          ends_at: string
          steam_app_id: number
          store: string
          touched_at: string
        }[]
      }
      get_subscription_statistics: {
        Args: { p_end_date?: string; p_start_date?: string }
        Returns: {
          avg_subscriptions_per_user: number
          total_subscriptions: number
          unique_games_subscribed: number
          unique_users_subscribed: number
        }[]
      }
      get_support_statistics: {
        Args: { p_end_date?: string; p_start_date?: string }
        Returns: {
          avg_supports_per_user: number
          total_clicks: number
          unique_users: number
          users_who_supported: number
        }[]
      }
      get_team_statistics: {
        Args: { p_end_date?: string; p_start_date?: string }
        Returns: {
          ai_count: number
          completed_count: number
          games_count: number
          in_progress_count: number
          planned_count: number
          team_name: string
          total_downloads: number
          with_textures_count: number
          with_voice_count: number
        }[]
      }
      get_top_download_teams: {
        Args: { p_limit?: number; p_since: string }
        Returns: {
          downloads: number
          team: string
        }[]
      }
      get_top_playtime_games: {
        Args: { p_limit?: number; p_since: string }
        Returns: {
          game_name: string
          total_minutes: number
        }[]
      }
      get_translation_requests_raised: {
        Args: { p_public_only?: boolean }
        Returns: number
      }
      get_trending_games: {
        Args: { p_days?: number; p_limit?: number }
        Returns: {
          downloads: number
          game_id: string
        }[]
      }
      get_twitch_game_links: {
        Args: {
          p_cursor?: string
          p_limit: number
          p_missing: boolean
          p_search: string
        }
        Returns: Json
      }
      get_twitch_streams: { Args: { p_game_id?: string }; Returns: Json }
      get_uninstall_statistics: {
        Args: { p_end_date?: string; p_start_date?: string }
        Returns: {
          avg_uninstalls_per_user: number
          total_uninstalls: number
          unique_users_uninstalled: number
        }[]
      }
      impact_report_cron: { Args: { p_now?: string }; Returns: number }
      impact_report_drain_cron: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      impact_report_due_periods: {
        Args: { p_now: string }
        Returns: {
          period: Database["public"]["Enums"]["impact_report_frequency"]
          period_start: string
        }[]
      }
      impact_report_recipients: {
        Args: {
          p_period: Database["public"]["Enums"]["impact_report_frequency"]
          p_period_start: string
        }
        Returns: {
          user_id: string
        }[]
      }
      increment_game_downloads:
        | {
            Args: { p_game_id: string; p_user_identifier: string }
            Returns: undefined
          }
        | {
            Args: {
              p_game_id: string
              p_machine_id?: string
              p_user_identifier: string
            }
            Returns: undefined
          }
        | {
            Args: {
              p_game_id: string
              p_is_first_session?: boolean
              p_machine_id?: string
              p_user_identifier: string
            }
            Returns: undefined
          }
      ingest_ad_events: {
        Args: { p_events: Json; p_machine_hash: string }
        Returns: number
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_admin_or_moderator: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_game_owner: { Args: { gid: string }; Returns: boolean }
      is_kuli_game: { Args: { p_game_id: string }; Returns: boolean }
      is_moderator: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_possible_playtime: {
        Args: {
          p_minutes: number
          p_recorded_at: string
          p_user_identifier: string
        }
        Returns: boolean
      }
      is_verified_user: { Args: Record<PropertyKey, never>; Returns: boolean }
      list_watched_games: {
        Args: Record<PropertyKey, never>
        Returns: {
          auto_tech: boolean
          email_notifications: boolean
          game_id: string
          last_build_id: number
          name: string
          notification_prefs: Json
          notify_email: boolean
          notify_telegram: boolean
          owner_email: string
          owner_full_name: string
          owner_id: string
          slug: string
          status: Database["public"]["Enums"]["game_status"]
          steam_app_id: number
          telegram_chat_ids: number[]
          telegram_notifications: boolean
          unsubscribe_token: string
        }[]
      }
      mark_twitch_streams_failed: {
        Args: { p_error: string }
        Returns: undefined
      }
      mfa_satisfied: { Args: Record<PropertyKey, never>; Returns: boolean }
      normalize_search_text: { Args: { p_text: string }; Returns: string }
      parse_list_cursor: {
        Args: { p_cursor: string }
        Returns: Record<string, unknown>
      }
      period_game_downloads: {
        Args: { p_end_date?: string; p_start_date?: string }
        Returns: {
          game_id: string
          machines: number
        }[]
      }
      post_review: {
        Args: {
          p_app_version?: string
          p_arch?: string
          p_game_id: string
          p_id: string
          p_machine_id: string
          p_message: string
          p_os_version?: string
          p_platform?: string
          p_public?: boolean
          p_screenshot_paths?: string[]
          p_type: Database["public"]["Enums"]["feedback_type"]
        }
        Returns: Json
      }
      post_review_reply: {
        Args: {
          p_id: string
          p_machine_id: string
          p_parent_id: string
          p_review_id: string
          p_text: string
        }
        Returns: Json
      }
      prune_scan_slots: {
        Args: { p_slots: string[]; p_version_id: string }
        Returns: undefined
      }
      recount_game_downloads_30d: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      recount_game_reviews: {
        Args: { p_game_ids: string[] }
        Returns: undefined
      }
      remove_game_subscription: {
        Args: { p_game_id: string; p_user_identifier: string }
        Returns: undefined
      }
      replace_twitch_streams: { Args: { p_streams: Json }; Returns: number }
      resolve_review_alerts: { Args: { p_prefix: string }; Returns: string[] }
      review_cleanup_cron: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      review_entry_outcome: {
        Args: { p_id: string; p_machine_id: string; p_text?: string }
        Returns: Json
      }
      review_kind_table: { Args: { p_kind: string }; Returns: string }
      review_moderation_context: {
        Args: { p_id: string; p_kind: string }
        Returns: Json
      }
      review_outcome: {
        Args: {
          p_moderation: Database["public"]["Enums"]["review_moderation"]
          p_pending_text: string
        }
        Returns: string
      }
      review_thread_json: {
        Args: {
          p_machine_id: string
          p_root_id: string
          p_team: string
          p_viewer_name: string
          p_viewer_seed: string
        }
        Returns: Json
      }
      save_home_picks: {
        Args: { p_game_ids: string[]; p_title?: string; p_user: string }
        Returns: string
      }
      save_twitch_game_links: { Args: { p_links: Json }; Returns: number }
      scan_verdict_rank: { Args: { verdict: string }; Returns: number }
      search_game_ids: {
        Args: {
          p_hidden_only?: boolean
          p_limit?: number
          p_listed_only?: boolean
          p_owner_id?: string
          p_pending_only?: boolean
          p_query: string
          p_query_translit?: string
        }
        Returns: {
          id: string
          score: number
        }[]
      }
      search_steam_apps: {
        Args: { limit_val?: number; offset_val?: number; search_query: string }
        Returns: {
          app_id: number
          installdir: string
          name: string
        }[]
      }
      search_translation_request_ids: {
        Args: {
          p_limit?: number
          p_public?: boolean
          p_query: string
          p_query_translit?: string
          p_stage?: string
        }
        Returns: {
          id: string
          score: number
        }[]
      }
      send_review_event: {
        Args: { p_event: string; p_machine_id: string; p_payload: Json }
        Returns: undefined
      }
      set_game_hidden: {
        Args: {
          p_actor: string
          p_game_id: string
          p_hide: boolean
          p_reason?: string
          p_reason_code?: string
          p_reason_comment?: string
        }
        Returns: {
          game_name: string
          game_slug: string
          game_team: string
          was_hidden: boolean
        }[]
      }
      set_game_hide_reason: {
        Args: {
          p_actor: string
          p_game_id: string
          p_reason: string
          p_reason_code?: string
          p_reason_comment?: string
        }
        Returns: string
      }
      set_game_like: {
        Args: {
          p_game_id: string
          p_ip?: string
          p_liked: boolean
          p_machine_id: string
        }
        Returns: number
      }
      set_review_ban: {
        Args: {
          p_banned: boolean
          p_by?: string
          p_by_name?: string
          p_id: string
          p_kind: string
          p_reason?: Database["public"]["Enums"]["review_moderation_reason"]
        }
        Returns: Json
      }
      set_review_tg_message: {
        Args: {
          p_id: string
          p_kind: string
          p_message_id: number
          p_rev: number
        }
        Returns: boolean
      }
      set_translation_request_like: {
        Args: {
          p_ip_hash: string
          p_liked: boolean
          p_machine_id: string
          p_request_id: string
        }
        Returns: number
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      store_discount_lapsed: {
        Args: { p_ends_at: string; p_fetched_at: string }
        Returns: boolean
      }
      store_discount_lapses_at: {
        Args: { p_ends_at: string; p_fetched_at: string }
        Returns: string
      }
      submit_translation_request: {
        Args: {
          p_comment?: string
          p_cover_path?: string
          p_created_by?: string
          p_email?: string
          p_icon_path?: string
          p_id?: string
          p_name: string
          p_source: string
          p_steam_app_id?: number
          p_store_url?: string
        }
        Returns: {
          created: boolean
          id: string
          number: number
          status: string
        }[]
      }
      sweep_review_moderation_cron: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      sync_news_broadcasts: { Args: { p_entries: Json }; Returns: Json }
      sync_twitch_game_links: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      take_due_translation_stats_snapshot: {
        Args: { p_now?: string }
        Returns: number
      }
      take_impact_report_messages: {
        Args: { p_qty: number }
        Returns: {
          msg_id: number
          period: Database["public"]["Enums"]["impact_report_frequency"]
          period_start: string
          user_id: string
        }[]
      }
      take_paid_ad_slot: {
        Args: { p_game_id: string; p_ip_hash: string; p_limit: number }
        Returns: boolean
      }
      take_store_discount_batch: { Args: { p_limit: number }; Returns: Json }
      take_translation_request_slot: {
        Args: { p_ip_hash: string; p_limit: number }
        Returns: boolean
      }
      take_translation_stats_snapshot: {
        Args: { p_day: string }
        Returns: number
      }
      translation_rating: {
        Args: {
          p_ai: string
          p_downloads: number
          p_likes: number
          p_reviews: number
        }
        Returns: number
      }
      translation_request_link_key: { Args: { p_url: string }; Returns: string }
      translation_request_name_key: {
        Args: { p_name: string }
        Returns: string
      }
      translation_stats_due_day: { Args: { p_now: string }; Returns: string }
      twitch_game_key: {
        Args: { p_name: string; p_steam_app_id: number }
        Returns: string
      }
      twitch_snapshot_categories: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      upsert_ad_placement: {
        Args: {
          p_actor_email: string
          p_actor_id: string
          p_enabled: boolean
          p_placement: Database["public"]["Enums"]["banner_placement"]
          p_rollout_percent: number
          p_source_mode: string
          p_test_machine_ids: string[]
          p_type: Database["public"]["Enums"]["banner_type"]
        }
        Returns: {
          enabled: boolean
          placement: Database["public"]["Enums"]["banner_placement"]
          rollout_percent: number
          source_mode: string
          test_machine_ids: string[]
          type: Database["public"]["Enums"]["banner_type"]
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "ad_placements"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      validate_install_paths: { Args: { paths: Json }; Returns: boolean }
      watch_cron_failures: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
    Enums: {
      ad_pricing_model: "cpm" | "flat"
      ai_status: "edited" | "non-edited"
      banner_placement: "game_page" | "global" | "site_game_page"
      banner_type: "narrow" | "small_square" | "large_popup" | "wide"
      feedback_status: "new" | "in_progress" | "fixed" | "rejected"
      feedback_type: "feedback" | "error"
      game_status: "completed" | "in-progress" | "planned" | "tech-improvement"
      impact_report_frequency: "weekly" | "monthly" | "off"
      install_source:
        | "steam"
        | "gog"
        | "emulator"
        | "epic"
        | "rockstar"
        | "other"
        | "xbox"
        | "uplay"
        | "ea"
        | "battlenet"
      monetization_status:
        | "enabled"
        | "disabled"
        | "eligible"
        | "review_required"
      notification_type:
        | "news"
        | "feedback"
        | "ownership_revoked"
        | "ownership_granted"
        | "translation_edited"
        | "visibility_changed"
        | "download_milestone"
        | "subscriber_milestone"
        | "role_changed"
        | "game_update"
        | "workshop_update"
      review_ai_verdict: "publish" | "reject" | "uncertain" | "error"
      review_author_role: "player" | "author" | "moderator"
      review_moderation: "pending" | "published" | "removed"
      review_moderation_reason:
        | "spam"
        | "links"
        | "abuse"
        | "hate"
        | "personal_data"
        | "offtopic"
        | "propaganda"
        | "sexual"
        | "violence"
        | "self_harm"
        | "language"
        | "other"
      review_moderation_source: "ai" | "telegram" | "admin"
      translation_kind: "regular" | "workshop"
      user_role: "admin" | "moderator" | "translator" | "user"
    }
    CompositeTypes: {
      install_path_entry: {
        type: Database["public"]["Enums"]["install_source"] | null
        path: string | null
      }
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
    Enums: {
      ad_pricing_model: ["cpm", "flat"],
      ai_status: ["edited", "non-edited"],
      banner_placement: ["game_page", "global", "site_game_page"],
      banner_type: ["narrow", "small_square", "large_popup", "wide"],
      feedback_status: ["new", "in_progress", "fixed", "rejected"],
      feedback_type: ["feedback", "error"],
      game_status: ["completed", "in-progress", "planned", "tech-improvement"],
      impact_report_frequency: ["weekly", "monthly", "off"],
      install_source: [
        "steam",
        "gog",
        "emulator",
        "epic",
        "rockstar",
        "other",
        "xbox",
        "uplay",
        "ea",
        "battlenet",
      ],
      monetization_status: [
        "enabled",
        "disabled",
        "eligible",
        "review_required",
      ],
      notification_type: [
        "news",
        "feedback",
        "ownership_revoked",
        "ownership_granted",
        "translation_edited",
        "visibility_changed",
        "download_milestone",
        "subscriber_milestone",
        "role_changed",
        "game_update",
        "workshop_update",
      ],
      review_ai_verdict: ["publish", "reject", "uncertain", "error"],
      review_author_role: ["player", "author", "moderator"],
      review_moderation: ["pending", "published", "removed"],
      review_moderation_reason: [
        "spam",
        "links",
        "abuse",
        "hate",
        "personal_data",
        "offtopic",
        "propaganda",
        "sexual",
        "violence",
        "self_harm",
        "language",
        "other",
      ],
      review_moderation_source: ["ai", "telegram", "admin"],
      translation_kind: ["regular", "workshop"],
      user_role: ["admin", "moderator", "translator", "user"],
    },
  },
} as const
