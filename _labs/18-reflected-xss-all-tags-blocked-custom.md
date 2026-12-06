---
title: "Reflected XSS into HTML context with all tags blocked except custom ones"
short_title: "Reflected XSS · Custom tag bypass"
slug: reflected-xss-all-tags-blocked-custom
order: 18
date: 2026-12-06
platform: "PortSwigger Academy"
lab_url: "https://portswigger.net/web-security/cross-site-scripting/contexts/lab-html-context-with-all-standard-tags-blocked"
category: "Cross-Site Scripting"
difficulty: "Practitioner"
tags: [xss, reflected-xss, custom-tags, waf-bypass, owasp-a03]
description: "WAF tüm standart HTML etiketlerini engelliyor ancak özel (custom) etiketlere izin veriyor; onfocus ve fragment yönlendirmesi ile XSS tetikleniyor."
tldr:
  vuln: "`search` parametresinde reflected XSS, özel etiketlerle WAF atlatma"
  impact: "Kurbanın tarayıcısında keyfi JavaScript çalıştırma"
  root_cause: "WAF yalnızca bilinen standart etiketleri engelliyor; özel element adları filtrede yok"
  fix: "Çıktı kodlama; etiket filtreleme yerine bağlam duyarlı kaçışlama"
---

## Senaryo

Blog uygulamasının arama özelliği girdiyi HTML gövdesine yansıtıyor. WAF tüm standart HTML etiketlerini engelliyor. Hedef, bu filtreyi atlatarak `alert(document.cookie)` çağıran bir XSS saldırısı gerçekleştirmek.

## Keşif

Bilinen etiketler (`<script>`, `<img>`, `<svg>`, `<body>` vb.) denendiğinde WAF hepsini engelliyor:

```text
"Tag is not allowed"
```

Ancak HTML spesifikasyonu tanınmayan etiketlere (custom elements) izin verir. `<xss>`, `<foo>`, `<custom>` gibi uydurma etiketler `200 OK` ile geçiyor.

## Analiz

Özel bir etiket enjekte edilebildiğine göre, olay özniteliği eklenebilir mi sorusuna geçilir. Test:

```http
GET /?search=<xss+onfocus=alert(1)> HTTP/2
```

WAF bu isteği de geçiriyor. Ancak elementin odaklanabilmesi (`onfocus` tetiklenebilmesi) için iki koşul gerekli:

1. `tabindex` özniteliği — elementi klavye ile odaklanılabilir yapar.
2. URL fragment'ı (`#id`) — tarayıcı sayfayı yüklerken o `id`'ye sahip elemente otomatik odaklanır.

## İstismar

Exploit server'da Body kısmına şu yazılır:

```html
<script>
location = 'https://<lab-id>.web-security-academy.net/?search=<xss id=x onfocus=alert(document.cookie) tabindex=1>#x'
</script>
```

Akış:

1. Kurban exploit sayfasını açar.
2. JavaScript, kurbanı lab URL'ine yönlendirir; `search` parametresinde özel etiket, URL sonunda `#x` fragment'ı bulunur.
3. Sunucu sayfaya `<xss id=x onfocus=alert(document.cookie) tabindex=1>` yazar.
4. Tarayıcı `#x` fragment'ını görür ve `id="x"` olan elemente odaklanır.
5. `onfocus` tetiklenir → `alert(document.cookie)` çalışır.

**Store** → **Deliver exploit to victim** ile lab çözülür.

> **NOT** `tabindex` özniteliği herhangi bir HTML elementini odaklanılabilir yapar. Fragment yönlendirmesi (`#id`) ise kullanıcı etkileşimi gerektirmeden otomatik odaklanma sağlar; bu kombinasyon WAF atlatmada sık kullanılır.
{: .note }

## Kök neden

WAF, standart HTML etiketlerinin bir listesini tutuyor ve yalnızca bunları engelliyor. HTML spesifikasyonu `-` içeren ya da tamamen uydurma etiket adlarına izin verdiğinden, listede olmayan herhangi bir özel element adı filtreyi atlıyor. Olay öznitelikleri de engellenmediğinden XSS tamamlanıyor.

## Düzeltme

Etiket filtreleme güvenilir bir savunma değildir; doğru yaklaşım çıktı kodlamadır:

```python
from markupsafe import escape
output = f"<h1>Sonuç: {escape(user_input)}</h1>"
```

Ek katmanlar:

- **CSP** satır içi script çalışmasını ve olay özniteliklerini engelleyebilir.
- Eğer HTML filtreleme zorunluysa, DOMPurify gibi ayrıştırma tabanlı bir sanitizer kullanılmalı; regex veya string eşleştirme tabanlı filtreler her zaman atlatılabilir.

## Çıkarımlar

- Standart etiketlerin tamamı engellendiğinde bile özel elementler XSS vektörü olabilir.
- `tabindex` + URL fragment kombinasyonu kullanıcı etkileşimi gerektirmeden `onfocus` tetiklemeye olanak tanır.
- WAF kara listesi ne kadar geniş olursa olsun, çıktı kodlamanın yerini tutmaz.
