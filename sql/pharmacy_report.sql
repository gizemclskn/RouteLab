-- RouteLab: eczane verisi sorguları (SQLite). Her sorgu "-- name:" satırıyla başlar.

-- name: quality_steps
SELECT '1_ham_kayit' AS step, COUNT(*) AS n FROM pharmacies
UNION ALL
SELECT '2_ilce_disi', COUNT(*) FROM pharmacies WHERE district = 'İlçe dışı'
UNION ALL
SELECT '3_tekrar_kayit', COUNT(*) FROM pharmacies
 WHERE district <> 'İlçe dışı' AND duplicate_of IS NOT NULL
UNION ALL
SELECT '4_temiz_kayit', COUNT(*) FROM pharmacies
 WHERE district <> 'İlçe dışı' AND duplicate_of IS NULL
UNION ALL
SELECT '5_temiz_icinde_adsiz', COUNT(*) FROM pharmacies
 WHERE district <> 'İlçe dışı' AND duplicate_of IS NULL AND name IS NULL
UNION ALL
SELECT '6_temiz_icinde_poligon', COUNT(*) FROM pharmacies
 WHERE district <> 'İlçe dışı' AND duplicate_of IS NULL AND geom_kind <> 'Point';

-- name: clean_ids
SELECT osm_id FROM pharmacies
 WHERE district <> 'İlçe dışı' AND duplicate_of IS NULL
 ORDER BY osm_id;

-- name: district_summary
SELECT district,
       COUNT(*) AS pharmacies,
       SUM(CASE WHEN name IS NULL THEN 1 ELSE 0 END) AS unnamed,
       SUM(CASE WHEN geom_kind <> 'Point' THEN 1 ELSE 0 END) AS from_polygon
  FROM pharmacies
 WHERE district <> 'İlçe dışı' AND duplicate_of IS NULL
 GROUP BY district
 ORDER BY district;
