-- Records when a resident confirms that a resolved issue is really fixed.
ALTER TABLE issues ADD COLUMN IF NOT EXISTS confirmed_at timestamptz;

-- Keep every event type here because all migrations run again at each start.
ALTER TABLE issue_events DROP CONSTRAINT IF EXISTS issue_events_event_type_check;
ALTER TABLE issue_events ADD CONSTRAINT issue_events_event_type_check CHECK (
  event_type IN (
    'created', 'assignment_changed', 'status_changed', 'message_added', 'priority_changed', 'report_joined',
    'resident_confirmed'
  )
);
