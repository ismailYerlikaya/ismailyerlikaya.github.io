---
title: "DOM XSS in jQuery selector sink using a hashchange event"
short_title: "DOM XSS · jQuery selector"
slug: dom-xss-jquery-selector-hashchange
order: 8
date: 2026-12-06
platform: "PortSwigger Academy"
lab_url: "https://portswigger.net/web-security/cross-site-scripting/dom-based/lab-jquery-selector-hash-change-event"
category: "Cross-Site Scripting"
difficulty: "Apprentice"
tags: [xss, dom-xss, jquery, hashchange, exploit-server, owasp-a03]
description: "Blog başlığına otomatik kaydırma yapan jQuery kodu, location.hash değerini $() seçicisine filtresiz veriyor; hash değiştiğinde jQuery HTML oluşturarak kod çalıştırılmasına izin veriyor."
tldr:
  vuln: "`location.hash` kaynağında DOM-based XSS (jQuery `$()` sink, `hashchange` event)"
  impact: "Kurbanın tarayıcısında keyfi JavaScript çalıştırma"
  root_cause: "jQuery `$()` fonksiyonuna kullanıcı kontrollü girdi verildiğinde, `<` ile başlayan değerler HTML olarak ayrıştırılıyor"
  fix: "Kullanıcı girdisini `$()` seçicisine vermemek; `document.querySelector` veya açık doğrulama kullanmak"
---

## Senaryo

Blog uygulamasının ana sayfasında bir otomatik kaydırma özelliği bulunuyor: URL'deki hash (`#`) değeri bir blog başlığıyla eşleştiğinde sayfa o gönderiye kaydırılıyor. Kod, `location.hash` değerini jQuery `$()` fonksiyonuna filtresiz aktarıyor. Hedef, kurbanın tarayıcısında `print()` fonksiyonunu çağıran bir exploit teslim etmek.

## Keşif

Ana sayfanın kaynağında aşağıdaki JavaScript bloğu bulunuyor:

```javascript
$(window).on('hashchange', function(){
    var post = $('section.blog-list h2:contains(' + decodeURIComponent(window.location.hash.slice(1)) + ')');
    if (post) post.get(0).scrollIntoView();
});
```

Sayfa ayrıca jQuery 1.8.2 ve jQuery Migrate 1.4.1 kütüphanelerini yüklüyor.

## Analiz

Kod akışı:

1. `$(window).on('hashchange', ...)` — URL'deki `#` (hash) değeri değiştiğinde tetiklenir.
2. `window.location.hash.slice(1)` — hash'in `#` işaretinden sonrasını alır (**source**: `location.hash`).
3. `decodeURIComponent(...)` — URL kodlamasını çözer.
4. `$('section.blog-list h2:contains(' + INPUT + ')')` — değeri jQuery seçicisine birleştirir (**sink**: `$()`).
5. `scrollIntoView()` — eşleşen başlığa kaydırır.

Normal kullanımda `#Swipe Left Please` hash'i, o başlığı içeren `<h2>` elementini bulur ve sayfayı oraya kaydırır.

Ancak jQuery'nin `$()` fonksiyonu çift amaçlıdır:

| Girdi | Davranış |
|---|---|
| `$('h2:contains(test)')` | CSS seçicisi — element arar |
| `$('<img src=x>')` | HTML string'i — **element oluşturur** |

Girdi `<` ile başladığında jQuery bunu HTML olarak yorumlar ve DOM elementi oluşturur. Bu davranış jQuery 1.x ve 2.x sürümlerinde varsayılandır.

**Source'un özelliği:** `location.hash` (URL'deki `#` sonrası) sunucuya gönderilmez. Bu nedenle sunucu tarafı filtreleme ve WAF'lar bu saldırıyı göremez.

**hashchange kısıtı:** Olay yalnızca hash **değiştiğinde** tetiklenir. Sayfayı doğrudan `#payload` ile açmak olayı tetiklemeyebilir çünkü hash değişmedi, baştan öyle yüklendi. Bu nedenle exploit, hash'i dinamik olarak değiştiren bir mekanizma gerektirir.

## İstismar

Lab bir exploit sunucusu sağlıyor. Exploit sayfasının gövdesine aşağıdaki iframe yerleştirilir:

```html
<iframe src="https://<lab-id>.web-security-academy.net/#" onload="this.src+='<img src=x onerror=print()>'">
```

Akış adım adım:

1. Kurban exploit sayfasını ziyaret eder.
2. `<iframe>` lab sayfasını `#` (boş hash) ile yükler.
3. Sayfa yüklenir, `onload` tetiklenir.
4. `this.src += '<img src=x onerror=print()>'` iframe'in URL'ini değiştirir: `.../#` → `.../#<img src=x onerror=print()>`.
5. Hash değiştiği için lab sayfasındaki `hashchange` olayı tetiklenir.
6. jQuery `$('... h2:contains(<img src=x onerror=print()>)')` ifadesini işler.
7. `<img src=x onerror=print()>` HTML olarak ayrıştırılır, `<img>` elementi oluşturulur.
8. `src=x` yükleme başarısız olur, `onerror` tetiklenir, `print()` çalışır.

Exploit sunucusunda **Store** → **Deliver exploit to victim** tıklanır.

> **NOT** Bu lab `alert()` değil `print()` istiyor. Bazı tarayıcılar çapraz kaynaklı iframe'lerde `alert()` çağrısını engeller; `print()` bu kısıtlamadan etkilenmez ve PoC olarak kabul edilir.
{: .note }

## Kök neden

jQuery'nin `$()` fonksiyonuna kullanıcı kontrollü girdi aktarılıyor. Eski jQuery sürümlerinde `$()` hem CSS seçicisi hem HTML ayrıştırıcı olarak çalışır; saldırgan HTML vererek DOM'a keyfi element enjekte edebilir.

```javascript
// Zafiyetli: kullanıcı girdisi doğrudan $() içinde
var post = $('h2:contains(' + userInput + ')');
```

## Düzeltme

Kullanıcı girdisi `$()` seçicisine asla doğrudan verilmemeli. Güvenli alternatif, `document.querySelectorAll` ile seçim yapıp metni manuel karşılaştırmaktır:

```javascript
$(window).on('hashchange', function(){
    var target = decodeURIComponent(window.location.hash.slice(1));
    var headings = document.querySelectorAll('section.blog-list h2');
    headings.forEach(function(h2) {
        if (h2.textContent === target) {
            h2.scrollIntoView();
        }
    });
});
```

Ek savunma:

- jQuery 3.x sürümüne geçmek riski azaltır; 3.x `$()` fonksiyonunda HTML ayrıştırma için string'in açıkça `<` ile başlaması gerekir ve `:contains()` içindeki HTML otomatik ayrıştırılmaz.
- Hash değerinin beklenen formatta olduğunu (yalnızca alfanümerik ve boşluk) doğrulamak ek güvenlik sağlar.

## Çıkarımlar

- jQuery'nin `$()` fonksiyonu çift amaçlıdır ve bu özellik özellikle eski sürümlerde yaygın bir DOM XSS kaynağıdır.
- `location.hash` sunucuya gitmez; WAF ve sunucu tarafı filtreleme bu saldırıyı yakalayamaz.
- Exploit teslim mekanizması (iframe + onload) gerçek saldırılarda yaygındır; `hashchange` gibi olaya bağlı tetikleme mantığını anlamak, exploit zincirini kurmanın anahtarıdır.
