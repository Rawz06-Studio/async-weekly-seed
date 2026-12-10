ALTER TABLE "presets" ADD COLUMN "api_path" text DEFAULT '' NOT NULL;--> statement-breakpoint
UPDATE "presets" SET "api_path" = '/api/seed/' || upper(substr("key", 6)) WHERE "api_path" = '';
