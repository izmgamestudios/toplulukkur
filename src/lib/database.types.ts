// src/lib/database.types.ts
// Hand-written to match supabase/migrations. Regenerate with:
//   npx supabase gen types typescript --project-id <id> > src/lib/database.types.ts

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
        };
        Returns: boolean;
      };
      community_xp: {
        Args: { p_community: string };
        Returns: number;
      };
    };
    Enums: {
      member_role: MemberRole;
      lifecycle_stage: LifecycleStage;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
