---
title: "Reflected XSS into HTML context with most tags and attributes blocked"
short_title: "Reflected XSS · WAF tag bypass"
slug: reflected-xss-most-tags-blocked
order: 17
date: 2026-12-06
platform: "PortSwigger Academy"
lab_url: "https://portswigger.net/web-security/cross-site-scripting/contexts/lab-html-context-with-most-tags-and-attributes-blocked"
category: "Cross-Site Scripting"
difficulty: "Practitioner"
tags: [xss, reflected-xss, waf-bypass, owasp-a03]
description: "WAF çoğu HTML etiketini ve özniteliğini engelliyor; fuzz ile izin verilen body etiketi ve onresize olayı bulunarak filtre atlatılıyor."
tldr:
  vuln: "`search` parametresinde reflected XSS, WAF engelli HTML bağlamı"
  impact: "Kurbanın tarayıcısında keyfi JavaScript çalıştırma"
  root_cause: "Kara liste yaklaşımıyla etiket/öznitelik filtreleme; `body` ve `onresize` listede yok"
  fix: "Çıktı kodlama, beyaz liste yaklaşımı ve Content Security Policy"
---

## Senaryo

Blog uygulamasının arama özelliği girdiyi HTML gövdesine yansıtıyor. Ancak bir WAF (Web Application Firewall) çoğu HTML etiketini ve özniteliğini engelliyor. Hedef, WAF'ı atlatarak `print()` fonksiyonunu çağıran bir XSS saldırısı gerçekleştirmek.

## Keşif

Standart bir `<script>alert(1)</script>` payload'ı denendiğinde WAF `400 Bad Request` ile `"Tag is not allowed"` mesajı döndürüyor:

```http
GET /?search=<script>alert(1)</script> HTTP/2
Host: <lab-id>.web-security-academy.net
```

```text
"Tag is not allowed"
```

WAF etiket bazlı bir kara liste uyguluyor. Hangi etiketlerin geçtiğini bulmak için fuzz yapılması gerekiyor.

## Analiz

### 1. Etiket fuzz'ı

Burp Intruder'da `/?search=<§§>` şeklinde bir istek hazırlanır. Payload listesi olarak PortSwigger XSS cheat sheet'indeki tüm HTML etiketleri yüklenir. `200 OK` döndüren etiketler izin verilen etiketlerdir.

Sonuç: `body` etiketi engellenmemiş.

### 2. Öznitelik fuzz'ı

Etiket belirlendikten sonra `/?search=<body §§=1>` ile olay öznitelikleri fuzz'lanır. Yine PortSwigger XSS cheat sheet'indeki olay listesi kullanılır.

Sonuç: `onresize` özniteliği engellenmemiş.

`<body onresize=...>` ancak mevcut sayfanın `<body>` etiketi zaten ayrıştırılmış olduğundan, enjekte edilen `<body>` etiketi doğrudan çalışmaz. `onresize` olayının tetiklenmesi için sayfanın boyutunun değişmesi gerekir; bu da exploit server üzerinden bir iframe ile sağlanır.

## İstismar

Exploit server'da Body kısmına şu yazılır:

```html
<iframe src="https://<lab-id>.web-security-academy.net/?search=%22%3E%3Cbody%20onresize=print()%3E" onload=this.style.width='100px'>
```

Akış:

1. Kurban exploit sayfasını açar; iframe lab sayfasını `<body onresize=print()>` payload'ıyla yükler.
2. `onload` tetiklendiğinde iframe genişliği `100px` olarak değiştirilir.
3. Boyut değişikliği `onresize` olayını tetikler.
4. `print()` çalışır.

**Store** → **Deliver exploit to victim** ile lab çözülür.

> **İPUCU** Fuzz sırasında hız sınırına takılmamak için Burp Intruder'da istek aralığını (throttle) ayarlamak faydalıdır. Alternatif olarak `ffuf` ile paralel fuzz yapılabilir.
{: .tip }

## Kök neden

WAF, bilinen etiketlerin bir kara listesini tutuyor; ancak `body` etiketi ve `onresize` özniteliği bu listede yer almıyor. Kara liste yaklaşımı doğası gereği eksiktir: yeni etiketler, nadir öznitelikler veya tarayıcıya özgü davranışlar her zaman listeyi atlama imkânı bırakır.

## Düzeltme

Doğru yaklaşım etiket filtreleme değil, çıktı kodlamadır. Girdi HTML bağlamına yazılırken `<`, `>`, `"`, `'` ve `&` karakterleri HTML varlıklarına dönüştürülmeli:

```python
from markupsafe import escape
result = f"<h1>Sonuç: {escape(user_input)}</h1>"
```

Ek savunma katmanları:

- **CSP** ile satır içi script ve olay öznitelikleri engellenebilir:

```http
Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'
```

- Eğer etiket filtreleme zorunluysa kara liste yerine **beyaz liste** kullanılmalı; yalnızca bilinen güvenli etiketler ve öznitelikler izin verilmeli.

## Çıkarımlar

- WAF atlatma testinde sistematik fuzz şarttır; PortSwigger XSS cheat sheet iyi bir başlangıç listesidir.
- Kara liste yaklaşımı her zaman eksik kalır; güvenlik için beyaz liste veya çıktı kodlama tercih edilmeli.
- `body` gibi yapısal etiketler bile olay öznitelikleri taşıyabilir; "zararsız" etiket varsayımı tehlikelidir.
