CREATE TYPE "public"."shift_period" AS ENUM('DAY', 'NIGHT');--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "stock_entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"reading_date" date NOT NULL,
	"reading_time" varchar(5) NOT NULL,
	"readings" jsonb NOT NULL,
	"created_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);--> statement-breakpoint

DO $$ BEGIN
 ALTER TABLE "stock_entries" ADD CONSTRAINT "stock_entries_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "stock_entries_date_idx" ON "stock_entries" USING btree ("reading_date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "stock_entries_date_time_idx" ON "stock_entries" USING btree ("reading_date","reading_time");--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "shift_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"shift_date" date NOT NULL,
	"period" "shift_period" NOT NULL,
	"area_id" integer NOT NULL,
	"start_at" timestamp NOT NULL,
	"end_at" timestamp NOT NULL,
	"notes" varchar(2000) DEFAULT '' NOT NULL,
	"instructions" varchar(2000) DEFAULT '' NOT NULL,
	"created_by" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);--> statement-breakpoint

DO $$ BEGIN
 ALTER TABLE "shift_logs" ADD CONSTRAINT "shift_logs_area_id_areas_id_fk" FOREIGN KEY ("area_id") REFERENCES "public"."areas"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint

DO $$ BEGIN
 ALTER TABLE "shift_logs" ADD CONSTRAINT "shift_logs_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "shift_logs_date_idx" ON "shift_logs" USING btree ("shift_date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "shift_logs_start_idx" ON "shift_logs" USING btree ("start_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "shift_logs_area_date_idx" ON "shift_logs" USING btree ("area_id","shift_date");
