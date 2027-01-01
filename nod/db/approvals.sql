-- Mana Community Nod by n8n — Production Trust Check Approval Queue Schema (PostgreSQL)
-- Use this table in the Spring Boot backend proxy for multi-instance deployments
-- and immutable Human-in-the-Loop audit trails.

CREATE TABLE IF NOT EXISTS nod_trust_check_approvals (
    id                VARCHAR(64) PRIMARY KEY,
    status            VARCHAR(16) NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')),
    action_key        VARCHAR(160) NOT NULL,
    summary           TEXT NOT NULL,
    risk_level        VARCHAR(16) NOT NULL CHECK (risk_level IN ('LOW', 'MEDIUM', 'HIGH')),
    reasons_json      JSONB NOT NULL DEFAULT '[]'::jsonb,
    checklist_json    JSONB NOT NULL DEFAULT '[]'::jsonb,
    surface           VARCHAR(16) CHECK (surface IN ('web', 'mobile')),
    app_id            VARCHAR(64),
    workflow_slug     VARCHAR(160),
    payload_json      JSONB NOT NULL DEFAULT '{}'::jsonb,
    requested_by      VARCHAR(160) NOT NULL,
    community_id      BIGINT,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at       TIMESTAMPTZ,
    resolved_by       VARCHAR(160),
    resolution_note   TEXT
);

CREATE INDEX IF NOT EXISTS idx_nod_approvals_status_created
    ON nod_trust_check_approvals (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_nod_approvals_surface_app
    ON nod_trust_check_approvals (surface, app_id, status);

CREATE INDEX IF NOT EXISTS idx_nod_approvals_community
    ON nod_trust_check_approvals (community_id, status);
