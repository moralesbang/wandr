CREATE TABLE "photo_deletions" (
	"photo_id" uuid PRIMARY KEY NOT NULL,
	"claimable_until" timestamp with time zone
);
