---
title: "Neden yazıyorum: bu günlüğün formatı"
description: "Burada neler yayımlanacak, her write-up hangi iskeleti izleyecek ve neden savunma tarafı olmadan bir write-up'ı eksik sayıyorum."
tags: [meta, methodology]
---

Bir konuyu gerçekten anlayıp anlamadığımı sınamanın en iyi yolu, onu başka birinin tekrar üretebileceği kadar açık yazmak. Bir lab'ı çözmek birkaç dakika sürebilir; neden çalıştığını, hangi varsayımın yanlış olduğunu ve açığın nasıl kalıcı olarak kapatılacağını anlatmak çok daha fazlasını gerektirir. Bu site o ikinci kısım için var.

## Burada neler yayımlanacak?

- **[Labs]({{ '/labs/' | relative_url }})** — Başta PortSwigger Web Security Academy olmak üzere çözdüğüm lab'ların uçtan uca write-up'ları.
- **[Research]({{ '/research/' | relative_url }})** — Kendi bulduğum zafiyetler; koordineli bildirim süreci tamamlandıktan sonra, teknik ayrıntılarıyla birlikte.
- **Blog** — Write-up formatına sığmayan teknikler, araç notları ve öğrendiklerim.

## Bir write-up'ın anatomisi

Her write-up aynı iskeleti izler. Böylece hem okuması kolay olur hem de aylar sonra döndüğümde aradığımı hızla bulurum.

| Bölüm | Cevapladığı soru |
|---|---|
| TL;DR | Zafiyet ne, etkisi ne, nasıl kapatılır? |
| Keşif | Saldırı yüzeyi nerede, hangi istekler önemli? |
| Analiz | Hangi hipotez kuruldu, nasıl doğrulandı? |
| İstismar | Etkiyi kanıtlayan en küçük PoC ne? |
| Kök neden | Kod seviyesinde ne yanlış? |
| Düzeltme | Kalıcı çözüm ve ek savunma katmanları neler? |

Son iki bölüm benim için en önemlisi. Savunma tarafı olmayan bir write-up yalnızca bir tarif olarak kalır; neden çalıştığını ve nasıl kapatılacağını anlatmayan bir çözüm bir sonraki benzer hatayı bulmaya yardım etmez.

## Çalışma döngüsü

```text
observe → hypothesize → verify → exploit → explain → fix
```

Döngünün her adımı write-up'larda ayrı bir başlık olarak yer alıyor. Yeni içerikleri [RSS]({{ '/feed.xml' | relative_url }}) üzerinden takip edebilir, sitenin herhangi bir yerinde <kbd>Ctrl</kbd> + <kbd>K</kbd> ile arama yapabilirsin.
