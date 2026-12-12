DROP INDEX "meetings_organization_id_created_at_index";--> statement-breakpoint
CREATE INDEX "meetings_organization_id_id_index" ON "meetings" USING btree ("organization_id","id" DESC NULLS LAST);