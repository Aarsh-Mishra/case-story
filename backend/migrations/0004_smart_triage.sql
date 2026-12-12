-- Adds issue priority, due times, shared reports, and responder specialties.
ALTER TABLE issues ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'normal'
  CHECK (priority IN ('normal', 'urgent', 'emergency'));
ALTER TABLE issues ADD COLUMN IF NOT EXISTS priority_reason text;
ALTER TABLE issues ADD COLUMN IF NOT EXISTS due_at timestamptz NOT NULL DEFAULT now() + interval '72 hours';

-- A specialty uses the same keys as an issue category.
ALTER TABLE memberships ADD COLUMN IF NOT EXISTS specialty text;
ALTER TABLE invitations ADD COLUMN IF NOT EXISTS specialty text;

-- Residents who report the same problem follow one shared issue.
CREATE TABLE IF NOT EXISTS issue_followers (
  issue_id uuid NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  membership_id uuid NOT NULL REFERENCES memberships(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (issue_id, membership_id)
);

ALTER TABLE issue_events DROP CONSTRAINT IF EXISTS issue_events_event_type_check;
ALTER TABLE issue_events ADD CONSTRAINT issue_events_event_type_check CHECK (
  event_type IN ('created', 'assignment_changed', 'status_changed', 'message_added', 'priority_changed', 'report_joined')
);
