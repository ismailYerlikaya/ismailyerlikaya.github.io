---
title: "Unprotected admin functionality"
short_title: "Unprotected admin panel"
slug: unprotected-admin-functionality
order: 4
date: 2026-10-15
platform: "PortSwigger Academy"
lab_url: "https://portswigger.net/web-security/access-control/lab-unprotected-admin-functionality"
category: "Access Control"
difficulty: "Apprentice"
tags: [access-control, recon, owasp-a01]
description: "robots.txt dosyası gizli yönetim panelinin yolunu ele veriyor; panel hiçbir yetki kontrolü olmadan herkese açık."
tldr:
  vuln: "Yönetim panelinde eksik erişim kontrolü (broken access control)"
  impact: "Kimliği doğrulanmamış bir kullanıcının yönetici işlemleri yapabilmesi"
  root_cause: "Yönetim işlevleri yalnızca URL'nin gizliliğine güveniyor; sunucu tarafında rol kontrolü yok"
  fix: "Merkezi ve varsayılan olarak reddeden sunucu tarafı yetkilendirme"
---

## Senaryo

Lab'da korumasız bir yönetim paneli bulunuyor. Hedef, bu paneli bulup `carlos` kullanıcısını silmek.

## Keşif

Arayüzde yönetim paneline giden bir bağlantı yok. İlk bakılacak yerlerden biri, arama motorlarına hangi yolların taranmaması gerektiğini söyleyen `robots.txt`:

```http
GET /robots.txt HTTP/2
Host: <lab-id>.web-security-academy.net
```

```text
User-agent: *
Disallow: /administrator-panel
```

`robots.txt` bir erişim kontrolü değil, yalnızca tarayıcı botlara yönelik bir ricadır. Üstelik burada gizlenmek istenen yolu herkese açıkça ilan ediyor.

## Analiz

`/administrator-panel` oturum açmadan istendiğinde beklenen davranış `401`/`403` dönmek ya da giriş sayfasına yönlendirmektir. Gerçekte panel doğrudan yükleniyor; kullanıcı listesi ve silme işlemleri herkese açık. Sunucu tarafında herhangi bir rol kontrolü yapılmıyor.

## İstismar

Panelde `carlos` kullanıcısının yanındaki **Delete** bağlantısı şu isteği gönderiyor:

```http
GET /administrator-panel/delete?username=carlos HTTP/2
Host: <lab-id>.web-security-academy.net
```

Kullanıcı silinir ve lab çözülür.

> **UYARI** Durum değiştiren bir işlemin `GET` ile yapılması CSRF riskini de büyütür; başka bir sitedeki tek bir `<img>` etiketi bile bu isteği bir yöneticinin tarayıcısından tetikleyebilir.
{: .warning }

## Kök neden

Uygulama yönetim işlevlerini yalnızca URL'nin bilinmemesine (security through obscurity) dayanarak koruyor. Kimlik doğrulama ve yetkilendirme kontrolleri sunucu tarafında yok; yolu bilen herkes fiilen yönetici.

## Düzeltme

Yönetim altındaki **her** uç nokta sunucu tarafında oturum ve rol kontrolünden geçmeli. Kontrol tek ve merkezi bir noktada yapılmalı, varsayılan davranış erişimi reddetmek olmalı:

```javascript
// Express: /administrator-panel altındaki tüm rotalar için tek merkezi kontrol
function requireRole(role) {
  return (req, res, next) => {
    if (!req.session.user) return res.redirect('/login');
    if (req.session.user.role !== role) return res.sendStatus(403);
    next();
  };
}

app.use('/administrator-panel', requireRole('admin'));
```

Ek önlemler:

- Hassas yollar `robots.txt` içinde listelenmemeli; indekslenmesi istenmeyen sayfalar için `X-Robots-Tag: noindex` başlığı kullanılabilir.
- Durum değiştiren işlemler `POST` ya da `DELETE` ile yapılmalı ve CSRF token ile korunmalı.
- Mümkünse yönetim arayüzü ağ seviyesinde de (VPN, IP izin listesi) ayrıştırılmalı.

## Çıkarımlar

- Keşifte `robots.txt`, `sitemap.xml`, JavaScript dosyaları ve HTML yorumları gizli yolları sıkça ele verir.
- "Kullanıcı bu sayfayı göremiyor" ile "kullanıcı bu sayfaya erişemiyor" aynı şey değil; erişim kontrolü yalnızca sunucuda uygulanabilir.
- Bu sınıfın bir sonraki adımı, yolun tahmin edilemediği ama istemci tarafı kodda sızdırıldığı senaryolar.
