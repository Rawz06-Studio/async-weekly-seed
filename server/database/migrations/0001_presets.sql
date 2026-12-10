CREATE TABLE "presets" (
	"key" text PRIMARY KEY NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"color" text DEFAULT 'sky' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
INSERT INTO "presets" ("key", "description", "color") VALUES
  ('seed_s9', 'Standard Season 9 — the main competitive tournament ruleset. Fixed, well-balanced settings used as the reference format for the weekly async.', 'amber'),
  ('seed_tot', 'Tournament of Truth — the flagship tournament of the French-speaking OoTR community, with its own curated ruleset and competitive spirit.', 'purple'),
  ('seed_mixed', 'Mixed Pools — all entrances are randomised across the board, turning every seed into an unpredictable adventure where nothing is where you expect it.', 'emerald'),
  ('seed_rot', 'Rupee of Time — an RSL tournament where rupees are in the spotlight.', 'cyan'),
  ('seed_rsl', 'Random Settings League — each seed rolls a random combination of settings, keeping every run fresh.', 'red'),
  ('seed_franco_easy', 'Francophone Tournament (Easy) — the French-speaking community tournament preset on easy difficulty, with randomly drawn options applied to each seed.', 'teal'),
  ('seed_franco_hard', 'Francophone Tournament (Hard) — the French-speaking community tournament preset on hard difficulty, with randomly drawn options applied to each seed.', 'orange')
ON CONFLICT ("key") DO NOTHING;
