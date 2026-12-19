CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE candidates (
    id                  UUID PRIMARY KEY,
    first_name          VARCHAR(100) NOT NULL,
    last_name           VARCHAR(100) NOT NULL,
    email               VARCHAR(254) NOT NULL,
    phone               VARCHAR(30),
    current_title       VARCHAR(150),
    current_company     VARCHAR(150),
    location            VARCHAR(150),
    years_of_experience INTEGER      NOT NULL DEFAULT 0 CHECK (years_of_experience BETWEEN 0 AND 60),
    expected_salary     NUMERIC(12,2) CHECK (expected_salary IS NULL OR expected_salary >= 0),
    status              VARCHAR(20)  NOT NULL DEFAULT 'NEW',
    notes               TEXT,
    version             BIGINT       NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Emails are stored lower-cased by the application; the unique index is the real guarantee.
CREATE UNIQUE INDEX uq_candidates_email ON candidates (email);

CREATE TABLE candidate_skills (
    candidate_id UUID         NOT NULL REFERENCES candidates (id) ON DELETE CASCADE,
    skill        VARCHAR(50)  NOT NULL,
    PRIMARY KEY (candidate_id, skill)
);
CREATE INDEX idx_candidate_skills_skill ON candidate_skills (skill);

-- Filter / sort support
CREATE INDEX idx_candidates_status       ON candidates (status);
CREATE INDEX idx_candidates_experience   ON candidates (years_of_experience);
CREATE INDEX idx_candidates_created_at   ON candidates (created_at DESC);

-- Fast case-insensitive substring search (LIKE '%x%') on the free-text columns
CREATE INDEX idx_candidates_first_name_trgm ON candidates USING gin (lower(first_name) gin_trgm_ops);
CREATE INDEX idx_candidates_last_name_trgm  ON candidates USING gin (lower(last_name) gin_trgm_ops);
CREATE INDEX idx_candidates_email_trgm      ON candidates USING gin (email gin_trgm_ops);
CREATE INDEX idx_candidates_company_trgm    ON candidates USING gin (lower(current_company) gin_trgm_ops);
CREATE INDEX idx_candidates_title_trgm      ON candidates USING gin (lower(current_title) gin_trgm_ops);
CREATE INDEX idx_candidates_location_trgm   ON candidates USING gin (lower(location) gin_trgm_ops);
