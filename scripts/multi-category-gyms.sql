-- Additive, backwards-compatible: old clients keep using type and the v2 result shape.
ALTER TABLE public.spots ADD COLUMN secondary_types text[] NOT NULL DEFAULT '{}'::text[];
ALTER TABLE public.spots ADD CONSTRAINT spots_secondary_types_check CHECK (
  secondary_types <@ ARRAY['gym','crossfit','hyrox','functional','boxing','martial_arts','yoga','calisthenics','pilates']::text[]
  AND array_position(secondary_types, NULL) IS NULL
  AND NOT (type = ANY(secondary_types))
  AND coalesce(array_ndims(secondary_types), 1) = 1
);
CREATE INDEX spots_secondary_types_idx ON public.spots USING gin (secondary_types);

-- NULL means an old suggestion or no requested category change.
ALTER TABLE public.gym_suggestions ADD COLUMN secondary_types text[];
ALTER TABLE public.gym_suggestions ADD CONSTRAINT gym_suggestions_secondary_types_check CHECK (
  secondary_types IS NULL OR (
    secondary_types <@ ARRAY['gym','crossfit','hyrox','functional','boxing','martial_arts','yoga','calisthenics','pilates']::text[]
    AND array_position(secondary_types, NULL) IS NULL
    AND (gym_type IS NULL OR NOT (gym_type = ANY(secondary_types)))
    AND coalesce(array_ndims(secondary_types), 1) = 1
  )
);

-- Existing RPC signatures and grants are preserved.
CREATE OR REPLACE FUNCTION public.get_map_markers_v2(min_lat double precision, min_lng double precision, max_lat double precision, max_lng double precision, zoom_level integer, spot_type text DEFAULT NULL::text)
 RETURNS TABLE(kind text, id bigint, name text, type text, lat double precision, lng double precision, description text, photo_url text, point_count integer, day_pass_price numeric, week_pass_price numeric, free_trial boolean, currency text, shower boolean, locker boolean, wifi boolean, pool boolean, google_maps_url text, source text, user_id uuid, created_at timestamp with time zone, country text, community_owned boolean)
 LANGUAGE sql
AS $function$

WITH params AS (
  SELECT
    CASE
      WHEN zoom_level <= 2 THEN 2500000.0
      WHEN zoom_level = 3 THEN 1500000.0
      WHEN zoom_level = 4 THEN 900000.0
      WHEN zoom_level = 5 THEN 450000.0
      WHEN zoom_level = 6 THEN 220000.0
      WHEN zoom_level = 7 THEN 110000.0
      WHEN zoom_level = 8 THEN 55000.0
      WHEN zoom_level = 9 THEN 28000.0
      WHEN zoom_level = 10 THEN 14000.0
      ELSE 0.0
    END AS cell_size_m
),

filtered AS (
  SELECT
    s.id,
    s.name,
    s.type,
    s.lat,
    s.lng,
    s.description,
    s.photo_url,

    s.day_pass_price,
    s.week_pass_price,
    s.free_trial,
    s.currency,
    s.shower,
    s.locker,
    s.wifi,
    s.pool,
    s.google_maps_url,

    s.source,
    s.user_id,
    s.created_at,
    s.country,
    s.community_owned,
    s.geog

  FROM public.spots s

  WHERE
    s.geog::geometry &&
    ST_MakeEnvelope(
      min_lng,
      min_lat,
      max_lng,
      max_lat,
      4326
    )

    AND (
      spot_type IS NULL
      OR s.type = spot_type
      OR s.secondary_types @> ARRAY[spot_type]
    )
),

assigned AS (
  SELECT
    f.*,

    ST_SnapToGrid(
      ST_Transform(f.geog::geometry, 3857),
      (SELECT cell_size_m FROM params),
      (SELECT cell_size_m FROM params)
    ) AS grid_cell

  FROM filtered f

  WHERE
    (SELECT cell_size_m FROM params) > 0
),

clustered AS (
  SELECT
    grid_cell,
    AVG(lat)::double precision AS lat,
    AVG(lng)::double precision AS lng,
    COUNT(*)::integer AS point_count

  FROM assigned

  GROUP BY grid_cell
)

-- INDIVIDUAL SPOTS
SELECT
  'spot'::text,
  f.id,
  f.name,
  f.type,
  f.lat,
  f.lng,
  f.description,
  f.photo_url,
  1,

  f.day_pass_price,
  f.week_pass_price,
  f.free_trial,
  f.currency,
  f.shower,
  f.locker,
  f.wifi,
  f.pool,
  f.google_maps_url,

  f.source,
  f.user_id,
  f.created_at,
  f.country,
  f.community_owned

FROM filtered f

WHERE zoom_level >= 11

UNION ALL

-- CLUSTERS
SELECT
  'cluster'::text,
  NULL::bigint,
  NULL::text,
  NULL::text,
  c.lat,
  c.lng,
  NULL::text,
  NULL::text,
  c.point_count,

  NULL::numeric,
  NULL::numeric,
  NULL::boolean,
  NULL::text,
  NULL::boolean,
  NULL::boolean,
  NULL::boolean,
  NULL::boolean,
  NULL::text,

  NULL::text,
  NULL::uuid,
  NULL::timestamp with time zone,
  NULL::text,
  NULL::boolean

FROM clustered c

WHERE zoom_level < 11

ORDER BY 9 DESC, 1;

$function$;
CREATE OR REPLACE FUNCTION public.get_spots_in_bbox(min_lat double precision, min_lng double precision, max_lat double precision, max_lng double precision, spot_type text DEFAULT NULL::text)
 RETURNS TABLE(id bigint, name text, type text, lat double precision, lng double precision, description text, photo_url text)
 LANGUAGE sql
AS $function$
  select
    id,
    name,
    type,
    lat,
    lng,
    description,
    photo_url
  from spots
  where
    geog && ST_MakeEnvelope(min_lng, min_lat, max_lng, max_lat, 4326)
    and (spot_type is null or type = spot_type or secondary_types @> ARRAY[spot_type])
  limit 5000;
$function$;

-- v3 adds secondary_types; the map endpoint still exposes only an explicit public allowlist.
CREATE OR REPLACE FUNCTION public.get_map_markers_v3(min_lat double precision, min_lng double precision, max_lat double precision, max_lng double precision, zoom_level integer, spot_type text DEFAULT NULL::text)
 RETURNS TABLE(kind text, id bigint, name text, type text, lat double precision, lng double precision, description text, photo_url text, point_count integer, day_pass_price numeric, week_pass_price numeric, free_trial boolean, currency text, shower boolean, locker boolean, wifi boolean, pool boolean, google_maps_url text, source text, user_id uuid, created_at timestamp with time zone, country text, community_owned boolean, secondary_types text[])
 LANGUAGE sql
AS $function$

WITH params AS (
  SELECT
    CASE
      WHEN zoom_level <= 2 THEN 2500000.0
      WHEN zoom_level = 3 THEN 1500000.0
      WHEN zoom_level = 4 THEN 900000.0
      WHEN zoom_level = 5 THEN 450000.0
      WHEN zoom_level = 6 THEN 220000.0
      WHEN zoom_level = 7 THEN 110000.0
      WHEN zoom_level = 8 THEN 55000.0
      WHEN zoom_level = 9 THEN 28000.0
      WHEN zoom_level = 10 THEN 14000.0
      ELSE 0.0
    END AS cell_size_m
),

filtered AS (
  SELECT
    s.id,
    s.name,
    s.type,
    s.lat,
    s.lng,
    s.description,
    s.photo_url,

    s.day_pass_price,
    s.week_pass_price,
    s.free_trial,
    s.currency,
    s.shower,
    s.locker,
    s.wifi,
    s.pool,
    s.google_maps_url,

    s.source,
    s.user_id,
    s.created_at,
    s.country,
    s.community_owned,
    s.geog,
    s.secondary_types

  FROM public.spots s

  WHERE
    s.geog::geometry &&
    ST_MakeEnvelope(
      min_lng,
      min_lat,
      max_lng,
      max_lat,
      4326
    )

    AND (
      spot_type IS NULL
      OR s.type = spot_type
      OR s.secondary_types @> ARRAY[spot_type]
    )
),

assigned AS (
  SELECT
    f.*,

    ST_SnapToGrid(
      ST_Transform(f.geog::geometry, 3857),
      (SELECT cell_size_m FROM params),
      (SELECT cell_size_m FROM params)
    ) AS grid_cell

  FROM filtered f

  WHERE
    (SELECT cell_size_m FROM params) > 0
),

clustered AS (
  SELECT
    grid_cell,
    AVG(lat)::double precision AS lat,
    AVG(lng)::double precision AS lng,
    COUNT(*)::integer AS point_count

  FROM assigned

  GROUP BY grid_cell
)

-- INDIVIDUAL SPOTS
SELECT
  'spot'::text,
  f.id,
  f.name,
  f.type,
  f.lat,
  f.lng,
  f.description,
  f.photo_url,
  1,

  f.day_pass_price,
  f.week_pass_price,
  f.free_trial,
  f.currency,
  f.shower,
  f.locker,
  f.wifi,
  f.pool,
  f.google_maps_url,

  f.source,
  f.user_id,
  f.created_at,
  f.country,
  f.community_owned,
  f.secondary_types

FROM filtered f

WHERE zoom_level >= 11

UNION ALL

-- CLUSTERS
SELECT
  'cluster'::text,
  NULL::bigint,
  NULL::text,
  NULL::text,
  c.lat,
  c.lng,
  NULL::text,
  NULL::text,
  c.point_count,

  NULL::numeric,
  NULL::numeric,
  NULL::boolean,
  NULL::text,
  NULL::boolean,
  NULL::boolean,
  NULL::boolean,
  NULL::boolean,
  NULL::text,

  NULL::text,
  NULL::uuid,
  NULL::timestamp with time zone,
  NULL::text,
  NULL::boolean,
  '{}'::text[]

FROM clustered c

WHERE zoom_level < 11

ORDER BY 9 DESC, 1;

$function$;
REVOKE ALL ON FUNCTION public.get_map_markers_v3(double precision,double precision,double precision,double precision,integer,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_map_markers_v3(double precision,double precision,double precision,double precision,integer,text) TO service_role;
NOTIFY pgrst, 'reload schema';
ALTER FUNCTION public.get_map_markers_v2(double precision,double precision,double precision,double precision,integer,text) SET search_path TO pg_catalog, public, pg_temp;
ALTER FUNCTION public.get_map_markers_v3(double precision,double precision,double precision,double precision,integer,text) SET search_path TO pg_catalog, public, pg_temp;
ALTER FUNCTION public.get_spots_in_bbox(double precision,double precision,double precision,double precision,text) SET search_path TO pg_catalog, public, pg_temp;
