ALTER TABLE "meetings" ADD COLUMN "waveform" jsonb;--> statement-breakpoint
-- Summaries changed shape (topics with timestamps, always in English). The
-- old ones can't be shown, so they're cleared and marked failed: the host's
-- "Try again" writes a new one from the stored recording.
UPDATE "meetings" SET "summary" = NULL, "status" = 'failed' WHERE "summary" IS NOT NULL;
