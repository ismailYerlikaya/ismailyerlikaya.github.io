---
title: "Reflected XSS into a JavaScript string with single quote and backslash escaped"
short_title: "Reflected XSS · JS string, script kırma"
slug: reflected-xss-js-string-single-quote-backslash-escaped
order: 21
date: 2026-12-06
platform: "PortSwigger Academy"
lab_url: "https://portswigger.net/web-security/cross-site-scripting/contexts/lab-javascript-string-single-quote-and-backslash-escaped"
category: "Cross-Site Scripting"
difficulty: "Practitioner"
tags: [xss, reflected-xss, javascript-context, owasp-a03]
description: "Girdi, JavaScript string'i içinde yansıtılıyor; tek tırnak ve ters eğik çizgi kaçışlanıyor ancak HTML düzeyinde script bloğu kapatılarak filtre atlatılıyor."
tldr:
  vuln: "`search` parametresinde reflected XSS, JavaScript string bağlamında `</script>` ile blok kırma"
  impact: "Kurbanın tarayıcısında keyfi JavaScript çalıştırma"
  root_cause: "JS düzeyinde kaçışlama yapılıyor ancak HTML düzeyinde `</script>` dizisi engellenmiyor"
  fix: "HTML bağlamı için `<` ve `/` karakterlerinin de kodlanması; bağlam duyarlı çıktı kodlama"
---

## Senaryo

Blog uygulamasının arama özelliği, aranan terimi bir JavaScript string'i içinde yansıtıyor. Uygulama tek tırnak (`'`) ve ters eğik çizgi (`\`) karakterlerini kaçışlıyor. Hedef bu filtreyi atlatarak `alert()` çağırmak.

## Keşif

Arama terimi `test` girildiğinde sayfa kaynağında şu görülür:

```html
<script>
    var searchTerms = 'test';
    document.write(...)
</script>
```

Girdi, bir JavaScript string literali içine yerleştirilmiş.

## Analiz

Klasik JavaScript string çıkış denemeleri:

| Girdi | Sunucunun yazdığı | Sonuç |
|---|---|---|
| `test'` | `test\'` | `'` kaçışlandı, string kapanmadı |
| `test\'` | `test\\'` | İlk `\` kaçışlandı ama ikinci `\` tekrar `'`'ı kaçışlıyor |
| `test\` | `test\\` | `\` kaçışlandı |

Hem `'` hem `\` kaçışlandığından JS string bağlamından çıkmak mümkün değil.

Ancak **HTML ayrıştırıcısı JavaScript ayrıştırıcısından önce çalışır**. Tarayıcı HTML'i ayrıştırırken `</script>` dizisini gördüğünde script bloğunu kapatır — JavaScript motorunun string bağlamını umursamaz. Sunucu `<` ve `/` karakterlerini kodlamıyor.

## İstismar

Payload:

```text
</script><script>alert(1)</script>
```

Arama kutusuna yazıldığında sayfa kaynağı:

```html
<script>
    var searchTerms = '</script><script>alert(1)</script>';
    ...
</script>
```

Tarayıcı bunu şöyle işler:

1. `</script>` — mevcut script bloğu kapanır (içindeki JS hatası verir ama önemsiz).
2. `<script>alert(1)</script>` — yeni bir script bloğu, `alert(1)` çalışır.

```http
GET /?search=%3C/script%3E%3Cscript%3Ealert(1)%3C/script%3E HTTP/2
```

> **NOT** Bu teknik, JS string kaçışlamasının ne kadar sağlam olduğundan bağımsız olarak çalışır. HTML ayrıştırıcısı her zaman önce gelir ve `</script>` ile bloğu kapatır. Bu nedenle JS bağlamındaki kaçışlama tek başına yeterli bir savunma değildir.
{: .note }

## Kök neden

Uygulama JavaScript seviyesinde doğru kaçışlama yapıyor (`'` → `\'`, `\` → `\\`) ancak HTML seviyesinde `<` ve `/` karakterlerini kodlamıyor. Tarayıcıda HTML ayrıştırıcısı JavaScript motorundan önce çalıştığından, `</script>` dizisi JS string bağlamını yok sayarak script bloğunu sonlandırır.

## Düzeltme

JavaScript string bağlamında girdi yazılırken **hem** JS kaçışlaması **hem** HTML kodlaması uygulanmalı:

```python
import json
from markupsafe import escape

safe_value = escape(json.dumps(user_input))
output = f"<script>var searchTerms = {safe_value};</script>"
```

Daha güvenli yaklaşım, değeri bir `data-*` özniteliğine HTML kodlanmış olarak yazmak ve JavaScript'ten oradan okumaktır:

```html
<input type="hidden" id="search-data" data-terms="{% raw %}{{ user_input | e }}{% endraw %}">
<script>
  var searchTerms = document.getElementById('search-data').dataset.terms;
</script>
```

## Çıkarımlar

- JS string kaçışlaması ve HTML kodlaması birbirinin yerini tutmaz; ikisi birlikte uygulanmalı.
- HTML ayrıştırıcısının JS motorundan önce çalışması, `</script>` vektörünü JS filtrelemesine karşı bağışık kılar.
- Test sırasında JS string'den çıkamıyorsanız, bir üst bağlama (HTML) çıkmayı deneyin.
