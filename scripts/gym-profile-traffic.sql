-- Aggregate actual visible profile views; no visitor identifiers or IP addresses.
CREATE TABLE public.gym_view_daily (
  spot_id bigint NOT NULL REFERENCES public.spots(id) ON DELETE CASCADE,
  view_date date NOT NULL,
  views bigint NOT NULL DEFAULT 0 CHECK (views >= 0),
  PRIMARY KEY (spot_id, view_date)
);
CREATE INDEX gym_view_daily_date_idx ON public.gym_view_daily (view_date, spot_id);

CREATE TABLE public.gym_profile_tracking_state (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  started_at timestamptz
);
INSERT INTO public.gym_profile_tracking_state (singleton) VALUES (true);

ALTER TABLE public.gym_view_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gym_profile_tracking_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.gym_view_daily, public.gym_profile_tracking_state FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.gym_view_daily TO service_role;
GRANT SELECT, UPDATE ON public.gym_profile_tracking_state TO service_role;

CREATE FUNCTION public.record_gym_profile_view(p_spot_id bigint)
RETURNS boolean
LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
DECLARE
  event_at timestamptz := clock_timestamp();
BEGIN
  INSERT INTO public.gym_view_daily AS daily (spot_id, view_date, views)
  SELECT s.id, (event_at AT TIME ZONE 'UTC')::date, 1
  FROM public.spots s WHERE s.id = p_spot_id
  ON CONFLICT (spot_id, view_date) DO UPDATE SET views = daily.views + 1;
  IF NOT FOUND THEN RETURN false; END IF;

  -- The first accepted production event starts the comparable reporting period.
  UPDATE public.gym_profile_tracking_state
  SET started_at = event_at
  WHERE singleton = true AND started_at IS NULL;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.record_gym_profile_view(bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_gym_profile_view(bigint) TO service_role;

-- Admin-only, paginated summary. Both counts use the same reporting window.
-- UTC calendar days include today; all-time starts at the first recorded view.
CREATE FUNCTION public.get_gym_profile_traffic(
  p_days integer DEFAULT 30,
  p_search text DEFAULT '',
  p_order text DEFAULT 'views',
  p_page integer DEFAULT 1
)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
WITH bounds AS (
  SELECT started_at,
    CASE
      WHEN started_at IS NULL THEN NULL
      WHEN p_days IN (7, 30) THEN greatest(
        started_at,
        (((now() AT TIME ZONE 'UTC')::date - (p_days - 1))::timestamp AT TIME ZONE 'UTC')
      )
      ELSE started_at
    END AS since
  FROM public.gym_profile_tracking_state WHERE singleton = true
),
view_counts AS (
  SELECT v.spot_id, sum(v.views)::bigint AS views
  FROM public.gym_view_daily v CROSS JOIN bounds b
  WHERE v.view_date >= (b.since AT TIME ZONE 'UTC')::date
  GROUP BY v.spot_id
),
click_counts AS (
  SELECT c.spot_id, count(*)::bigint AS clicks
  FROM public.outbound_clicks c CROSS JOIN bounds b
  WHERE c.created_at >= b.since
  GROUP BY c.spot_id
),
activity AS (
  SELECT s.id AS spot_id, s.name, s.city, s.country_full, s.chain,
         coalesce(v.views, 0)::bigint AS views, coalesce(c.clicks, 0)::bigint AS clicks
  FROM view_counts v FULL JOIN click_counts c ON v.spot_id = c.spot_id
  JOIN public.spots s ON s.id = coalesce(v.spot_id, c.spot_id)
  WHERE strpos(lower(concat_ws(' ', s.name, s.city, s.country_full, s.chain)),
               lower(left(trim(coalesce(p_search, '')), 120))) > 0
     OR trim(coalesce(p_search, '')) = ''
),
totals AS (
  SELECT coalesce(sum(views), 0)::bigint AS views,
         coalesce(sum(clicks), 0)::bigint AS clicks,
         count(*) FILTER (WHERE views > 0) AS profiles_viewed,
         count(*) AS matching_rows
  FROM activity
),
page_rows AS (
  SELECT * FROM activity
  ORDER BY CASE WHEN p_order = 'clicks' THEN clicks ELSE views END DESC,
           CASE WHEN p_order = 'clicks' THEN views ELSE clicks END DESC, spot_id
  LIMIT 100 OFFSET ((greatest(1, least(coalesce(p_page, 1), 100000)) - 1) * 100)
)
SELECT jsonb_build_object(
  'started_at', b.started_at, 'since', b.since,
  'views', t.views, 'clicks', t.clicks,
  'profiles_viewed', t.profiles_viewed, 'matching_rows', t.matching_rows,
  'rows', coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY
    CASE WHEN p_order = 'clicks' THEN r.clicks ELSE r.views END DESC,
    CASE WHEN p_order = 'clicks' THEN r.views ELSE r.clicks END DESC, r.spot_id)
    FROM page_rows r), '[]'::jsonb)
)
FROM bounds b CROSS JOIN totals t;
$$;
REVOKE ALL ON FUNCTION public.get_gym_profile_traffic(integer, text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_gym_profile_traffic(integer, text, text, integer) TO service_role;
