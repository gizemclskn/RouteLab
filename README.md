# RouteLab

[![testler](https://github.com/gizemclskn/RouteLab/actions/workflows/tests.yml/badge.svg)](https://github.com/gizemclskn/RouteLab/actions/workflows/tests.yml)

**35 sentetik teslimat noktası, 20 farklı nokta kümesi: OR-Tools rotaları en yakın komşu rotalarından %5,7–24,2 daha kısa (medyan %14,5).**

Kadıköy–Üsküdar yol ağında tek araçlı, kapalı tur rotası. En yakın komşu yöntemi ile Google OR-Tools aynı mesafe matrisi, depo ve durak setiyle karşılaştırılır. Etkileşimli sayfada kullanıcı kendi duraklarını ekleyip aynı karşılaştırmayı kendi rotası için de yapabilir.

[![RouteLab rota simülasyonu](assets/simulasyon.gif)](https://gizemclskn.github.io/RouteLab/)

| Rotalar | Analiz |
| --- | --- |
| ![En yakın komşu ve OR-Tools rotaları](assets/harita.png) | ![Analiz sekmesi](assets/analiz.png) |

**Kendi rotam:** Kullanıcının durakları için kendi sırası, OR-Tools ve en yakın komşu yan yana.

![Kendi rotam: kullanıcının sırası, OR-Tools ve en yakın komşu karşılaştırması](assets/kendi-rotam.png)

**Etkileşimli sayfa:** https://gizemclskn.github.io/RouteLab/ (3B harita, aynı sabit hızla ilerleyen rota simülasyonu, hazır duraklar ya da kendi rotanı kurma, rota yaklaşımlarının karşılaştırması, analiz ve veri kalitesi sekmeleri; canlı konum veya trafik verisi içermez)

**ArcGIS Online haritası:** [https://arcg.is/1GPOaW2](https://arcg.is/1GPOaW2)

> Bu sayfadaki GIF ile QGIS ve ArcGIS haritaları eski eşleştirme yöntemiyle (en yakın düğüm) üretildi ve henüz yenilenmedi. Etkileşimli sayfanın verisi ve aşağıdaki sayılar yeni yönteme (en yakın yol kenarı) aittir.

## Sayfada üç rota kaynağı

Etkileşimli sayfa üç alternatiften birini gösterir:

- **Sentetik** ve **Eczaneler:** Bu README'deki hazır duraklar ve kayıtlı iki rota (OR-Tools, en yakın komşu). Rotalar gizlenebilir, silinip geri getirilebilir ya da "Kendi rotama kopyala" ile düzenlenmek üzere kopyalanabilir.
- **Kendi rotam:** Yalnızca kullanıcının eklediği duraklar görünür. İlk durak başlangıç ve bitiştir. Üç durak olunca aynı duraklar için OR-Tools ve en yakın komşu rotaları hesaplanır ve kullanıcının sırasıyla karşılaştırılır. Birden çok rota kaydedilebilir ve silinebilir.

**Durak ekleme:** Haritaya tıklanabilir, adres ya da yer adı aranabilir, koordinat veya uzun Google Haritalar bağlantısı yapıştırılabilir. Kısa bağlantılar (`maps.app.goo.gl`) tarayıcıda çözülemez. Aranan metin OpenStreetMap'in Nominatim servisine gönderilir; OSM'de olmayan kapı numaralarında konum yaklaşıktır ve sayfa bunu belirtir (`places.js`).

**Hesaplama:** Mesafeler tarayıcıda, aynı yol ağı ve aynı eşleştirme kurallarıyla bulunur (`router.js`, `outputs/web_network.json`); testler sonucu Python matrisiyle karşılaştırır. Rotalar yalnızca o tarayıcıda saklanır; başkaları görmez ve repodaki sonuçlar değişmez.

**En iyi rota analizi:** Aynı duraklar için şu yaklaşımlar denenir; en kısası öne çıkarılır, hepsi km, fark, en uzun ayak ve durak sırasıyla listelenir.

| Yaklaşım | Not |
| --- | --- |
| OR-Tools | Google'ın çözücüsünün WebAssembly derlemesi (`ortools.js`, `vendor/routing-wasm`). Python'daki ayarlar; süre sınırı ilk durak hariç 13 durağa kadar 1 sn, fazlasında 5 sn |
| En yakın komşu | Python'daki yöntemle aynı turu verir (test ediliyor) |
| En ucuz ekleme | Turu en az uzatan durağı ekler |
| En yakın komşu + 2-opt | İlk turu parça çevirerek kısaltır |
| Çok başlangıçlı arama | Her duraktan başlar; durak taşıma ve 2-opt |
| Yinelemeli arama | 13'ten çok durakta; sabit tohumlu rastgele değişikliklerle arar |
| Kesin çözüm (Held-Karp) | 13 durağa kadar; bulduğu tur bu yol ağında kanıtlı en kısadır |

OR-Tools dosyası büyüktür (tarayıcıya göre 10-16 MB) ve yalnızca "Kendi rotam"da ilk hesapta iner. 13'ten çok durakta sonuç kanıtlı optimum değildir.

## QGIS haritası

![QGIS ile hazırlanan RouteLab rota haritası](images/routelab_qgis_harita.png)

[PDF sürümü](images/routelab_qgis_harita.pdf)

## Üç ana bulgu

1. **OR-Tools denenen her nokta kümesinde daha kısa rota buldu.** 20 sentetik kümede fark %5,7–24,2, medyan %14,5.
2. **Ana senaryoda farkın neredeyse tamamı Üsküdar'da oluşuyor.** 14,2 km farkın yaklaşık 13,8 km'si (tohum 42).
3. **OSM eczane konumlarıyla da OR-Tools daha kısa.** 5 kümede fark %11,6–32,4, medyan %22,4.

## Veri akışı

```mermaid
flowchart LR
  A[OSM yol ağı ve binalar] --> B[Noktaları yol kenarına eşleştirme]
  E[OSM eczaneleri] --> F[Temizlik ve SQL] --> B
  B --> C[Mesafe matrisi] --> D[En yakın komşu / OR-Tools]
  D --> G[Analizler] --> H[Web sayfası ve ArcGIS]
```

## Sonuçlar

| Tohum | En yakın komşu (km) | OR-Tools (km) | Fark |
| --- | --- | --- | --- |
| 42 (ana) | 75,12 | 60,97 | %18,8 |
| 43 | 74,46 | 64,17 | %13,8 |
| 44 | 63,33 | 58,27 | %8,0 |
| 45 | 65,17 | 61,46 | %5,7 |
| 46 | 66,43 | 52,40 | %21,1 |

Bu tablo ilk beş kümeyi gösterir; 20 kümelik duyarlılık analizi aşağıdadır. Haritada ve analizlerde kullanılan ana tohum (42), 20 küme içinde farkın en büyük altıncı değerine (%18,8) sahiptir. Tipik değer olarak medyan (%14,5) okunmalıdır.

OR-Tools sonuçları optimum değil, 30 saniyelik süre sınırı içinde bulunan en iyi çözümlerdir. Süre sınırının etkisi ayrıca denendi (bkz. Duyarlılık analizi).

### Fark nereden geliyor (tohum 42)

En yakın komşu her adımda yalnızca bir sonraki en yakın noktaya baktığı için uzak noktaları sona bırakıyor. Üç uzun ayak (35→depo: 8,6 km, 28→35: 6,7 km, 9→33: 5,8 km) toplam 21,0 km, yani rotanın yaklaşık %28'i. OR-Tools rotasındaki en uzun ayak 4,7 km.

## Analizler (tohum 42)

- **Yola eşleşme mesafesi:** en az 6,6 m, medyan 12,2 m, en çok 54,9 m (depo). 100 m üstünde nokta yok.
- **Dolambaç oranı (depodan teslimata yol / kuş uçuşu):** en az 1,13, medyan 1,43, en çok 2,32 (nokta 28).
- **Yol türüne göre km:**

| Yol grubu | En yakın komşu | OR-Tools |
| --- | --- | --- |
| Ana yollar | 26,59 | 21,57 |
| Bağlantı yolları | 16,93 | 10,03 |
| Yerel yollar | 31,61 | 29,37 |

Yol grupları bu projeye özgü bir analiz tercihidir, OSM’nin resmî sınıflaması değildir.

## Harita incelemesi (eski yöntem)

Bu inceleme en yakın düğüm eşleştirme kullanılırken yapıldı ve yöntemin değiştirilmesine yol açtı. Buradaki uzaklıklar eski yönteme aittir.

Eşleşme mesafesi tablosundaki en uzak kayıtları ve depoyu uydu görüntüsü ve yol ağı verisiyle inceledim. Hiçbir nokta silinmedi; eşik üstündeki nokta işaretlendi.

- **Eşik aşımı:** Tablodaki 36 kayıt (35 teslimat noktası ve depo) içinde yalnızca 34 numaralı nokta 100 m eşiğini aştı (114,46 m).
- **34 numaralı nokta:** Uydu görüntüsünde nokta bir konut bloğunun içinde ve çevresinde demiryolu, otoyol ya da dere gibi bir engel görünmüyor. Eşleştiği düğüm Melih Cevdet Anday Sokağı ile Mektep Sokağı'nın (residential) kavşağı. Mesafe, noktanın blok ortasında olmasından ve eşleştirmenin yola değil en yakın düğüme yapılmasından kaynaklanıyor olabilir; noktanın en yakın yol kenarına uzaklığı bu incelemede ölçülmedi; sonradan ölçüldü: 24,27 m (bkz. Eşleştirme yöntemi).
- **28 numaralı nokta:** 38,69 m ile eşiğin altında, ancak eşleştiği düğüm trunk sınıfı bir yolda (Şile Otoyolu / Altunizade Köprüsü). Uydu görüntüsünde nokta otoyol ve rampa arasındaki dar bir yeşil şeritte. Eşik yalnızca mesafeyi ölçüyor; eşleşilen yolun noktaya erişim için makul olup olmadığını ölçmüyor. Bu nokta dolambaç oranının en yüksek olduğu nokta da (2,21); iki bulgu arasında bir bağ olup olmadığı ayrıca incelenmedi.
- **Depo:** 70,90 m ile eşiğin altında. Eşleştiği düğüm Acıbadem Caddesi (primary) ile Çeçen Sokağı (secondary) kavşağında. Depoya en yakın yol 54,9 m ile Erdem Sokağı, ancak eşleştirme düğüm bazlı olduğu için 70,9 m uzaktaki Acıbadem düğümü seçildi.
- **Servis yolları:** Ağda hiç `service` türü yok (OSMnx `drive` filtresinin sonucu olabilir); yol türü analizinde servis yolu km'si bu yüzden yok.

**Sonuç:** Düğüme eşleştirme, eşleşme mesafesini ve bağlanılan yolun sınıfını etkiliyordu. Bu nedenle kenara izdüşüm eşleştirmesine geçildi.

## Eşleştirme yöntemi: en yakın düğümden en yakın yol kenarına

**Sorun:** İlk sürüm her noktayı en yakın ağ düğümüne, yani çoğunlukla bir kavşağa bağlıyordu. Sokak ortasındaki bir bina başka bir yolun kavşağına düşebiliyor, rota da haritada binanın önünden değil yanından veya arkasından geçiyordu.

**Yeni yöntem** (`src/matching.py`):

1. Nokta, araçla durulabilecek en yakın yol kenarının geometrisine izdüşürülür. Hızlı yollar (`motorway`, `trunk` ve `_link` türleri), otobüs yolları, tüneller, köprüler ve `access=no/private` yollar durak yeri olamaz; rota buralardan yine geçebilir.
2. Kenar izdüşüm yerinden bölünür ve oraya bir durak düğümü eklenir. Matris, rota çizimi ve bütün analizler aynı bölünmüş ağı kullanır.
3. Çift yönlü yol iki yönde de bölünür; tek yönlü yolun yönü korunur. Var olan düğümler arasındaki mesafeler değişmez (test ediliyor).
4. Durağın noktaya uzaklığı (`snap_dist_m`) 100 m'yi aşarsa nokta işaretlenir. Eski yöntemin uzaklığı kıyas için `node_dist_m` alanında durur.

### Ana senaryoda etkisi (tohum 42)

| Ölçü (36 kayıt) | En yakın düğüm | En yakın kenar |
| --- | --- | --- |
| Durağa uzaklık, medyan (m) | 31,2 | 12,2 |
| Durağa uzaklık, en çok (m) | 114,5 (nokta 34) | 54,9 (depo) |
| 100 m üstü nokta | 1 | 0 |
| Hızlı yola bağlı nokta | 1 (nokta 28) | 0 |

34 numaralı nokta 114,5 m yerine 24,3 m'de, 28 numaralı nokta trunk sınıfı düğüm yerine 7,6 m'deki Hacı Reşit Paşa Sokağı'nda durur.

### Adreslerle doğrulama

OSM'de adresi (`addr:street`) yazılı ve sokağı ağda bulunan 5.563 binada, durağın adres sokağının binaya en yakın noktasından uzaklığı ölçüldü (`src/compare_matching.py`, `outputs/matching_accuracy.json`). Adres bilgisi eşleştirmede kullanılmaz.

| Durak hatası | En yakın düğüm | En yakın kenar |
| --- | --- | --- |
| Medyan (m) | 31,3 | 0,0 |
| 90. yüzdelik (m) | 82,3 | 34,5 |
| 10 m içinde | %10,4 | %80,2 |

- Durak 4.659 binada yeni yöntemle, 812 binada eski yöntemle adres sokağına belirgin biçimde (1 m'den fazla) daha yakın.
- Medyanın 0 olması yöntemin doğal sonucudur: doğru sokak seçildiğinde izdüşüm zaten o sokağın en yakın noktasıdır. Asıl bilgi, bunun binaların yaklaşık %80'inde gerçekleşmesidir.
- Yalnızca sokak adına bakılırsa eski yöntem önde görünür (4.653'e karşı 4.452 bina). Bu ölçü kavşağı kayırır: kavşak, değdiği bütün sokakların adını taşır ve binaya uzaklığı hesaba girmez.
- **Kalan hata:** Binaların yaklaşık %20'sinde en yakın yol, adresteki sokak değildir (köşe binalar, arka cepheler). Bina girişi verisi olmadan bu yöntem bunu çözemez.

### Rota uzunluğuna etkisi

Aynı ağ, nokta kümeleri ve süre sınırıyla (`outputs/matching_comparison.csv`; eski sonuçlar `*_node.csv` dosyalarında saklıdır):

- OR-Tools rotası 20 sentetik kümede medyan %2,3 uzadı (−%3,4 ile +%6,4 arası), 5 eczane kümesinde medyan %6,5 (+%4,5 ile +%9,8 arası). Olası neden, eski yöntemin aracın sokağa girip çıkmasını ve tek yönlü sokakları dolaşmasını saymamasıdır; bu katkı ayrıca ölçülmedi.
- OR-Tools'un en yakın komşuya göre avantajı 20 sentetik kümede medyan %17,0'dan %14,5'e indi, 5 eczane kümesinde %20,3'ten %22,4'e çıktı. OR-Tools bütün kümelerde hâlâ daha kısa.

## Duyarlılık analizi

`src/sensitivity.py` iki şeyi sınar; sonuçlar `outputs/sensitivity.csv` dosyasındadır.

**OR-Tools süre sınırı (tohum 42, aynı nokta kümesi):** 10, 30 ve 120 sn sürelerinin üçünde de OR-Tools aynı sonucu verdi: 60,97 km (en yakın komşuya göre %18,8 kısa). Bu, çözümün 10 saniyede değişmez hale geldiğini gösterir; optimum olduğunu göstermez. Bu yüzden "optimum" iddiası yapılmıyor.

**Nokta kümesi (20 tohum, 42–61, süre sınırı 30 sn):** OR-Tools rotası 20 kümenin hepsinde en yakın komşu rotasından kısa çıktı.

| | Fark (%) |
| --- | --- |
| En az | 5,7 (tohum 45) |
| Medyan | 14,5 |
| En çok | 24,2 (tohum 51) |

İlk beş kümede aralık %5,7–21,1, 20 kümede %5,7–24,2'dir. 100 m eşiğini aşan nokta 6 kümede var (toplam 8 nokta). Yöntemler arasındaki fark noktaların dağılımına belirgin biçimde bağlı; tek bir kümenin sonucu genellenmemeli. Kümeler aynı bina havuzundan ve aynı bölgeden seçildiği için bu sonuç da Kadıköy–Üsküdar senaryosuyla sınırlıdır.

## İlçe bazlı analiz (tohum 42)

`src/overlay.py`, rotanın her kenarını Kadıköy ve Üsküdar poligonlarıyla kesiştirir (`outputs/route_by_district.csv`). Ağ ilçe sınırlarının 1 km dışına kadar indirildiği için ilçelerin dışında kalan kısım ayrı bir satırdır.

| Yöntem | Kadıköy (km) | Üsküdar (km) | İlçe dışı (km) | Toplam (km) |
| --- | --- | --- | --- | --- |
| En yakın komşu | 24,61 (%32,7) | 49,49 (%65,8) | 1,07 (%1,4) | 75,17 |
| OR-Tools | 24,24 (%39,7) | 35,70 (%58,5) | 1,07 (%1,7) | 61,01 |

En yakın komşu ile OR-Tools arasındaki 14,2 km farkın yaklaşık 13,8 km'si Üsküdar'da, 0,4 km'si Kadıköy'de oluşuyor; ilçe dışı km aynı. Yani fark neredeyse tamamen Üsküdar tarafında: en yakın komşunun sona bıraktığı uzak noktalar orada.

- **Sınır kuralı:** İlçe sınırı boyunca uzanan bir yol iki poligonun da sınırına değer. Bu parçalar yalnızca bir ilçeye yazılır (sıra: Kadıköy, sonra Üsküdar), aksi halde iki kez sayılırdı. İlk denemede bu hata vardı: ilçe toplamı rota uzunluğundan %0,9'a kadar fazla çıktı ve testle yakalandı. Sınır yollarının Kadıköy'e yazılması bir kuraldır, ölçüm değildir.
- **Test:** İlçe km'lerinin toplamı çizilen rotanın uzunluğuna eşit olmalıdır; test bunu her iki yöntem için denetler.
- **Kenar dosyası:** `outputs/route_edges.geojson` rotanın her kenar geçişini yol türü alanlarıyla (`highway`, `road_group`, `name`, `length_m`) içerir. Aynı kenardan iki kez geçilirse iki satırdır. Yol grubuna göre km toplamları yukarıdaki yol türü tablosuyla aynıdır (test ediliyor).

**Noktaların ilçelere dağılımı:** `src/districts.py` noktaları ilçelerle birleştirir (`outputs/district_summary.csv`). 35 teslimat noktasının 13'ü Kadıköy'de, 22'si Üsküdar'da; ilçe dışında nokta yok. Depo Üsküdar'dadır.

| İlçe | Teslimat | Durak uzaklığı medyan (m) | Durak uzaklığı en çok (m) | 100 m üstü | Hızlı yola bağlı |
| --- | --- | --- | --- | --- | --- |
| Kadıköy | 13 | 13,9 | 36,6 | 0 | 0 |
| Üsküdar | 22 | 10,9 | 26,6 | 0 | 0 |

Kadıköy'de eşleşme mesafesi medyanı biraz daha yüksek, ancak ilçe başına 13 ve 22 nokta ile tek bir nokta kümesi (tohum 42) söz konusu; bu fark genellenmemeli. Depo istatistiklere dahil değildir.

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
| 42 | 66,56 | 57,06 | %14,3 |
| 43 | 69,33 | 53,83 | %22,4 |
| 44 | 56,99 | 50,40 | %11,6 |
| 45 | 76,46 | 58,00 | %24,1 |
| 46 | 78,22 | 52,85 | %32,4 |

Eczane kümelerinde fark %11,6–32,4 (medyan %22,4); aynı beş tohumla sentetik kümelerde %5,7–21,1 (medyan %13,8). Aralıklar örtüşüyor ve beş küme, iki veri türü arasında bir fark olduğunu söylemeye yetmez. OR-Tools rotası iki senaryoda da beş kümenin hepsinde daha kısa. Tohum 42'de 100 m eşiğini aşan ya da durak paylaşan kayıt yok.

## Yöntem

1. İlçe sınırları 1000 m tamponla genişletilip OSM sürüş ağı indirilir, EPSG:32635’e projekte edilir ve en büyük güçlü bağlı bileşen alınır (13.257 → 13.026 düğüm).
2. İlçe içindeki 46.798 bina arasından sabit tohumla 35 nokta seçilir. Depo, Acıbadem Cad. No:133’teki PTT yerleşkesidir (OSM way/85647851).
3. Noktalar, durulabilecek en yakın yol kenarına izdüşürülür ve kenar oradan bölünerek ağa durak düğümü eklenir (nearest-edge matching; `src/matching.py`).
4. Yönlü yol mesafesi matrisi Dijkstra ile hesaplanır ve tam sayıya yuvarlanır.
5. En yakın komşu ve OR-Tools (PATH_CHEAPEST_ARC + GUIDED_LOCAL_SEARCH) aynı matrisi çözer.
6. Rotalar gerçek yol kenarlarının geometrisiyle çizilir.

## Yapay zekâ kullanımı ve doğrulama

Kod, bir yapay zekâ asistanı (Claude) yardımıyla adım adım yazıldı; her adım gerçek veriyle çalıştırılıp çıktısı kontrol edildi.

Kontroller:

- Otomatik testler: her noktaya tam bir kez uğrama, matris geçerliliği, maliyetin matristen bağımsız hesaplanması, tekrar üretilebilirlik, ağın güçlü bağlılığı.
- 1 depo + 5 noktalı küçük matriste tüm turlar denenip OR-Tools sonucu gerçek optimumla karşılaştırıldı.
- Matris maliyeti ile çizilen rota uzunluğu karşılaştırıldı (sapma %0,07'nin altında).
- Sayfadaki rota hesabı Python mesafe matrisiyle, kesin çözüm de küçük matrislerde bütün turları denemekle karşılaştırıldı (otomatik test). Tarayıcıdaki OR-Tools elle denendi: 35 sentetik durakta Python ile aynı uzunluğu verdi; otomatik testi yok.
- Eşleştirme, 5.563 binanın OSM adresiyle karşılaştırıldı.
- Yöntem değişmeden önce ağ yeniden indirildi ve eski mesafe matrisinin birebir aynı çıktığı doğrulandı.
- Eski yöntemde eşleşme mesafesi en yüksek noktalar (34 ve 28) uydu görüntüsünde ve düğümün bağlandığı yol türleriyle kontrol edildi.

Yapay zekânın yanıldığı örnekler:

- Kaydedilen ağdaki düğümde enlem/boylam alanı olduğunu varsayan bir kontrol komutu verdi. Komut `None None` yazdırınca varsayımın yanlış olduğu görüldü.
- Harita altlığı olarak CartoDB seçti; bu altlık artık API anahtarı istiyor. Deneme çalıştırmasındaki kütüphane uyarısıyla yakalandı ve OpenStreetMap altlığına geçildi.
- İlçe bazlı rota km'sini hesaplayan ilk kod, sınır boyunca uzanan yolları iki ilçeye birden yazdı; ilçe toplamı rota uzunluğundan %0,9'a kadar fazla çıktı. Toplam testiyle yakalandı ve her parça tek ilçeye yazılacak şekilde düzeltildi.

## Sınırlılıklar

- Ana senaryodaki teslimat noktaları sentetiktir; gerçek adres veya bina girişi değildir.
- Eczane senaryosundaki konumlar OSM kayıtlarıdır; güncellikleri doğrulanmadı ve gerçek bir dağıtım listesi değildir.
- Depo gerçek bir tesisin konumudur; rotalar PTT’nin operasyonunu temsil etmez.
- Maliyet yalnızca mesafedir. Trafik, süre, kapasite ve zaman penceresi modellenmez.
- En yakın kenara eşleştirme gerçek bina girişini bulmaz; adresli binaların yaklaşık %20'sinde en yakın yol adresteki sokak değildir.
- Noktadan yoldaki durağa olan mesafe rota uzunluğuna eklenmez. Bölünmüş (refüjlü) yollarda yalnızca en yakın şerit yönü kullanılır.
- Aracın çift yönlü sokakta durduğu yerden geri dönebildiği varsayılır; dönüş yasakları modellenmez.
- OSM sürüş filtresi erişim kısıtlarını tam yansıtmayabilir. Saha doğrulaması yapılmadı.
- Tarayıcıdaki OR-Tools bir topluluk derlemesidir (`vendor/routing-wasm`), Google'ın resmî yayını değildir; süre sınırı kısa olduğu için sonucu Python'dakinden farklı olabilir.
- Sonuçlar bu senaryoya özgüdür ve genellenemez.

## Veri

© OpenStreetMap contributors, ODbL. Yol ağı 12 Aralık 2026’da indirildi. Parametreler ve paket sürümleri `outputs/run_metadata.json` dosyasındadır. Overpass sorguları bu tarihlerin OSM anlık görüntüsüne sabitlenmiştir (`src/network.py`); `data/` silinse de aynı ağ ve bina havuzu iner. İlçe sınırları Nominatim'den güncel hâliyle gelir.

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
python src/web_network.py
python src/compare_matching.py
python -m pytest -q
```

Etkileşimli sayfayı yerelde açmak için `python -m http.server` çalıştırıp `http://localhost:8000` adresine gidin. `router.js`, `solver.js` ve `places.js` testleri için Node.js gerekir; kurulu değilse atlanır.

İnceleme betikleri (repo kökünden):

```
python scripts/check_point.py 34   # bir noktanın durağı ve bağlandığı yol
python scripts/check_depot.py      # depoya yakın yollar ve yol türü dağılımı
python src/find_depot.py           # çalışma alanındaki OSM postane kayıtları
```
