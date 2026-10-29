CREATE TABLE IF NOT EXISTS "quality_entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"reading_date" date NOT NULL,
	"raw_feed" jsonb NOT NULL,
	"final_product" jsonb NOT NULL,
	"expected_final" jsonb NOT NULL,
	"gain_bpl" varchar(16) DEFAULT '' NOT NULL,
	"notes" varchar(1000) DEFAULT '' NOT NULL,
	"created_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);--> statement-breakpoint

DO $$ BEGIN
 ALTER TABLE "quality_entries" ADD CONSTRAINT "quality_entries_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "quality_entries_date_unique" ON "quality_entries" USING btree ("reading_date");--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "reagent_entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"reading_date" date NOT NULL,
	"dosages" jsonb NOT NULL,
	"notes" varchar(1000) DEFAULT '' NOT NULL,
	"created_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);--> statement-breakpoint

DO $$ BEGIN
 ALTER TABLE "reagent_entries" ADD CONSTRAINT "reagent_entries_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "reagent_entries_date_unique" ON "reagent_entries" USING btree ("reading_date");
