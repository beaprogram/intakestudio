CREATE TABLE IF NOT EXISTS organizations (
    id uuid PRIMARY KEY, name text NOT NULL
);
CREATE TABLE IF NOT EXISTS members (
    id uuid PRIMARY KEY, org_id uuid NOT NULL REFERENCES organizations(id), name text NOT NULL,
    role text NOT NULL CHECK (role IN ('applicant','staff')), UNIQUE (id, org_id)
);
CREATE TABLE IF NOT EXISTS forms (
    id uuid PRIMARY KEY, org_id uuid NOT NULL REFERENCES organizations(id), title text NOT NULL, UNIQUE (id, org_id)
);
CREATE TABLE IF NOT EXISTS versions (
    id uuid PRIMARY KEY, form_id uuid NOT NULL, org_id uuid NOT NULL, number integer NOT NULL CHECK(number > 0),
    schema jsonb NOT NULL, published_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY(form_id,org_id) REFERENCES forms(id,org_id),
    UNIQUE(form_id,number), UNIQUE(id,org_id)
);
CREATE OR REPLACE FUNCTION refuse_version_edits() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'Published versions are immutable';
END;
$$;
DROP TRIGGER IF EXISTS immutable_version ON versions;
CREATE TRIGGER immutable_version BEFORE UPDATE OR DELETE ON versions
    FOR EACH ROW EXECUTE PROCEDURE refuse_version_edits();
CREATE TABLE IF NOT EXISTS drafts (
    id uuid PRIMARY KEY, org_id uuid NOT NULL, member_id uuid NOT NULL, version_id uuid NOT NULL,
    answers jsonb NOT NULL DEFAULT '{}'::jsonb, revision integer NOT NULL DEFAULT 1,
    created_at timestamptz NOT NULL DEFAULT now(), submitted_at timestamptz,
    FOREIGN KEY(member_id,org_id) REFERENCES members(id,org_id),
    FOREIGN KEY(version_id,org_id) REFERENCES versions(id,org_id)
);
CREATE INDEX IF NOT EXISTS access_drafts ON drafts(org_id,member_id,created_at DESC);
CREATE TABLE IF NOT EXISTS sessions (
    token_hash text PRIMARY KEY, member_id uuid NOT NULL REFERENCES members(id), expires_at timestamptz NOT NULL
);
