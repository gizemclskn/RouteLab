// RouteLab - kullanıcının yazdığı konumu çözer: koordinat, harita bağlantısı ya da adres araması.
(function (root) {
  const NUM = "(-?\\d{1,3}(?:\\.\\d+)?)";
  const valid = (lat, lon) => (Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null);
  const pair = (text, pattern) => {
    const m = text.match(new RegExp(pattern));
    return m && valid(+m[1], +m[2]);
  };

  // Sonuç: { lat, lon, name? } | { query } | { error } | null (boş girdi)
  function parsePlace(input) {
    const text = input.trim();
    if (!text) return null;

    const link = text.match(/https?:\/\/\S+/i)?.[0];
    if (link) {
      if (/^https?:\/\/(maps\.app\.goo\.gl|goo\.gl)\//i.test(link)) {
        return { error: "Kısa harita bağlantısı açılamıyor. Bağlantıyı tarayıcıda açıp adres çubuğundaki uzun bağlantıyı ya da koordinatı yapıştırın." };
      }
      let url = link;
      try { url = decodeURIComponent(link.replace(/\+/g, " ")); } catch { /* bozuk kodlama: ham hâli kullanılır */ }
      const name = url.match(/\/maps\/place\/([^/@]+)/)?.[1].trim();
      const named = (point) => point && (name && !/^[-\d.,°'"\sNSEW]+$/.test(name) ? { ...point, name } : point);
      // Önce işaretlenen yer (!3d!4d, q=, mlat), en son harita görünümünün merkezi (@, #map)
      const found = named(pair(url, `!3d${NUM}!4d${NUM}`))
        || pair(url, `[?&](?:q|query|ll|destination|daddr|coordinate)=(?:loc:)?${NUM},\\s*${NUM}`)
        || pair(url, `[?&]mlat=${NUM}&mlon=${NUM}`)
        || named(pair(url, `@${NUM},${NUM}`))
        || pair(url, `#map=[\\d.]+/${NUM}/${NUM}`);
      if (found) return found;
      const query = url.match(/[?&](?:q|query|destination|daddr)=([^&#]+)/)?.[1].trim() || name;
      return query ? { query } : { error: "Bu bağlantıda konum bulunamadı. Koordinatı ya da adresi yazın." };
    }

    // 41.0091, 29.0496 | 41.0091 29.0496 | 41,0091 29,0496 | 41,0091, 29,0496
    const plain = text.replace(/[()°]/g, "").trim();
    const m = plain.match(/^(-?\d{1,3}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)$/)
      || plain.match(/^(-?\d{1,3},\d+)\s*[,;\s]\s*(-?\d{1,3},\d+)$/);
    if (m) {
      const [lat, lon] = [m[1], m[2]].map((v) => +v.replace(",", "."));
      return valid(lat, lon) || { error: "Koordinat geçersiz. Önce enlem, sonra boylam yazın: 41.0091, 29.0496" };
    }
    return { query: text };
  }

  // Adres araması (OpenStreetMap Nominatim). Kullanım kuralı gereği yalnızca kullanıcı "Ara" deyince çağrılır.
  function searchUrl(query, [south, west, north, east]) {
    return "https://nominatim.openstreetmap.org/search?" + new URLSearchParams({
      q: query, format: "jsonv2", limit: 6, addressdetails: 1, "accept-language": "tr", bounded: 1,
      viewbox: [west, north, east, south].join(),
    });
  }

  // Nominatim kaydı -> { lat, lon, name, detail, approximate }; approximate: yazılan kapı numarası bulunamadı
  function toResult(item, query) {
    const a = item.address ?? {}, street = a.road ?? "";
    const numbers = query.match(/\d+/g) ?? [];
    const address = [street, a.house_number].filter(Boolean).join(" ");
    const name = item.name || address || item.display_name.split(",")[0];
    const detail = [item.name && address !== name ? address : "", a.neighbourhood || a.suburb, a.town || a.city_district || a.city]
      .filter(Boolean).join(", ");
    const known = `${name} ${street} ${a.house_number ?? ""} ${a.postcode ?? ""}`.match(/\d+/g) ?? [];
    return { lat: +item.lat, lon: +item.lon, name, detail, approximate: numbers.some((n) => !known.includes(n)) };
  }

  const api = { parsePlace, searchUrl, toResult };
  if (typeof module !== "undefined") module.exports = api;
  else Object.assign(root, api);
})(this);
