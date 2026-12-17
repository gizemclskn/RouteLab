# RouteLab

[![testler](https://github.com/gizemclskn/RouteLab/actions/workflows/tests.yml/badge.svg)](https://github.com/gizemclskn/RouteLab/actions/workflows/tests.yml)

**35 sentetik teslimat noktası, 20 farklı nokta kümesi: OR-Tools rotaları en yakın komşu rotalarından %8,3–27,1 daha kısa (medyan %17,0).**

Kadıköy–Üsküdar yol ağında tek araçlı, kapalı tur rotası. En yakın komşu yöntemi ile Google OR-Tools aynı mesafe matrisi, depo ve durak setiyle karşılaştırılır.

[![RouteLab rota simülasyonu](assets/simulasyon.gif)](https://gizemclskn.github.io/RouteLab/)

| Rotalar | Analiz |
| --- | --- |
| ![En yakın komşu ve OR-Tools rotaları](assets/harita.png) | ![Analiz sekmesi](assets/analiz.png) |

**Etkileşimli sayfa:** https://gizemclskn.github.io/RouteLab/ (3B harita, iki rotanın aynı sabit hızla ilerleyen simülasyonu, durak durak ilerleme, en uzun ayaklar, analiz ve veri kalitesi sekmeleri; canlı konum veya trafik verisi içermez)

**ArcGIS Online haritası:** [https://arcg.is/1GPOaW2](https://arcg.is/1GPOaW2)

## QGIS haritası

![QGIS ile hazırlanan RouteLab rota haritası](images/routelab_qgis_harita.png)

[PDF sürümü](images/routelab_qgis_harita.pdf)

## Üç ana bulgu

1. **OR-Tools denenen her nokta kümesinde daha kısa rota buldu.** 20 sentetik kümede fark %8,3–27,1, medyan %17,0.
2. **Ana senaryoda fark çoğunlukla Üsküdar'da oluşuyor.** 18,2 km farkın yaklaşık 15,5 km'si (tohum 42).
3. **OSM eczane konumlarıyla da OR-Tools daha kısa.** 5 kümede fark %12,6–25,2, medyan %20,3.

## Veri akışı

```mermaid
flowchart LR
  A[OSM yol ağı ve binalar] --> B[Noktaları düğüme eşleştirme]
  E[OSM eczaneleri] --> F[Temizlik ve SQL] --> B
  B --> C[Mesafe matrisi] --> D[En yakın komşu / OR-Tools]
  D --> G[Analizler] --> H[Web sayfası ve ArcGIS]
```

## Sonuçlar

| Tohum | En yakın komşu (km) | OR-Tools (km) | Fark |
| --- | --- | --- | --- |
| 42 (ana) | 76,93 | 58,69 | %23,7 |
| 43 | 75,43 | 62,88 | %16,6 |
| 44 | 63,93 | 56,37 | %11,8 |
| 45 | 78,69 | 60,49 | %23,1 |
| 46 | 59,66 | 51,62 | %13,5 |

Bu tablo ilk beş kümeyi gösterir; 20 kümelik duyarlılık analizi aşağıdadır. Haritada ve analizlerde kullanılan ana tohum (42), 20 küme içinde farkın en büyük üçüncü değerine (%23,7) sahiptir. Tipik değer olarak medyan (%17,0) okunmalıdır.

OR-Tools sonuçları optimum değil, 30 saniyelik süre sınırı içinde bulunan en iyi çözümlerdir. Süre sınırının etkisi ayrıca denendi (bkz. Duyarlılık analizi).

### Fark nereden geliyor (tohum 42)

En yakın komşu her adımda yalnızca bir sonraki en yakın noktaya baktığı için uzak noktaları sona bırakıyor. Üç uzun ayak (9→6: 9,4 km, 28→35: 7,3 km, 35→depo: 8,5 km) toplam 25,3 km, yani rotanın yaklaşık üçte biri. OR-Tools rotasındaki en uzun ayak 4,6 km.

## Analizler (tohum 42)

- **Yola eşleşme mesafesi:** en az 11,7 m, medyan 31,2 m, en çok 114,5 m. 100 m üstünde 1 nokta var; silinmedi, işaretlendi.
- **Dolambaç oranı (depodan teslimata yol / kuş uçuşu):** en az 1,03, medyan 1,34, en çok 2,21 (nokta 28).
- **Yol türüne göre km:**

| Yol grubu | En yakın komşu | OR-Tools |
| --- | --- | --- |
| Ana yollar | 26,81 | 23,88 |
| Bağlantı yolları | 18,01 | 12,46 |
| Yerel yollar | 32,11 | 22,35 |

Yol grupları bu projeye özgü bir analiz tercihidir, OSM’nin resmî sınıflaması değildir.

## Harita incelemesi

Eşleşme mesafesi tablosundaki en uzak kayıtları ve depoyu uydu görüntüsü ve yol ağı verisiyle inceledim. Hiçbir nokta silinmedi; eşik üstündeki nokta işaretlendi.

- **Eşik aşımı:** Tablodaki 36 kayıt (35 teslimat noktası ve depo) içinde yalnızca 34 numaralı nokta 100 m eşiğini aştı (114,46 m).
- **34 numaralı nokta:** Uydu görüntüsünde nokta bir konut bloğunun içinde ve çevresinde demiryolu, otoyol ya da dere gibi bir engel görünmüyor. Eşleştiği düğüm Melih Cevdet Anday Sokağı ile Mektep Sokağı'nın (residential) kavşağı. Mesafe, noktanın blok ortasında olmasından ve eşleştirmenin yola değil en yakın düğüme yapılmasından kaynaklanıyor olabilir; noktanın en yakın yol kenarına uzaklığı bu incelemede ölçülmedi; sonradan ölçüldü: 24,27 m (bkz. Eşleşme kalitesi).
- **28 numaralı nokta:** 38,69 m ile eşiğin altında, ancak eşleştiği düğüm trunk sınıfı bir yolda (Şile Otoyolu / Altunizade Köprüsü). Uydu görüntüsünde nokta otoyol ve rampa arasındaki dar bir yeşil şeritte. Eşik yalnızca mesafeyi ölçüyor; eşleşilen yolun noktaya erişim için makul olup olmadığını ölçmüyor. Bu nokta dolambaç oranının en yüksek olduğu nokta da (2,21); iki bulgu arasında bir bağ olup olmadığı ayrıca incelenmedi.
- **Depo:** 70,90 m ile eşiğin altında. Eşleştiği düğüm Acıbadem Caddesi (primary) ile Çeçen Sokağı (secondary) kavşağında. Depoya en yakın yol 54,9 m ile Erdem Sokağı, ancak eşleştirme düğüm bazlı olduğu için 70,9 m uzaktaki Acıbadem düğümü seçildi.
- **Servis yolları:** Ağda hiç `service` türü yok (OSMnx `drive` filtresinin sonucu olabilir); yol türü analizinde servis yolu km'si bu yüzden yok.

**Sonuç:** Düğüme eşleştirme, eşleşme mesafesini ve bağlanılan yolun sınıfını etkileyebilir. Kenara izdüşüm eşleştirmesi bu projede yapılmadı. Farkın rota sonucuna etkisi doğrudan denenmedi; aşağıdaki Eşleşme kalitesi bölümünde yalnızca kaba bir büyüklük kıyası yapıldı.

## Eşleşme kalitesi (tohum 42)

`src/quality.py`, her noktanın en yakın düğüme uzaklığını (`snap_dist_m`) en yakın yol kenarına uzaklığıyla (`edge_dist_m`) karşılaştırır. Aradaki fark `snap_excess_m`: nokta yola yakınken düğüm eşleştirmesinin ona ne kadar fazladan kaydırdığı. Her düğümün değdiği kenarların `highway` türleri de kaydedilir; değen kenarlardan biri `motorway`, `trunk` veya bunların `_link` türündeyse düğüm "hızlı yol düğümü" sayılır (`node_is_fast`). Sonuçlar `outputs/match_quality.csv` dosyasında ve `delivery_points.geojson` alanlarındadır (36 kayıt: 35 teslimat ve depo).

| Ölçü | Medyan | En çok |
| --- | --- | --- |
| Düğüm uzaklığı (m) | 31,2 | 114,5 |
| Kenar uzaklığı (m) | 12,2 | 54,9 (depo) |
| Fazla kayma (m) | 16,5 | 90,2 (nokta 34) |

- **Hızlı yol düğümü:** 36 kayıttan yalnızca 1'i, 28 numaralı nokta (`primary;trunk`, fazla kayma 31,1 m). Bu, harita incelemesindeki bulguyla örtüşüyor.
- **En büyük fazla kayma:** 34 (90,2 m), 24 (54,6 m), 8 (42,5 m), 4 (41,6 m), 7 (41,2 m). İlk sekizin altısı `residential` bir düğüme bağlı; eşleştirme farkı tek tük aykırı değerlerden değil, sokak ortasındaki binaların kavşak düğümlerine bağlanmasından kaynaklanıyor. 24 numaralı noktanın düğümü `primary;tertiary` bir kavşakta (81,2 m).
- **Depo:** Kenar uzaklığı 54,9 m; harita incelemesindeki Erdem Sokağı ölçümüyle aynı.
- **Rotaya etkisi (kaba kıyas):** 35 teslimat noktasının düğüm uzaklıklarının toplamı 1,25 km; bu, OR-Tools rotasının (58,69 km) yaklaşık %2,1'i. Fazla kaymaların toplamı ise 0,77 km (yaklaşık %1,3). En yakın komşu ile OR-Tools arasındaki fark ise 18,23 km. Gidiş-dönüş için 1,25 km ikiye katlansa bile (2,5 km) fark kat kat büyük kalıyor. Bu yalnızca bir büyüklük kıyasıdır: tek yönlü sokaklar nedeniyle farklı düğüm seçimi mesafeyi daha fazla değiştirebilir ve kenara izdüşüm eşleştirmesi denenmediği için bu doğrudan ölçülmedi.

### Bu ölçümler neden önemli

Düğüm uzaklığı tek başına noktanın yola ne kadar uzak olduğunu değil, en yakın düğüme ne kadar uzak olduğunu söyler. Kenar uzaklığı ve aradaki fark (`snap_excess_m`) ise eşleştirmenin noktayı yoldan ne kadar uzaklaştırdığını gösterir. Örneğin 34 numaralı nokta yola 24,27 m uzaktayken bağlandığı düğüm 114,46 m uzaktadır. Yukarıdaki sayılar, aşağıda anlatılan bina–yol bağlantısı sorununun ne kadar yaygın göründüğüne dair mevcut ölçüm tabanıdır; yeni bir ölçüm değildir.

### Bina–yol bağlantısı sorunu (konumsal sapma)

Web sayfasındaki rotalar harita üzerinde incelenirken bazı teslimat noktalarında şu durum gözlendi: rota, noktanın bulunduğu binanın önündeki yoldan değil, yakındaki başka bir yoldan geçiyor. Bu gözlem tek başına bir ölçüm değildir; sayısal dayanağı yukarıdaki eşleşme kalitesi ölçümleridir.

Teknik açıklama:

- Ana senaryodaki teslimat noktası, bir bina poligonunun içinden seçilen temsilî noktadır (`representative_point`, `src/network.py`). Yani koordinat yolda değil, binanın üzerindedir.
- Eşleştirme yalnızca düğüm koordinatlarına bakar. Her noktaya Öklid mesafesi en küçük olan düğüm atanır; düğümlere bağlı kenarların geometrisi, yönü, `highway` türü ve binaya erişimi dikkate alınmaz.
- Düğümler çoğunlukla kavşak noktalarıdır. Bu nedenle sokak ortasındaki bir bina, kendi cephesindeki yol yerine, geometrik olarak daha yakın olan bir kavşak düğümüne bağlanabilir (bkz. yukarıdaki fazla kayma bulguları).
- Mesafe matrisi bu düğümler arasındaki yol mesafesidir (`build_distance_matrix`, `src/routing.py`). Rota, seçilen düğümden geçer; bu düğüm bina cephesindeki yol bağlantısı olmayabilir. Haritada rota binanın yanından veya arkasından geçiyormuş gibi görünebilir.

Bu durum her zaman algoritmik bir hata değildir. Yöntem tasarlandığı gibi çalışmaktadır; sorun, geometrik yakınlığın gerçek teslimat erişilebilirliği (road accessibility) ile aynı şey olmamasından kaynaklanan, en yakın düğüm eşleştirmenin bir sınırlılığıdır. Tek yönlü sokaklar, erişim kısıtları ve bina girişinin hangi yola baktığı gibi bilgiler bu yöntemde modellenmez. 28 numaralı nokta (trunk sınıfı düğüm) bu sınırlılığın ölçülmüş bir örneğidir.

### Mevcut yöntem neden seçildi

En yakın düğüm eşleştirme, bu projede başlangıç yöntemi olarak seçildi:

- Uygulaması basittir: her nokta için düğümlere olan Öklid mesafeleri hesaplanıp en küçüğü seçilir; ek geometri işlemi gerekmez.
- Hesaplama açısından hafiftir ve teslimat koordinatlarını OSM yol ağına bağlamanın doğrudan bir yoludur.
- Mesafe matrisi, en yakın komşu ve OR-Tools karşılaştırmasının çalışan bir ilk prototipini kurmayı sağladı.

Bu yöntemin sonucu geometrik olarak yakın bir düğümdür; teslimat için en uygun düğüm olduğu doğrulanmış değildir. Bu README'deki tüm rota sonuçları ve tablolar bu yöntemle üretilmiştir.

### Devam eden iyileştirme çalışması (uygulanmadı)

Aşağıdakiler üzerinde çalışılan ve planlanan iyileştirmelerdir. **Hiçbiri henüz uygulanmadı; bu README'deki veri akışı, sonuçlar ve rotalar en yakın düğüm eşleştirme ile üretilmiştir.** Yeni yöntemin doğruluğu test edilmeden mevcut yöntemin yerine geçmiş sayılmamalıdır.

1. En yakın düğüm eşleştirmenin yanında en yakın yol kenarı eşleştirmeyi (nearest-edge matching) değerlendirmek.
2. Teslimat koordinatını en yakın düğüme bağlamak yerine, uygun yol geometrisi üzerine izdüşürmeyi (projection) incelemek.
3. Yalnızca geometrik mesafeyi değil, yolun araç erişimine uygunluğunu ve OSM yol özelliklerini de değerlendirmek.
4. Orijinal teslimat koordinatı ile eşleştirilen yol konumu arasındaki mesafeyi (konumsal sapma, spatial offset) hesaplamak.
5. Bu mesafe belirli bir eşik değerini aştığında noktaları kalite kontrolü için işaretlemek.
6. Eski ve yeni eşleştirme yöntemlerini aynı veri kümeleri üzerinde karşılaştırmak.
7. Yeni yöntemin rota mesafelerine ve harita görselleştirmelerine etkisini ölçmek.

Mevcut kodla ilişkisi: `src/quality.py` kenar uzaklığını (`edge_dist_m`) ve fazla kaymayı yalnızca tanı amacıyla ölçer; rota bu konumlara değil, düğümlere bağlanır. `src/network.py` içindeki 100 m eşiği de mevcut düğüm eşleştirme mesafesi için işaretleme yapar. Madde 4 ve 5, bu tanı ölçümlerinden ayrı olarak, yeni eşleştirme yönteminin ürettiği konum için planlanmıştır.

Bir kenara izdüşüm de bina girişine bakan yolu garanti etmez: bir bina birden fazla yola yakın olabilir ve OSM verisinde giriş bilgisi her zaman bulunmaz. Bu nedenle yeni yöntemin de bina–yol bağlantısını ne ölçüde iyileştirdiği ayrıca sınanacaktır.

## Duyarlılık analizi

`src/sensitivity.py` iki şeyi sınar; sonuçlar `outputs/sensitivity.csv` dosyasındadır.

**OR-Tools süre sınırı (tohum 42, aynı nokta kümesi):** 10, 30 ve 120 sn sürelerinin üçünde de OR-Tools aynı sonucu verdi: 58,69 km (en yakın komşuya göre %23,7 kısa). Bu, çözümün 10 saniyede değişmez hale geldiğini gösterir; optimum olduğunu göstermez. Bu yüzden "optimum" iddiası yapılmıyor.

**Nokta kümesi (20 tohum, 42–61, süre sınırı 30 sn):** OR-Tools rotası 20 kümenin hepsinde en yakın komşu rotasından kısa çıktı.

| | Fark (%) |
| --- | --- |
| En az | 8,3 (tohum 48) |
| Medyan | 17,0 |
| En çok | 27,1 (tohum 49) |

İlk beş kümeyle verilen aralık (%11,8–23,7) farkın değişkenliğini olduğundan dar gösteriyordu; 20 kümede aralık %8,3–27,1'e genişledi. Yöntemler arasındaki fark noktaların dağılımına belirgin biçimde bağlı; tek bir kümenin sonucu genellenmemeli. Kümeler aynı bina havuzundan ve aynı bölgeden seçildiği için bu sonuç da Kadıköy–Üsküdar senaryosuyla sınırlıdır.

## İlçe bazlı analiz (tohum 42)

`src/overlay.py`, rotanın her kenarını Kadıköy ve Üsküdar poligonlarıyla kesiştirir (`outputs/route_by_district.csv`). Ağ ilçe sınırlarının 1 km dışına kadar indirildiği için ilçelerin dışında kalan kısım ayrı bir satırdır.

| Yöntem | Kadıköy (km) | Üsküdar (km) | İlçe dışı (km) | Toplam (km) |
| --- | --- | --- | --- | --- |
| En yakın komşu | 25,50 (%33,1) | 49,67 (%64,5) | 1,80 (%2,3) | 76,96 |
| OR-Tools | 23,85 (%40,6) | 34,20 (%58,2) | 0,68 (%1,2) | 58,73 |

En yakın komşu ile OR-Tools arasındaki 18,2 km farkın yaklaşık 15,5 km'si Üsküdar'da, 1,7 km'si Kadıköy'de, 1,1 km'si ilçe dışında oluşuyor. Yani fark büyük ölçüde Üsküdar tarafında: en yakın komşunun sona bıraktığı uzak noktalar orada.

- **Sınır kuralı:** İlçe sınırı boyunca uzanan bir yol iki poligonun da sınırına değer. Bu parçalar yalnızca bir ilçeye yazılır (sıra: Kadıköy, sonra Üsküdar), aksi halde iki kez sayılırdı. İlk denemede bu hata vardı: ilçe toplamı rota uzunluğundan %0,9'a kadar fazla çıktı ve testle yakalandı. Sınır yollarının Kadıköy'e yazılması bir kuraldır, ölçüm değildir; OR-Tools rotasında bu kısım yaklaşık 0,5 km'dir.
- **Test:** İlçe km'lerinin toplamı çizilen rotanın uzunluğuna eşit olmalıdır; test bunu her iki yöntem için denetler.
- **Kenar dosyası:** `outputs/route_edges.geojson` rotanın her kenar geçişini yol türü alanlarıyla (`highway`, `road_group`, `name`, `length_m`) içerir. Aynı kenardan iki kez geçilirse iki satırdır. Yol grubuna göre km toplamları yukarıdaki yol türü tablosuyla aynıdır (test ediliyor).

**Noktaların ilçelere dağılımı:** `src/districts.py` noktaları ilçelerle birleştirir (`outputs/district_summary.csv`). 35 teslimat noktasının 13'ü Kadıköy'de, 22'si Üsküdar'da; ilçe dışında nokta yok. Depo Üsküdar'dadır.

| İlçe | Teslimat | Düğüm uzaklığı medyan (m) | Düğüm uzaklığı en çok (m) | 100 m üstü | Hızlı yol düğümü |
| --- | --- | --- | --- | --- | --- |
| Kadıköy | 13 | 39,9 | 114,5 | 1 (nokta 34) | 0 |
| Üsküdar | 22 | 24,6 | 81,2 | 0 | 1 (nokta 28) |

Kadıköy'de eşleşme mesafesi medyanı daha yüksek, ancak ilçe başına 13 ve 22 nokta ile tek bir nokta kümesi (tohum 42) söz konusu; bu fark genellenmemeli. Depo istatistiklere dahil değildir.

## Eczane senaryosu (gerçek veri)

Sentetik noktaların yerine OpenStreetMap'teki gerçek eczane konumları kullanıldı. Depo, yol ağı, nokta sayısı (35), tohumlar (42–46), süre sınırı (30 sn) ve iki yöntem aynıdır. Veri 14 Aralık 2026'da indirildi.

**Temizlik** (`src/pharmacies.py`, sorgular `sql/pharmacy_report.sql`, SQLite):

| Adım | Kayıt |
| --- | --- |
| Ham OSM kaydı | 830 |
| İlçe dışı (1 km tampondan gelen), çıkarıldı | 146 |
| Tekrar kayıt, çıkarıldı | 1 |
| Temiz kayıt | 683 |

Temiz kayıtların 489'u Kadıköy'de, 194'ü Üsküdar'da; 4'ünün adı yok. Bunlar OSM kayıt sayılarıdır, resmî eczane sayısı değildir. Tekrar kuralı: aynı ad 50 m içinde, ya da biri adsız iki kayıt 10 m içinde.

**Doğrulanmayan kayıtlar:** Temizlikten sonra 10 m içinde kalan 20 kayıt çifti var (`outputs/pharmacy_near_pairs.csv`). Yan yana eczaneler, eski kayıtlar ya da hatalı konumlar olabilir; bu veriden ayırt edilemediği için silinmedi.

**Rota sonuçları** (`src/pharmacy_route.py`):

| Tohum | En yakın komşu (km) | OR-Tools (km) | Fark |
| --- | --- | --- | --- |
| 42 | 68,50 | 54,60 | %20,3 |
| 43 | 63,05 | 50,28 | %20,3 |
| 44 | 52,53 | 45,91 | %12,6 |
| 45 | 65,89 | 54,46 | %17,3 |
| 46 | 67,30 | 50,34 | %25,2 |

Eczane kümelerinde fark %12,6–25,2 (medyan %20,3); aynı beş tohumla sentetik kümelerde %11,8–23,7 (medyan %16,6). Aralıklar büyük ölçüde örtüşüyor ve beş küme, iki veri türü arasında bir fark olduğunu söylemeye yetmez. OR-Tools rotası iki senaryoda da beş kümenin hepsinde daha kısa. Tohum 42'de 100 m eşiğini aşan ya da düğüm paylaşan kayıt yok.

## Yöntem

1. İlçe sınırları 1000 m tamponla genişletilip OSM sürüş ağı indirilir, EPSG:32635’e projekte edilir ve en büyük güçlü bağlı bileşen alınır (13.257 → 13.026 düğüm).
2. İlçe içindeki 46.798 bina arasından sabit tohumla 35 nokta seçilir. Depo, Acıbadem Cad. No:133’teki PTT yerleşkesidir (OSM way/85647851).
3. Noktalar Öklid mesafesine göre en yakın ağ düğümüne eşleştirilir (en yakın düğüm eşleştirme, nearest-node matching; `snap_points`, `src/network.py`). Yol kenarının geometrisi, yönü ve yol sınıfı bu adımda kullanılmaz.
4. Yönlü yol mesafesi matrisi Dijkstra ile hesaplanır ve tam sayıya yuvarlanır.
5. En yakın komşu ve OR-Tools (PATH_CHEAPEST_ARC + GUIDED_LOCAL_SEARCH) aynı matrisi çözer.
6. Rotalar gerçek yol kenarlarının geometrisiyle çizilir.

## Yapay zekâ kullanımı ve doğrulama

Kod, bir yapay zekâ asistanı (Claude) yardımıyla adım adım yazıldı; her adım gerçek veriyle çalıştırılıp çıktısı kontrol edildi.

Kontroller:

- Otomatik testler: her noktaya tam bir kez uğrama, matris geçerliliği, maliyetin matristen bağımsız hesaplanması, tekrar üretilebilirlik, ağın güçlü bağlılığı.
- 1 depo + 5 noktalı küçük matriste tüm turlar denenip OR-Tools sonucu gerçek optimumla karşılaştırıldı.
- Matris maliyeti ile çizilen rota uzunluğu karşılaştırıldı (sapma %0,06 ve altı).
- Depo düğümünün bağlandığı yollar ayrıca kontrol edildi (Acıbadem Caddesi, Çeçen Sokağı).
- Eşleşme mesafesi en yüksek noktalar (34 ve 28) uydu görüntüsünde ve düğümün bağlandığı yol türleriyle kontrol edildi.

Yapay zekânın yanıldığı örnekler:

- Kaydedilen ağdaki düğümde enlem/boylam alanı olduğunu varsayan bir kontrol komutu verdi. Komut `None None` yazdırınca varsayımın yanlış olduğu görüldü.
- Harita altlığı olarak CartoDB seçti; bu altlık artık API anahtarı istiyor. Deneme çalıştırmasındaki kütüphane uyarısıyla yakalandı ve OpenStreetMap altlığına geçildi.
- İlçe bazlı rota km'sini hesaplayan ilk kod, sınır boyunca uzanan yolları iki ilçeye birden yazdı; ilçe toplamı rota uzunluğundan %0,9'a kadar fazla çıktı. Toplam testiyle yakalandı ve her parça tek ilçeye yazılacak şekilde düzeltildi.

## Sınırlılıklar

- Ana senaryodaki teslimat noktaları sentetiktir; gerçek adres veya bina girişi değildir.
- Eczane senaryosundaki konumlar OSM kayıtlarıdır; güncellikleri doğrulanmadı ve gerçek bir dağıtım listesi değildir.
- Depo gerçek bir tesisin konumudur; rotalar PTT’nin operasyonunu temsil etmez.
- Maliyet yalnızca mesafedir. Trafik, süre, kapasite ve zaman penceresi modellenmez.
- En yakın düğüme eşleştirme gerçek bina girişini bulmaz ve noktanın bağlandığı yolun sınıfını etkileyebilir (ör. 28 numaralı nokta trunk sınıfı bir düğüme bağlandı).
- En yakın düğüm eşleştirme yol geometrisini, yönünü ve binaya erişimi dikkate almaz; nokta, bina cephesindeki yol yerine yakındaki başka bir yolun düğümüne bağlanabilir ve rota haritada binanın yanından veya arkasından geçiyor görünebilir. Bu, yöntemin bir sınırlılığıdır (bkz. Eşleşme kalitesi). Mesafe matrisine noktadan düğüme olan mesafe eklenmez.
- En yakın yol kenarı eşleştirme ve izdüşüm üzerinde çalışılıyor ancak uygulanmadı; bu README'deki tüm sonuçlar en yakın düğüm eşleştirmeye aittir.
- OSM sürüş filtresi erişim kısıtlarını tam yansıtmayabilir. Saha doğrulaması yapılmadı.
- Sonuçlar bu senaryoya özgüdür ve genellenemez.

## Veri

© OpenStreetMap contributors, ODbL. Yol ağı 12 Aralık 2026’da indirildi. Parametreler ve paket sürümleri `outputs/run_metadata.json` dosyasındadır. OSM sürekli değiştiği için yeniden indirmede sonuçlar farklılaşabilir.

## Çalıştırma

Windows, Python 3.12:

```
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python src/network.py
python src/quality.py
python src/routing.py
python src/analysis.py
python src/analysis.py seeds
python src/sensitivity.py
python src/overlay.py
python src/districts.py
python src/edges_export.py
python src/pharmacies.py
python src/pharmacy_route.py
python app.py
python src/web_data.py
python -m pytest -q
```

İnceleme betikleri (repo kökünden):

```
python scripts/check_point.py 34   # bir noktanın bağlandığı düğüm ve yollar
python scripts/check_depot.py      # depoya yakın yollar ve yol türü dağılımı
python src/find_depot.py           # çalışma alanındaki OSM postane kayıtları
```
