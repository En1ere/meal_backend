-- Materialized category and recipe-tag dictionaries managed by content releases.

SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '30s';

ALTER TABLE meal.categories
  ADD COLUMN description text,
  ADD COLUMN icon_metadata jsonb,
  ADD COLUMN sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  ADD COLUMN enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN published_release_id uuid REFERENCES meal.content_releases(id) ON DELETE RESTRICT,
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX ix_categories_enabled_sort
  ON meal.categories(sort_order,name,id) WHERE enabled;

CREATE TABLE meal.recipe_tags (
  id uuid PRIMARY KEY,
  code text NOT NULL UNIQUE,
  label text NOT NULL,
  description text,
  icon_metadata jsonb NOT NULL,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  enabled boolean NOT NULL DEFAULT true,
  published_release_id uuid NOT NULL REFERENCES meal.content_releases(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version bigint NOT NULL DEFAULT 1 CHECK (version > 0)
);

CREATE INDEX ix_recipe_tags_enabled_sort
  ON meal.recipe_tags(sort_order,label,id) WHERE enabled;

CREATE TRIGGER require_serializable BEFORE INSERT OR UPDATE OR DELETE ON meal.recipe_tags
  FOR EACH STATEMENT EXECUTE FUNCTION meal.require_serializable();
CREATE TRIGGER protect_identity BEFORE UPDATE ON meal.recipe_tags
  FOR EACH ROW EXECUTE FUNCTION meal.protect_scope_and_identity();

COMMENT ON TABLE meal.recipe_tags IS 'Central recipe-tag registry materialized from published content releases; legacy revision text tags remain immutable.';
