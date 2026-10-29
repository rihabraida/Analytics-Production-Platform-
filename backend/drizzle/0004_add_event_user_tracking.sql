ALTER TABLE "events" ADD COLUMN "area_name" varchar(255) NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "equipment_name" varchar(255);--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "created_by" integer REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
UPDATE "events" SET "area_name" = COALESCE((SELECT "name" FROM "areas" WHERE "areas"."id" = "events"."area_id"), '');--> statement-breakpoint
UPDATE "events" SET "equipment_name" = (SELECT "name" FROM "equipment" WHERE "equipment"."id" = "events"."equipment_id") WHERE "equipment_id" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "events" ALTER COLUMN "area_name" DROP DEFAULT;--> statement-breakpoint
