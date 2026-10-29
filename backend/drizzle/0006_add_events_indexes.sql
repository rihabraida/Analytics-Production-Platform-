CREATE INDEX IF NOT EXISTS "events_from_idx" ON "events" USING btree ("from");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "events_to_idx" ON "events" USING btree ("to");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "events_time_usage_idx" ON "events" USING btree ("time_usage");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "events_reason_idx" ON "events" USING btree ("reason");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "events_area_from_idx" ON "events" USING btree ("area_id","from");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "events_equipment_from_idx" ON "events" USING btree ("equipment_id","from");
