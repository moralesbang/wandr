CREATE FUNCTION schedule_photo_deletion() RETURNS trigger AS $$
BEGIN
	INSERT INTO photo_deletions (photo_id) VALUES (OLD.photo_id) ON CONFLICT DO NOTHING;
	RETURN NULL;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER finds_photo_deleted
AFTER DELETE ON finds
FOR EACH ROW WHEN (OLD.photo_id IS NOT NULL)
EXECUTE FUNCTION schedule_photo_deletion();
--> statement-breakpoint
CREATE TRIGGER finds_photo_replaced
AFTER UPDATE OF photo_id ON finds
FOR EACH ROW WHEN (OLD.photo_id IS NOT NULL AND OLD.photo_id IS DISTINCT FROM NEW.photo_id)
EXECUTE FUNCTION schedule_photo_deletion();
