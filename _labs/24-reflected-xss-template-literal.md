---
title: "Reflected XSS into a template literal with angle brackets, single, double quotes, backslash and backticks Unicode-escaped"
short_title: "Reflected XSS · template literal"
slug: reflected-xss-template-literal
order: 24
date: 2026-12-06
platform: "PortSwigger Academy"
lab_url: "https://portswigger.net/web-security/cross-site-scripting/contexts/lab-javascript-template-literal-angle-brackets-single-double-quotes-backslash-backticks-unicode-escaped"
category: "Cross-Site Scripting"
difficulty: "Practitioner"
tags: [xss, reflected-xss, template-literal, javascript-context, owasp-a03]
description: "Arama terimi JavaScript template literal'ine yansıtılıyor; açısal parantezler, tırnak işaretleri ve ters eğik çizgi Unicode ile kaçışlansa da ${} ifade sözdizimi etkisiz bırakılmamış."
tldr:
  vuln: "`search` parametresinde reflected XSS (JavaScript template literal bağlamı)"
  impact: "Kurbanın tarayıcısında keyfi JavaScript çalıştırma"
  root_cause: "Template literal'deki `${}` ifade interpolasyonu sözdizimi kaçışlanmamış"
  fix: "Template literal bağlamında `$` karakterinin `{` öncesinde kaçışlanması veya template literal yerine güvenli birleştirme kullanılması"
---

## Senaryo

Blog uygulamasının arama sonuçları sayfasında aranan terim bir JavaScript template literal'ine yansıtılıyor. Hedef, bu yansımayı kullanarak `alert()` fonksiyonunu çağırmak.

## Keşif

Arama yapıldığında terim bir `<script>` bloğu içinde template literal'e yazılıyor:

```http
GET /?search=test HTTP/2
Host: <lab-id>.web-security-academy.net
```

Yanıttaki ilgili JavaScript bloğu:

```javascript
var message = `0 search results for 'test'`;
document.getElementById('searchMessage').innerText = message;
```

Girdi, backtick (`` ` ``) ile sınırlanan bir template literal'in içinde.

## Analiz

Farklı karakterlerin nasıl işlendiğini test etmek için özel karakterler gönderilir:

| Girdi | Çıktı | Yorum |
|---|---|---|
| `<` | `<` | Unicode kaçışlanmış |
| `>` | `>` | Unicode kaçışlanmış |
| `"` | `"` | Unicode kaçışlanmış |
| `'` | `'` | Unicode kaçışlanmış |
| `` ` `` | ``` | Unicode kaçışlanmış |
| `\` | `\` | Unicode kaçışlanmış |
| `${7*7}` | `${7*7}` | **Kaçışlanmamış!** |

Açısal parantezler, tırnak işaretleri, backtick ve ters eğik çizgi Unicode ile kaçışlanıyor. Template literal'den çıkmak mümkün değil. Ancak `$`, `{` ve `}` karakterleri **olduğu gibi** bırakılıyor.

Template literal'lerin temel özelliği `${expression}` sözdizimi ile ifade interpolasyonu desteklemesidir. `${}` içindeki her şey JavaScript kodu olarak değerlendirilir.

## İstismar

Arama terimine doğrudan bir template literal ifadesi yazılır:

```http
GET /?search=${alert(1)} HTTP/2
```

Sunucu bu değeri template literal'e yerleştirir:

```javascript
var message = `0 search results for '${alert(1)}'`;
```

JavaScript motoru `${alert(1)}` ifadesini değerlendirir ve `alert(1)` çalışır.

> **İPUCU** Bu bağlamda herhangi bir şeyden "çıkmaya" gerek yoktur. Template literal'in kendi özelliği olan ifade interpolasyonu doğrudan kod çalıştırmaya olanak tanır. Bu, tüm XSS payload'ları arasında en kısa ve en temiz olanlardan biridir.
{: .tip }

## Kök neden

Sunucu, template literal'den çıkılmasını önlemek için backtick ve diğer sözdizimsel karakterleri kaçışlıyor ancak template literal'lerin `${...}` ile **ifade interpolasyonu** desteklediğini gözden kaçırıyor. `$` ve `{` karakterleri kaçışlanmadığı için saldırgan template literal'in kendi mekanizmasını kullanarak kod çalıştırabiliyor.

## Düzeltme

Template literal bağlamında `$` karakteri `{` ile yan yana geldiğinde kaçışlanmalıdır:

```javascript
// Zafiyetli
var message = `0 search results for '${userInput}'`;

// Güvenli: kullanıcı girdisini template literal'e koymayın
var message = '0 search results for \'' + escapeJS(userInput) + '\'';
```

Veya girdi, DOM API'leri ile güvenli şekilde yazılmalıdır:

```javascript
document.getElementById('searchMessage').textContent = '0 search results for \'' + userInput + '\'';
```

`textContent`, değeri metin olarak yazar ve HTML/JS yorumlaması yapmaz.

Ek savunma katmanları:

- CSP ile satır içi script'lerin çalışması engellenebilir.
- Kullanıcı girdisi hiçbir zaman JavaScript kodu bağlamına doğrudan yazılmamalıdır.

## Çıkarımlar

- Template literal'ler (`\`...\``) normal string'lerden farklıdır; `${...}` ile ifade interpolasyonu destekler ve bu özellik kaçışlama stratejisinde hesaba katılmalıdır.
- Kaçışlama, bağlamın tüm tehlikeli sözdizimlerini kapsamalıdır. Backtick kaçışlamak template literal'den çıkmayı engeller, ancak `${}` interpolasyonunu engellemez.
- En güvenli yaklaşım, kullanıcı girdisini JavaScript kodu bağlamına hiç yazmamaktır. `textContent`, `setAttribute` gibi DOM API'leri veriyi kod olarak yorumlamaz.
