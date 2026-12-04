// src/lib/database.types.ts
// Hand-written to match supabase/migrations. Regenerate with:
//   npx supabase gen types typescript --project-id <id> > src/lib/database.types.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type MemberRole = 'owner' | 'admin' | 'moderator' | 'member';

export type LifecycleStage =
  | 'lead'
  | 'follower'
  | 'member'
  | 'active_member'
  | 'customer'
  | 'client'
  | 'team';

export type ContactSource = 'manual' | 'join_form' | 'import';

export type LinkType =
  | 'telegram'
  | 'whatsapp'
  | 'slack'
  | 'facebook'
  | 'skool'
  | 'youtube'
  | 'website'
  | 'email'
  | 'form';

export type LinkScope = 'local' | 'national' | 'international';

export type LinkStatus = 'pending' | 'approved' | 'rejected';

export type EventMode = 'online' | 'offline' | 'hybrid';

type CommunityLinkRow = {
  id: string;
  community_id: string;
  type: LinkType;
  title: string;
  url: string;
  scope: LinkScope;
  country_code: string | null;
  city: string | null;
  lat: number | null;
  lng: number | null;
  status: LinkStatus;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  submitted_by: string | null;
  created_at: string;
  updated_at: string;
};

type CommunityRow = {
  id: string;
  parent_id: string | null;
  owner_id: string;
  slug: string;
  name: string;
  description: string | null;
  is_public: boolean;
  created_at: string;
};

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '13.0.5';
  };
  public: {
    Tables: {
      communities: {
        Row: CommunityRow;
        Insert: {
          id?: string;
          parent_id?: string | null;
          owner_id: string;
          slug: string;
          name: string;
          description?: string | null;
          is_public?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          parent_id?: string | null;
          owner_id?: string;
          slug?: string;
          name?: string;
          description?: string | null;
          is_public?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'communities_parent_id_fkey';
            columns: ['parent_id'];
            isOneToOne: false;
            referencedRelation: 'communities';
            referencedColumns: ['id'];
          },
        ];
      };
      community_members: {
        Row: {
          community_id: string;
          user_id: string;
          role: MemberRole;
          joined_at: string;
        };
        Insert: {
          community_id: string;
          user_id: string;
          role?: MemberRole;
          joined_at?: string;
        };
        Update: {
          community_id?: string;
          user_id?: string;
          role?: MemberRole;
          joined_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'community_members_community_id_fkey';
            columns: ['community_id'];
            isOneToOne: false;
            referencedRelation: 'communities';
            referencedColumns: ['id'];
          },
        ];
      };
      contacts: {
        Row: {
          id: string;
          community_id: string;
          user_id: string | null;
          full_name: string;
          email: string | null;
          phone: string | null;
          stage: LifecycleStage;
          tags: string[];
          source: ContactSource;
          consent_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          community_id: string;
          user_id?: string | null;
          full_name: string;
          email?: string | null;
          phone?: string | null;
          stage?: LifecycleStage;
          tags?: string[];
          source?: ContactSource;
          consent_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          community_id?: string;
          user_id?: string | null;
          full_name?: string;
          email?: string | null;
          phone?: string | null;
          stage?: LifecycleStage;
          tags?: string[];
          source?: ContactSource;
          consent_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'contacts_community_id_fkey';
            columns: ['community_id'];
            isOneToOne: false;
            referencedRelation: 'communities';
            referencedColumns: ['id'];
          },
        ];
      };
      xp_events: {
        Row: {
          id: number;
          community_id: string;
          user_id: string;
          action: string;
          points: number;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'xp_events_community_id_fkey';
            columns: ['community_id'];
            isOneToOne: false;
            referencedRelation: 'communities';
            referencedColumns: ['id'];
          },
        ];
      };
      community_links: {
        Row: CommunityLinkRow;
        Insert: {
          id?: string;
          community_id: string;
          type: LinkType;
          title: string;
          url: string;
          scope?: LinkScope;
          country_code?: string | null;
          city?: string | null;
          lat?: number | null;
          lng?: number | null;
        };
        Update: {
          type?: LinkType;
          title?: string;
          url?: string;
          scope?: LinkScope;
          country_code?: string | null;
          city?: string | null;
          lat?: number | null;
          lng?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'community_links_community_id_fkey';
            columns: ['community_id'];
            isOneToOne: false;
            referencedRelation: 'communities';
            referencedColumns: ['id'];
          },
        ];
      };
      link_clicks_daily: {
        Row: { link_id: string; day: string; clicks: number };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'link_clicks_daily_link_id_fkey';
            columns: ['link_id'];
            isOneToOne: false;
            referencedRelation: 'community_links';
            referencedColumns: ['id'];
          },
        ];
      };
      platform_admins: {
        Row: { user_id: string; created_at: string };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      events: {
        Row: {
          id: string;
          community_id: string;
          title: string;
          description: string | null;
          starts_at: string;
          mode: EventMode;
          location: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          community_id: string;
          title: string;
          description?: string | null;
          starts_at: string;
          mode?: EventMode;
          location?: string | null;
        };
        Update: {
          title?: string;
          description?: string | null;
          starts_at?: string;
          mode?: EventMode;
          location?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'events_community_id_fkey';
            columns: ['community_id'];
            isOneToOne: false;
            referencedRelation: 'communities';
            referencedColumns: ['id'];
          },
        ];
      };
      event_attendance: {
        Row: { event_id: string; contact_id: string; checked_in_at: string };
        Insert: { event_id: string; contact_id: string; checked_in_at?: string };
        Update: { checked_in_at?: string };
        Relationships: [
          {
            foreignKeyName: 'event_attendance_event_id_fkey';
            columns: ['event_id'];
            isOneToOne: false;
            referencedRelation: 'events';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'event_attendance_contact_id_fkey';
            columns: ['contact_id'];
            isOneToOne: false;
            referencedRelation: 'contacts';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      create_community: {
        Args: { p_name: string; p_slug: string; p_description?: string | null };
        Returns: CommunityRow;
      };
      submit_join_request: {
        Args: {
          p_slug: string;
          p_full_name: string;
          p_email: string;
          p_phone: string | null;
          p_consent: boolean;
          p_source?: string | null;
        };
        Returns: boolean;
      };
      community_xp: {
        Args: { p_community: string };
        Returns: number;
      };
      community_streak: {
        Args: { p_community: string };
        Returns: number;
      };
      is_platform_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      review_link: {
        Args: { p_link: string; p_status: LinkStatus; p_note?: string | null };
        Returns: CommunityLinkRow;
      };
      resolve_link: {
        Args: { p_link: string };
        Returns: string | null;
      };
      admin_overview: {
        Args: Record<string, never>;
        Returns: Json;
      };
      admin_communities: {
        Args: { p_limit?: number };
        Returns: {
          id: string;
          slug: string;
          name: string;
          is_public: boolean;
          created_at: string;
          owner_email: string | null;
          members: number;
          contacts: number;
          events: number;
          links_approved: number;
          links_pending: number;
          xp: number;
        }[];
      };
      admin_set_community_visibility: {
        Args: { p_community: string; p_public: boolean };
        Returns: undefined;
      };
    };
    Enums: {
      member_role: MemberRole;
      lifecycle_stage: LifecycleStage;
      link_type: LinkType;
      link_scope: LinkScope;
      link_status: LinkStatus;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
