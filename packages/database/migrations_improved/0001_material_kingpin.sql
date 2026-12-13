ALTER TABLE "conversation_participants" ADD COLUMN "role" "match_participant_role" NOT NULL;
--> statement-breakpoint
ALTER TABLE "application_images" ADD COLUMN "is_public" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
INSERT INTO storage.buckets (id, name, public)
VALUES ('seekly-images', 'seekly-images', false)
ON CONFLICT (id) DO UPDATE
SET name = excluded.name,
    public = false;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION seekly_validate_match()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  lost_type application_type;
  found_type application_type;
BEGIN
  IF NEW.lost_application_id = NEW.found_application_id THEN
    RAISE EXCEPTION 'A lost and found application must be different';
  END IF;

  SELECT type INTO lost_type
  FROM applications
  WHERE id = NEW.lost_application_id;

  SELECT type INTO found_type
  FROM applications
  WHERE id = NEW.found_application_id;

  IF lost_type IS NULL OR found_type IS NULL THEN
    RAISE EXCEPTION 'Matched applications must exist';
  END IF;

  IF lost_type <> 'lost' THEN
    RAISE EXCEPTION 'lost_application_id must reference a lost application';
  END IF;

  IF found_type <> 'found' THEN
    RAISE EXCEPTION 'found_application_id must reference a found application';
  END IF;

  RETURN NEW;
END;
$$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS seekly_validate_match_trigger ON matches;
--> statement-breakpoint
CREATE TRIGGER seekly_validate_match_trigger
BEFORE INSERT OR UPDATE OF lost_application_id, found_application_id
ON matches
FOR EACH ROW EXECUTE FUNCTION seekly_validate_match();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION seekly_validate_conversation_participant()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  lost_user_id text;
  found_user_id text;
BEGIN
  SELECT la.user_id, fa.user_id
  INTO lost_user_id, found_user_id
  FROM conversations c
  JOIN matches m ON m.id = c.match_id
  JOIN applications la ON la.id = m.lost_application_id
  JOIN applications fa ON fa.id = m.found_application_id
  WHERE c.id = NEW.conversation_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Conversation match must exist';
  END IF;

  IF NEW.role = 'lost_owner' AND NEW.user_id <> lost_user_id THEN
    RAISE EXCEPTION 'Lost owner participant is not authorized';
  END IF;

  IF NEW.role = 'found_owner' AND NEW.user_id <> found_user_id THEN
    RAISE EXCEPTION 'Found owner participant is not authorized';
  END IF;

  IF lost_user_id = found_user_id THEN
    RAISE EXCEPTION 'Match participants must be separate users';
  END IF;

  RETURN NEW;
END;
$$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS seekly_validate_conversation_participant_trigger ON conversation_participants;
--> statement-breakpoint
CREATE TRIGGER seekly_validate_conversation_participant_trigger
BEFORE INSERT OR UPDATE OF conversation_id, user_id, role
ON conversation_participants
FOR EACH ROW EXECUTE FUNCTION seekly_validate_conversation_participant();
--> statement-breakpoint
CREATE OR REPLACE VIEW seekly_public_applications AS
SELECT
  a.id,
  a.public_id,
  a.type,
  a.item_name,
  a.description,
  c.name AS category,
  a.public_location_name AS location_name,
  a.event_date,
  a.created_at,
  (
    SELECT ai.storage_path
    FROM application_images ai
    WHERE ai.application_id = a.id
      AND ai.is_public = true
    ORDER BY ai.created_at ASC
    LIMIT 1
  ) AS public_reference_image_path
FROM applications a
LEFT JOIN categories c ON c.id = a.category_id
WHERE a.status = 'approved';
--> statement-breakpoint
REVOKE ALL ON seekly_public_applications FROM PUBLIC;
REVOKE ALL ON seekly_public_applications FROM anon;
REVOKE ALL ON seekly_public_applications FROM authenticated;
GRANT SELECT ON seekly_public_applications TO service_role;
--> statement-breakpoint
DROP FUNCTION IF EXISTS seekly_request_user_id();
DROP FUNCTION IF EXISTS seekly_is_admin();
DROP FUNCTION IF EXISTS seekly_is_conversation_participant(uuid);
--> statement-breakpoint
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE "user" ENABLE ROW LEVEL SECURITY;
ALTER TABLE session ENABLE ROW LEVEL SECURITY;
ALTER TABLE account ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE fraud_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE fraud_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_audit_logs ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
DROP POLICY IF EXISTS applications_public_read ON applications;
DROP POLICY IF EXISTS applications_owner_write ON applications;
DROP POLICY IF EXISTS user_own_access ON "user";
DROP POLICY IF EXISTS session_own_access ON session;
DROP POLICY IF EXISTS account_own_access ON account;
DROP POLICY IF EXISTS application_images_read ON application_images;
DROP POLICY IF EXISTS application_images_owner_write ON application_images;
DROP POLICY IF EXISTS application_history_owner_read ON application_status_history;
DROP POLICY IF EXISTS matches_participant_read ON matches;
DROP POLICY IF EXISTS matches_owner_write ON matches;
DROP POLICY IF EXISTS conversations_participant_read ON conversations;
DROP POLICY IF EXISTS conversation_participants_access ON conversation_participants;
DROP POLICY IF EXISTS messages_participant_access ON messages;
DROP POLICY IF EXISTS notifications_owner ON notifications;
DROP POLICY IF EXISTS profiles_owner ON profiles;
DROP POLICY IF EXISTS reports_owner ON reports;
DROP POLICY IF EXISTS fraud_admin_only ON fraud_flags;
DROP POLICY IF EXISTS fraud_evidence_admin_only ON fraud_evidence;
DROP POLICY IF EXISTS admin_audit_admin_only ON admin_audit_logs;
DROP POLICY IF EXISTS match_history_participant_read ON match_history;
DROP POLICY IF EXISTS seekly_images_insert ON storage.objects;
DROP POLICY IF EXISTS seekly_images_select ON storage.objects;
DROP POLICY IF EXISTS seekly_images_update ON storage.objects;
DROP POLICY IF EXISTS seekly_images_delete ON storage.objects;
