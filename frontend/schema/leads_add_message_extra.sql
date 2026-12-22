-- Run if your leads table was created before message/extra were added:
-- wrangler d1 execute jersey-girls-leads --remote --file=frontend/schema/leads_add_message_extra.sql

ALTER TABLE leads ADD COLUMN message TEXT;
ALTER TABLE leads ADD COLUMN extra TEXT;
