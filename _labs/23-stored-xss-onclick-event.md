---
title: "Stored XSS into onclick event with angle brackets and double quotes HTML-encoded and single quotes and backslash escaped"
short_title: "Stored XSS · onclick event"
slug: stored-xss-onclick-event
order: 23
date: 2026-12-06
platform: "PortSwigger Academy"
lab_url: "https://portswigger.net/web-security/cross-site-scripting/contexts/lab-onclick-event-angle-brackets-double-quotes-html-encoded-single-quotes-backslash-escaped"
category: "Cross-Site Scripting"
difficulty: "Practitioner"
tags: [xss, stored-xss, event-handler, html-encoding, owasp-a03]
description: "Yorum formundaki website alanı onclick olay işleyicisine yazılıyor; sunucu JS düzeyinde kaçışlama yapsa da HTML öznitelik bağlamının önce HTML kod çözmesi uygulaması atlama imkanı sağlıyor."
tldr:
  vuln: "Yorum website alanında stored XSS (onclick olay işleyicisi bağlamı)"
  impact: "Yorumu görüntüleyen her kullanıcının tarayıcısında keyfi JavaScript çalıştırma"
  root_cause: "HTML öznitelik bağlamında HTML varlıklarının JS motorundan önce çözülmesi hesaba katılmamış"
  fix: "Önce JS string kaçışlaması, ardından HTML öznitelik kodlaması; mümkünse satır içi olay işleyicilerinden kaçınma"
---

## Senaryo

Blog uygulamasının yorum formunda bir website alanı bulunuyor. Bu alanın değeri, yorumcunun adının yanındaki bağlantının `onclick` olay işleyicisine yazılıyor. Hedef, bir yorum aracılığıyla `alert()` fonksiyonunu çalıştıran bir stored XSS saldırısı gerçekleştirmek.

## Keşif

Bir yorum gönderildiğinde website alanına girilen değer, yorumcunun adının yanındaki `<a>` etiketinde `onclick` özniteliğine yerleştiriliyor:

```html
<a id="author" href="https://test.com" onclick="var tracker={track(){'https://test.com'}};tracker.track();">yorumcu</a>
```

Kullanıcı girdisi bir JavaScript string literal'inin içine gömülüyor, ancak bu string aynı zamanda bir HTML özniteliğinin değeri.

## Analiz

Farklı karakterlerin nasıl işlendiğini test etmek için özel karakterler içeren bir website değeri gönderilir:

| Girdi | Çıktı | Yorum |
|---|---|---|
| `<` | `&lt;` | HTML kodlanmış |
| `"` | `&quot;` | HTML kodlanmış |
| `'` | `\'` | Ters eğik çizgi ile kaçışlanmış |
| `\` | `\\` | Ters eğik çizgi ile kaçışlanmış |

Açısal parantezler ve çift tırnak HTML kodlanıyor, tek tırnak ve ters eğik çizgi ise JS düzeyinde kaçışlanıyor. Doğrudan JS string'inden çıkmak mümkün görünmüyor.

Ancak kritik bir nokta var: **HTML öznitelik değerleri, tarayıcı tarafından önce HTML kod çözmesine tabi tutulur, ardından JS motoruna iletilir.** Yani `&apos;` gibi bir HTML varlığı, öznitelik değerinde `'` olarak çözülür ve JS motoru bunu gerçek bir tek tırnak olarak görür. Sunucu `&apos;` dizisini bir bütün olarak kaçışlamaz çünkü içinde `'` veya `\` karakteri yoktur.

## İstismar

Website alanına aşağıdaki değer girilir:

```text
http://foo?&apos;-alert(1)-&apos;
```

Sunucu bu değeri kaçışlamadan yazar çünkü `&apos;` dizisi sunucunun aradığı `'` veya `\` karakterlerini içermez. Sonuçta oluşan HTML:

```html
onclick="var tracker={track(){'http://foo?&apos;-alert(1)-&apos;'}};tracker.track();"
```

Tarayıcı bu özniteliği işlerken önce HTML kod çözmesi uygular:

```javascript
var tracker={track(){'http://foo?'-alert(1)-''}};tracker.track();
```

JS motoru `'http://foo?'` string'ini görür, ardından `-alert(1)-` ifadesini bir aritmetik işlem olarak değerlendirir ve `alert(1)` çalışır.

Yorumcu adına tıklandığında alert penceresi açılır.

> **NOT** Bu teknik, HTML bağlam ile JS bağlam arasındaki kod çözme sıralamasına dayanır. `&apos;` yerine `&#39;` veya `&#x27;` gibi diğer HTML varlıkları da aynı şekilde çalışır.
{: .note }

## Kök neden

Sunucu, JS string bağlamındaki tehlikeli karakterleri (`'`, `\`) doğru şekilde kaçışlıyor ancak çıktının bir HTML özniteliği içinde olduğunu hesaba katmıyor. HTML ayrıştırıcısı öznitelik değerini JS motoruna vermeden önce HTML varlıklarını çözer; bu da kaçışlama katmanını atlamaya olanak tanır.

## Düzeltme

İç içe bağlamlarda kodlama sırası **içten dışa** olmalıdır:

1. Önce JS string kaçışlaması uygulanır (`'` → `\'`, `\` → `\\`)
2. Ardından sonuç HTML öznitelik kodlamasından geçirilir

```python
import html
import json

website_js_escaped = json.dumps(website)[1:-1]  # JS string kaçışlaması
website_safe = html.escape(website_js_escaped, quote=True)  # HTML kodlama
```

Daha iyi bir yaklaşım, satır içi olay işleyicilerinden tamamen kaçınmaktır:

- Olay dinleyicilerini JavaScript dosyasında `addEventListener` ile bağlamak
- Kullanıcı verisini `data-*` özniteliklerinde tutmak ve JS'den okumak
- CSP ile satır içi script'leri engellemek

## Çıkarımlar

- İç içe bağlamlarda (HTML özniteliği içinde JS, JS içinde URL vb.) her katman için ayrı ve doğru sırada kodlama gerekir.
- HTML ayrıştırıcısı her zaman JS motorundan önce çalışır; bu, HTML varlıklarının JS kaçışlamasını atlatmak için kullanılabileceği anlamına gelir.
- Satır içi olay işleyicileri bu tür karmaşık bağlam sorunlarına zemin hazırlar; harici JS dosyaları ve `addEventListener` tercih edilmeli.
