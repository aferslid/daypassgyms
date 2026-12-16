-- Widen the existing event allowlist without disturbing historical rows.
ALTER TABLE public.outbound_clicks
  DROP CONSTRAINT outbound_clicks_event_type_check,
  ADD CONSTRAINT outbound_clicks_event_type_check
    CHECK (event_type IN ('google_maps','website','instagram','phone','facebook','partner'));

-- Keep existing columns in the same order for backwards compatibility.
CREATE OR REPLACE VIEW public.outbound_click_stats AS
SELECT s.id AS spot_id, s.name, s.city, s.country_full,
    count(oc.id) AS total_clicks,
    count(oc.id) FILTER (WHERE oc.event_type = 'google_maps') AS google_maps_clicks,
    count(oc.id) FILTER (WHERE oc.event_type = 'website') AS website_clicks,
    count(oc.id) FILTER (WHERE oc.event_type = 'instagram') AS instagram_clicks,
    count(oc.id) FILTER (WHERE oc.created_at >= now() - interval '7 days') AS clicks_7d,
    count(oc.id) FILTER (WHERE oc.created_at >= now() - interval '30 days') AS clicks_30d,
    max(oc.created_at) AS last_click_at,
    count(oc.id) FILTER (WHERE oc.event_type = 'phone') AS phone_clicks,
    count(DISTINCT oc.visitor_id) FILTER (WHERE oc.visitor_id IS NOT NULL) AS unique_visitors,
    count(oc.id) FILTER (WHERE oc.event_type = 'facebook') AS facebook_clicks,
    count(oc.id) FILTER (WHERE oc.event_type = 'partner') AS partner_clicks
FROM public.spots s JOIN public.outbound_clicks oc ON oc.spot_id = s.id
GROUP BY s.id, s.name, s.city, s.country_full;

CREATE OR REPLACE VIEW public.outbound_click_global_stats AS
SELECT count(*) AS total_clicks,
    count(DISTINCT visitor_id) FILTER (WHERE visitor_id IS NOT NULL) AS unique_visitors,
    count(DISTINCT spot_id) AS gyms_clicked,
    count(*) FILTER (WHERE created_at >= now() - interval '7 days') AS clicks_7d,
    count(*) FILTER (WHERE created_at >= now() - interval '30 days') AS clicks_30d,
    count(*) FILTER (WHERE event_type = 'google_maps') AS google_maps_clicks,
    count(*) FILTER (WHERE event_type = 'website') AS website_clicks,
    count(*) FILTER (WHERE event_type = 'instagram') AS instagram_clicks,
    count(*) FILTER (WHERE event_type = 'phone') AS phone_clicks,
    count(*) FILTER (WHERE event_type = 'facebook') AS facebook_clicks,
    count(*) FILTER (WHERE event_type = 'partner') AS partner_clicks
FROM public.outbound_clicks;
