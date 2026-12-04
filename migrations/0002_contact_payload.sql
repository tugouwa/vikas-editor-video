-- Contact messages carry the page they were sent from and the visitor's
-- fields as one payload, so the owner's inbox tooling can read them.
ALTER TABLE shipsite_contact_messages ADD COLUMN path TEXT;
ALTER TABLE shipsite_contact_messages ADD COLUMN payload TEXT;
