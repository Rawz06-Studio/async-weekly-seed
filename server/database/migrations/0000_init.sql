CREATE TABLE "leaderboards" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"preset_weights" jsonb NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "preset_queue" (
	"id" serial PRIMARY KEY NOT NULL,
	"leaderboard_id" integer NOT NULL,
	"preset" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scores" (
	"id" serial PRIMARY KEY NOT NULL,
	"seed_id" integer NOT NULL,
	"discord_id" text NOT NULL,
	"player_name" text NOT NULL,
	"avatar_url" text,
	"time" integer,
	"comment" text,
	"vod_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "seeds" (
	"id" serial PRIMARY KEY NOT NULL,
	"leaderboard_id" integer NOT NULL,
	"seed_url" text NOT NULL,
	"preset" text NOT NULL,
	"version" text NOT NULL,
	"settings" jsonb,
	"franco_options" jsonb,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "preset_queue" ADD CONSTRAINT "preset_queue_leaderboard_id_leaderboards_id_fk" FOREIGN KEY ("leaderboard_id") REFERENCES "public"."leaderboards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scores" ADD CONSTRAINT "scores_seed_id_seeds_id_fk" FOREIGN KEY ("seed_id") REFERENCES "public"."seeds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seeds" ADD CONSTRAINT "seeds_leaderboard_id_leaderboards_id_fk" FOREIGN KEY ("leaderboard_id") REFERENCES "public"."leaderboards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "preset_queue_leaderboard_idx" ON "preset_queue" USING btree ("leaderboard_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "scores_one_per_player" ON "scores" USING btree ("seed_id","discord_id");--> statement-breakpoint
CREATE INDEX "seeds_leaderboard_idx" ON "seeds" USING btree ("leaderboard_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "seeds_one_active_per_leaderboard" ON "seeds" USING btree ("leaderboard_id") WHERE "seeds"."is_active";