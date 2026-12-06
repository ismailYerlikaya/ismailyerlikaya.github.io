---
title: "Reflected XSS with some SVG markup allowed"
short_title: "Reflected XSS · SVG bypass"
slug: reflected-xss-svg-markup-allowed
order: 19
date: 2026-12-06
platform: "PortSwigger Academy"
lab_url: "https://portswigger.net/web-security/cross-site-scripting/contexts/lab-some-svg-markup-allowed"
category: "Cross-Site Scripting"
difficulty: "Practitioner"
tags: [xss, reflected-xss, svg, waf-bypass, owasp-a03]
description: "WAF çoğu etiketi engelliyor ancak bazı SVG elementlerine izin veriyor; svg ve animatetransform etiketleri ile onbegin olayı üzerinden XSS tetikleniyor."
tldr:
  vuln: "`search` parametresinde reflected XSS, SVG elementleri üzerinden WAF atlatma"
  impact: "Kurbanın tarayıcısında keyfi JavaScript çalıştırma"
  root_cause: "WAF'ın SVG alt elementlerini ve ilişkili olaylarını filtrelememesi"
  fix: "Çıktı kodlama, beyaz liste tabanlı sanitizer (DOMPurify) ve CSP"
---

## Senaryo

Blog uygulamasının arama özelliği girdiyi HTML gövdesine yansıtıyor. WAF çoğu HTML etiketini engelliyor ancak bazı SVG markup'larına izin veriyor. Hedef, izin verilen etiketlerle `alert()` çağıran bir XSS saldırısı gerçekleştirmek.

## Keşif

Standart XSS payload'ları WAF tarafından engelleniyor. Hangi etiketlerin geçtiğini bulmak için Burp Intruder ile etiket fuzz'ı yapılır:

```http
GET /?search=<§tag§> HTTP/2
```

`200 OK` döndüren etiketler arasında `svg` ve `animatetransform` bulunur.

## Analiz

`<svg>` tek başına kod çalıştıramaz; bir alt element ve olay özniteliği gerekir. İzin verilen olay özniteliklerini bulmak için ikinci bir fuzz turu yapılır:

```http
GET /?search=<svg><animatetransform+§event§=1> HTTP/2
```

Sonuç: `onbegin` özniteliği engellenmemiş.

`onbegin` SVG animasyon elementlerinin bir olayıdır ve animasyon başladığı anda — yani element DOM'a eklendiği anda — otomatik olarak tetiklenir. Kullanıcı etkileşimi gerekmez.

## İstismar

Arama kutusuna veya doğrudan URL'e şu payload yazılır:

```html
<svg><animatetransform onbegin=alert(1)>
```

```http
GET /?search=%3Csvg%3E%3Canimatetransform%20onbegin%3Dalert(1)%3E HTTP/2
```

Tarayıcı SVG elementini ayrıştırır, animasyon başlar ve `onbegin` olayı tetiklenerek `alert(1)` çalışır.

> **NOT** Bu payload kullanıcı etkileşimi gerektirmediğinden exploit server'a gerek yoktur; kurbanın hazırlanmış URL'yi açması yeterlidir.
{: .note }

## Kök neden

WAF, standart HTML etiketlerini kara listeye alırken SVG ad alanındaki `animatetransform` gibi alt elementleri ve bunlara özgü `onbegin` gibi olay özniteliklerini hesaba katmıyor. SVG ve MathML gibi yabancı ad alanları, kendi olay modellerini taşıdığından filtre kapsamı dışında kalıyor.

## Düzeltme

Etiket filtreleme yerine çıktı kodlama uygulanmalı:

```python
from markupsafe import escape
output = f"<h1>Sonuç: {escape(user_input)}</h1>"
```

Ek katmanlar:

- HTML sanitizasyonu gerekiyorsa DOMPurify gibi ayrıştırma tabanlı bir kütüphane kullanılmalı; SVG ve MathML ad alanlarını da kapsar.
- **CSP** ile satır içi olay öznitelikleri devre dışı bırakılabilir.

## Çıkarımlar

- SVG elementleri HTML içinde geniş bir saldırı yüzeyi sunar; `animate`, `set`, `animatetransform` gibi animasyon elementlerinin hepsi `onbegin`/`onend` olaylarını destekler.
- Fuzz'da yalnızca HTML etiketleri değil, SVG ve MathML ad alanlarındaki etiketler de test edilmeli.
- `onbegin` gibi SVG'ye özgü olaylar kullanıcı etkileşimi gerektirmez; bu da saldırının güvenilirliğini artırır.
