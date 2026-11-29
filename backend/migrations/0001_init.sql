-- Creates the initial Apni Baat PostgreSQL schema.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS communities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('apartment_society', 'housing_group', 'village_community')),
  area text,
  creator_user_id uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id uuid NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('resident', 'coordinator', 'responder')),
  state text NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'disabled')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (community_id, user_id),
  UNIQUE (id, community_id)
);

CREATE TABLE IF NOT EXISTS invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id uuid NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
  code_hash text NOT NULL UNIQUE,
  role text NOT NULL CHECK (role IN ('resident', 'responder')),
  created_by uuid NOT NULL REFERENCES users(id),
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id uuid NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
  reporter_membership_id uuid NOT NULL,
  assigned_responder_membership_id uuid,
  category text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  location text NOT NULL,
  language text NOT NULL DEFAULT 'Hinglish',
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'acknowledged', 'in_progress', 'needs_info', 'resolved')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  FOREIGN KEY (reporter_membership_id, community_id) REFERENCES memberships(id, community_id),
  FOREIGN KEY (assigned_responder_membership_id, community_id) REFERENCES memberships(id, community_id)
);

CREATE TABLE IF NOT EXISTS issue_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  actor_membership_id uuid NOT NULL REFERENCES memberships(id),
  event_type text NOT NULL CHECK (event_type IN ('created', 'assignment_changed', 'status_changed', 'message_added')),
  message text,
  old_status text,
  new_status text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS memberships_user_idx ON memberships(user_id, state);
CREATE INDEX IF NOT EXISTS issues_community_status_idx ON issues(community_id, status, updated_at DESC);
CREATE INDEX IF NOT EXISTS issue_events_issue_time_idx ON issue_events(issue_id, created_at);
