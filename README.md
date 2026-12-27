# ismailyerlikaya.github.io

Web uygulama güvenliği üzerine lab write-up'ları, zafiyet araştırmaları (advisory) ve teknik notlar.
Jekyll + GitHub Pages; framework yok, tek CSS ve tek JS dosyası.

## Yapı

| Yol | İçerik | URL |
|---|---|---|
| `_labs/` | Lab write-up'ları | `/labs/<slug>/` |
| `_research/` | Koordineli bildirimi tamamlanmış bulgular | `/research/<slug>/` |
| `_posts/` | Blog / kısa notlar | `/blog/YYYY/AA/GG/<başlık>/` |
| `_data/profile.yml` | Rol, "şu an", deneyim, eğitim, sertifika, odak alanları, stack, kayan konu şeridi | Ana sayfa, Hakkımda |
| `cv.pdf` | CV; güncellemek için aynı adla üzerine yaz | `/cv.pdf` |
| `_data/projects.yml` | Projeler listesi | `/projects/` |
| `_templates/` | Kopyalanacak hazır şablonlar (yayınlanmaz) | — |

## Yeni içerik ekleme

1. **Write-up:** `_templates/lab.md` dosyasını `_labs/05-kisa-baslik.md` olarak kopyala, front matter'ı doldur, `order` değerini bir artır.
2. **Advisory:** `_templates/advisory.md` dosyasını `_research/` altına kopyala. Yalnızca üreticiyle koordineli bildirim süreci tamamlandıktan sonra yayımla. Research bölümü ana sayfada ilk advisory eklendiğinde otomatik olarak görünür.
3. **Blog:** `_templates/post.md` dosyasını `_posts/YYYY-AA-GG-kisa-baslik.md` olarak kopyala.

Ekran görüntüleri `assets/images/labs/<slug>/` altına konur; yazıdaki görsellere tıklanınca büyütülür.
Yayınlamadan önce oturum çerezleri, token'lar, gerçek IP'ler ve kişisel veriler maskelenmeli.

### Süslü parantez içeren payload'lar

Jekyll, yazılardaki çift süslü parantezli ifadeleri şablon kodu sanıp siler. Böyle bir payload'ı `raw` ile sar:

```text
{% raw %}{{7*7}}{% endraw %}
```

### Markdown ekstraları

```markdown
> **NOT** Bilgi kutusu.          ← .note | .tip | .warning | .danger
{: .note }
```

- Kod bloklarına dil verilirse (```` ```http ````, ```` ```bash ````…) başlıkta dil etiketi ve kopyala butonu otomatik çıkar.
- `##` / `###` başlıkları sağdaki içindekiler menüsünü otomatik oluşturur.
- `<kbd>Ctrl</kbd>` klavye tuşu olarak görünür.

## Site özellikleri

- `Ctrl/⌘ + K` veya `/` ile komut paleti: tüm write-up, advisory, yazı ve sayfalarda arama (`/search.json`).
- Karanlık / aydınlık tema (tercih hatırlanır), mobil uyumlu menü.
- Write-up'larda TL;DR kutusu, okuma ilerleme çubuğu, içindekiler + aktif bölüm takibi, başlık bağlantıları.
- Labs arşivinde kategori filtreleri ve anlık metin filtresi.
- `/.well-known/security.txt` (RFC 9116), RSS (`/feed.xml`), sitemap ve Open Graph görseli.
- `prefers-reduced-motion` açıkken tüm animasyonlar kapanır.

## Yerel önizleme

```bash
bundle install
bundle exec jekyll serve
```

Ruby kurulu değilse Docker ile:

```bash
docker run --rm -it -p 4000:4000 -v "$PWD":/srv -w /srv ruby:3.3 \
  bash -c "bundle install && bundle exec jekyll serve --host 0.0.0.0"
```

Ardından `http://localhost:4000`.

## Yayınlama

GitHub Pages, `main` dalını depo kökünden yayınlar; `main`'e yapılan her push yeni bir dağıtım başlatır.
