---
title: "Stored XSS into HTML context with nothing encoded"
short_title: "Stored XSS · HTML context"
slug: stored-xss-html-context
order: 11
date: 2026-12-06
platform: "PortSwigger Academy"
lab_url: "https://portswigger.net/web-security/cross-site-scripting/stored/lab-html-context-nothing-encoded"
category: "Cross-Site Scripting"
difficulty: "Apprentice"
tags: [xss, stored-xss, owasp-a03]
description: "Blog yorum alanına girilen içerik hiçbir kodlama uygulanmadan veritabanında saklanıp sayfada gösteriliyor; tek bir script etiketiyle sayfayı ziyaret eden herkesin tarayıcısında kod çalıştırılabiliyor."
tldr:
  vuln: "Yorum gövdesinde stored XSS (HTML gövde bağlamı)"
  impact: "İlgili blog yazısını görüntüleyen her kullanıcının oturumunda keyfi JavaScript çalıştırma"
  root_cause: "Yorum içeriği depolanırken ve görüntülenirken çıktı kodlaması uygulanmıyor"
  fix: "HTML çıktı kodlama, otomatik kaçışlayan şablonlar ve derinlemesine savunma olarak CSP"
---

## Senaryo

Blog uygulamasının yorum özelliği, kullanıcıların yazılara yorum bırakmasına izin veriyor. Hedef, yorum fonksiyonu üzerinden tüm ziyaretçilerin tarayıcısında `alert()` çağıran bir stored XSS saldırısı gerçekleştirmek.

## Keşif

Bir blog yazısının altında yorum formu bulunuyor. Form, `POST` isteğiyle yorum gövdesini, kullanıcı adını, e-posta adresini ve isteğe bağlı web sitesini gönderiyor:

```http
POST /post/comment HTTP/2
Host: <lab-id>.web-security-academy.net
Content-Type: application/x-www-form-urlencoded

csrf=<token>&postId=1&comment=test+comment&name=attacker&email=a@b.com&website=
```

Yorum kaydedildikten sonra blog yazısı yeniden yüklendiğinde yorum, sayfanın HTML gövdesinde doğrudan görünüyor:

```html
<section class="comment">
    <p>test comment</p>
</section>
```

## Analiz

Reflected XSS'ten farklı olarak burada girdi yalnızca yanıta yansımıyor; sunucuda **kalıcı olarak depolanıyor** ve sayfayı ziyaret eden herkese sunuluyor. Bu fark saldırının etkisini önemli ölçüde artırır: kurbanın özel bir bağlantıyı açması gerekmez, blog yazısını ziyaret etmesi yeterlidir.

Yorum alanına özel karakterler gönderip yanıtı inceleyerek kodlama durumu kontrol edilebilir:

```text
Yorum: xss9k2<>"'/
```

```html
<p>xss9k2<>"'/</p>
```

Hiçbir karakter kodlanmamış. `<` ve `>` aynen yazılıyor; yeni HTML etiketleri enjekte edilebilir.

## İstismar

Yorum gövdesine bir `<script>` etiketi yazılması yeterli:

```text
Yorum: <script>alert(1)</script>
```

Form doldurulup gönderildikten sonra blog yazısına geri dönülür. Sayfa yüklendiğinde tarayıcı enjekte edilen script etiketini çalıştırır ve `alert` penceresi açılır.

Bu saldırı **stored** olduğu için payload veritabanında saklanır. Blog yazısını bundan sonra ziyaret eden **herkes** aynı script'i çalıştırır — saldırganın kurbanla etkileşime girmesine gerek yoktur.

> **NOT** Stored XSS, reflected XSS'ten daha tehlikelidir: kurbanın özel bir bağlantıyı açması gerekmez, payload sayfayı ziyaret eden herkesi etkiler. Bug bounty programlarında genellikle daha yüksek şiddette değerlendirilir.
{: .note }

## Kök neden

Uygulama, kullanıcı tarafından girilen yorum içeriğini veritabanına kaydederken ve HTML çıktısına yazarken hiçbir kodlama uygulamıyor:

```php
// Kayıt
$db->insert('comments', ['body' => $_POST['comment'], ...]);

// Görüntüleme — zafiyetli
echo '<p>' . $comment['body'] . '</p>';
```

## Düzeltme

Yorum veritabanında düz metin olarak saklanabilir; ancak HTML'e yazılırken bağlama uygun kodlama zorunludur:

```php
// Güvenli
echo '<p>' . htmlspecialchars($comment['body'], ENT_QUOTES | ENT_HTML5, 'UTF-8') . '</p>';
```

Ek savunma katmanları:

- **Otomatik kaçışlayan şablon motorları** (Twig, Blade, Jinja2) varsayılan olarak HTML kodlama uygular.
- **Content Security Policy** satır içi script'leri engelleyerek enjekte edilen etiketleri etkisiz kılar.
- Stored XSS'in etkisini sınırlamak için oturum çerezleri `HttpOnly` ve `SameSite` ile işaretlenmeli.

## Çıkarımlar

- Stored XSS, reflected XSS ile aynı kök nedene (eksik çıktı kodlama) sahiptir ama etkisi çok daha geniştir: tek bir payload tüm ziyaretçileri etkiler.
- Yorum, profil, forum gibi kullanıcı tarafından oluşturulan içeriklerin gösterildiği her nokta stored XSS için potansiyel saldırı yüzeyi oluşturur.
- Girdi doğrulama (ör. yorum uzunluğu sınırı) XSS'e karşı yeterli değildir; çıktı kodlama asıl düzeltmedir.
