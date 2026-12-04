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
  | 'form'
  | 'phone'
  | 'instagram'
  | 'x'
  | 'linkedin'
  | 'discord'
  | 'tiktok';

export type SizeTier = 2 | 4 | 8 | 16 | 32 | 64 | 128 | 256 | 512 | 1024;
export type PostKind = 'text' | 'image' | 'video';
export type ReportCategory =
  | 'para_bagis'
  | 'taciz'
  | 'irkcilik_nefret'
  | 'zorbalik'
  | 'dolandiricilik'
  | 'cocuk_guvenligi'
  | 'sahte_hesap'
  | 'spam'
  | 'diger';
export type ReportStatus = 'open' | 'reviewing' | 'resolved' | 'rejected';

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
  cover_url: string | null;
  about: string | null;
  verified: boolean;
  verified_at: string | null;
  is_official: boolean;
  size_tier: SizeTier | null;
  waiver_text: string | null;
  consent_text: string | null;
  approval_status: ApprovalStatus;
  scope: LinkScope | null;
  approved_at: string | null;
  rejection_reason: string | null;
  country_code: string | null;
  city: string | null;
  lat: number | null;
  lng: number | null;
};

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export type NotificationRow = {
  id: string;
  user_id: string;
  kind: string;
  title: string;
  body: string | null;
  href: string | null;
  community_id: string | null;
  read_at: string | null;
  created_at: string;
};

type CommunityPostRow = {
  id: string;
  community_id: string;
  kind: PostKind;
  title: string | null;
  body: string | null;
  media_url: string | null;
  status: 'published' | 'hidden';
  created_by: string | null;
  created_at: string;
};

type NavItemRow = {
  id: string;
  group_label: string;
  title: string;
  description: string | null;
  href: string;
  icon: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
};

type ReportRow = {
  id: string;
  community_id: string | null;
  post_id: string | null;
  link_id: string | null;
  category: ReportCategory;
  description: string;
  contact_email: string | null;
  reporter_id: string | null;
  status: ReportStatus;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
};

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '13.0.5';
  };
  public: {
    Tables: {
      ads: {
        Row: AdRow;
        Insert: {
          slot: AdSlotId;
          label?: AdLabel;
          title: string;
          body?: string | null;
          image_url?: string | null;
          target_url: string;
          is_active?: boolean;
          starts_at?: string;
          ends_at?: string | null;
          sort_order?: number;
        };
        Update: Partial<Omit<AdRow, 'id' | 'created_at' | 'created_by'>>;
        Relationships: [];
      };
      platform_posts: {
        Row: PlatformPostRow;
        Insert: {
          title: string;
          body?: string | null;
          image_url?: string | null;
          link_url?: string | null;
          pinned?: boolean;
          status?: 'published' | 'hidden';
        };
        Update: Partial<Omit<PlatformPostRow, 'id' | 'created_at' | 'created_by'>>;
        Relationships: [];
      };
      user_accounts: {
        Row: UserAccountRow;
        Insert: never;
        Update: { display_name?: string | null };
        Relationships: [];
      };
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
          name?: string;
          description?: string | null;
          is_public?: boolean;
          cover_url?: string | null;
          about?: string | null;
          size_tier?: SizeTier | null;
          waiver_text?: string | null;
          consent_text?: string | null;
          country_code?: string | null;
          city?: string | null;
          lat?: number | null;
          lng?: number | null;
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
          waiver_accepted_at: string | null;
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
      community_posts: {
        Row: CommunityPostRow;
        Insert: {
          community_id: string;
          kind: PostKind;
          title?: string | null;
          body?: string | null;
          media_url?: string | null;
          created_by: string;
        };
        Update: { status?: 'published' | 'hidden'; title?: string | null; body?: string | null };
        Relationships: [
          {
            foreignKeyName: 'community_posts_community_id_fkey';
            columns: ['community_id'];
            isOneToOne: false;
            referencedRelation: 'communities';
            referencedColumns: ['id'];
          },
        ];
      };
      notifications: {
        Row: NotificationRow;
        Insert: never;
        Update: { read_at?: string | null };
        Relationships: [];
      };
      nav_items: {
        Row: NavItemRow;
        Insert: {
          group_label: string;
          title: string;
          description?: string | null;
          href: string;
          icon?: string | null;
          image_url?: string | null;
          sort_order?: number;
          is_active?: boolean;
        };
        Update: {
          group_label?: string;
          title?: string;
          description?: string | null;
          href?: string;
          icon?: string | null;
          image_url?: string | null;
          sort_order?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      reports: {
        Row: ReportRow;
        Insert: never;
        Update: { status?: ReportStatus; admin_note?: string | null; updated_at?: string };
        Relationships: [
          {
            foreignKeyName: 'reports_community_id_fkey';
            columns: ['community_id'];
            isOneToOne: false;
            referencedRelation: 'communities';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      admin_members: {
        Args: { p_search?: string | null; p_limit?: number; p_offset?: number };
        Returns: AdminMemberRow[];
      };
      admin_member: { Args: { p_user: string }; Returns: AdminMemberRow[] };
      admin_member_communities: { Args: { p_user: string }; Returns: AdminMemberCommunityRow[] };
      admin_update_member: {
        Args: { p_user: string; p_display_name: string | null; p_username: string | null };
        Returns: undefined;
      };
      admin_set_member_suspended: {
        Args: { p_user: string; p_suspended: boolean; p_reason?: string | null };
        Returns: undefined;
      };
      admin_set_platform_admin: { Args: { p_user: string; p_is_admin: boolean }; Returns: undefined };
      admin_set_community_role: {
        Args: { p_community: string; p_user: string; p_role: MemberRole };
        Returns: undefined;
      };
      username_available: { Args: { p_username: string }; Returns: boolean };
      set_username: { Args: { p_username: string }; Returns: string };
      resolve_login_email: { Args: { p_identifier: string; p_secret: string }; Returns: string | null };
      my_account_suspended: { Args: Record<string, never>; Returns: boolean };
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
          p_waiver?: boolean;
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
          verified: boolean;
          is_official: boolean;
          size_tier: number | null;
          approval_status: ApprovalStatus;
          city: string | null;
          created_at: string;
          owner_email: string | null;
          members: number;
          contacts: number;
          events: number;
          links_approved: number;
          links_pending: number;
          posts: number;
          open_reports: number;
          xp: number;
        }[];
      };
      admin_set_community_approval: {
        Args: { p_community: string; p_status: ApprovalStatus; p_reason?: string | null };
        Returns: undefined;
      };
      community_teaser: {
        Args: { p_slug: string };
        Returns: { name: string; description: string | null; cover_url: string | null }[];
      };
      mark_notifications_read: {
        Args: { p_ids?: string[] | null };
        Returns: number;
      };
      admin_set_community_verified: {
        Args: { p_community: string; p_verified: boolean };
        Returns: undefined;
      };
      admin_create_listing: {
        Args: { p_name: string; p_slug: string; p_description?: string | null };
        Returns: CommunityRow;
      };
      admin_posts: {
        Args: { p_status?: string | null; p_limit?: number };
        Returns: {
          id: string;
          community_slug: string;
          community_name: string;
          kind: PostKind;
          title: string | null;
          body: string | null;
          media_url: string | null;
          status: 'published' | 'hidden';
          created_at: string;
          author_email: string | null;
        }[];
      };
      join_community: {
        Args: { p_slug: string; p_waiver?: boolean };
        Returns: string;
      };
      leave_community: {
        Args: { p_slug: string };
        Returns: undefined;
      };
      submit_report: {
        Args: { p_category: ReportCategory; p_description: string; p_community_slug?: string | null; p_contact_email?: string | null };
        Returns: boolean;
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

export type UserAccountRow = {
  user_id: string;
  username: string | null;
  display_name: string | null;
  suspended_at: string | null;
  suspended_reason: string | null;
  created_at: string;
  updated_at: string;
};

export type AdminMemberRow = {
  user_id: string;
  email: string;
  username: string | null;
  display_name: string | null;
  created_at: string;
  suspended_at: string | null;
  suspended_reason: string | null;
  is_admin: boolean;
  owned_communities: number;
  memberships: number;
  total_count: number;
};

export type AdminMemberCommunityRow = {
  community_id: string;
  slug: string;
  name: string;
  role: MemberRole;
  joined_at: string;
};

export type AdSlotId =
  | 'header' | 'sidebar' | 'feed' | 'list_top' | 'list_bottom'
  | 'content_top' | 'content_bottom' | 'footer' | 'popup';
export type AdLabel = 'sponsor' | 'destekci';

export type AdRow = {
  id: string;
  slot: AdSlotId;
  label: AdLabel;
  title: string;
  body: string | null;
  image_url: string | null;
  target_url: string;
  is_active: boolean;
  starts_at: string;
  ends_at: string | null;
  sort_order: number;
  created_by: string | null;
  created_at: string;
};

export type PlatformPostRow = {
  id: string;
  title: string;
  body: string | null;
  image_url: string | null;
  link_url: string | null;
  pinned: boolean;
  status: 'published' | 'hidden';
  created_by: string | null;
  created_at: string;
};
