-- Schema migration applied to production on 2026-12-23. Keep internal outreach records out of this public repository.
ALTER TABLE public.spots ADD COLUMN month_pass_price numeric CHECK (month_pass_price IS NULL OR (month_pass_price > 0 AND month_pass_price < 'Infinity'::numeric));
COMMENT ON COLUMN public.spots.month_pass_price IS 'Standard visitor one-month/30-day pass price in spots.currency; no recurring membership commitment. NULL if unknown or not offered.';
CREATE TABLE public.gym_partnerships (
  spot_id bigint PRIMARY KEY REFERENCES public.spots(id) ON DELETE CASCADE,
  partnership_status text NOT NULL CHECK (partnership_status IN ('not_requested','pending','in_discussion','accepted','declined')),
  partnership_scope text NOT NULL DEFAULT 'gym' CHECK (partnership_scope IN ('gym','chain')),
  requested_at date,
  status_updated_at timestamptz NOT NULL DEFAULT now(),
  notes text
);
COMMENT ON TABLE public.gym_partnerships IS 'Internal commercial outreach tracking. Absence of row means legacy status unknown, not necessarily never contacted.';
ALTER TABLE public.gym_partnerships ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.gym_partnerships FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.gym_partnerships TO service_role;
