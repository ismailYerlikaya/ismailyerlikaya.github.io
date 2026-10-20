---
# Kopyala: _labs/05-kisa-baslik.md
title: "Lab'ın tam adı (platformdaki başlık)"
short_title: "Kısa başlık"            # ana sayfa terminalinde görünür
slug: kisa-baslik                     # URL: /labs/kisa-baslik/
order: 5                              # her yeni write-up'ta bir artır
date: 2026-10-20
platform: "PortSwigger Academy"       # HackTheBox, TryHackMe, VulnHub, CTF adı…
lab_url: "https://..."                # opsiyonel
category: "SQL Injection"             # filtre çipleri bu alandan oluşur
difficulty: "Apprentice"              # Apprentice/Practitioner/Expert ya da Easy/Medium/Hard
tags: [sqli, burp-suite]
description: "Tek cümlelik özet: zafiyet ne ve nasıl istismar edildi."
tldr:
  vuln: "Zafiyet sınıfı ve etkilenen parametre"
  impact: "Saldırganın elde ettiği"
  root_cause: "Kod seviyesindeki hata"
  fix: "Kalıcı düzeltme"
---

## Senaryo

Lab'ın amacı ve verilen bilgiler.

## Keşif

Saldırı yüzeyi, ilgili istekler.

```http
GET /path?param=value HTTP/2
Host: target
```

## Analiz

Kurulan hipotez ve nasıl doğrulandığı.

## İstismar

Adım adım PoC.

![Ekran görüntüsü açıklaması](/assets/images/labs/kisa-baslik/01.png)

> **NOT** Ek bilgi kutusu. Diğer türler: .tip  .warning  .danger
{: .note }

## Kök neden

Kod seviyesinde ne yanlış.

## Düzeltme

Kalıcı çözüm ve ek savunma katmanları.

## Çıkarımlar

- Öğrenilen 1
- Öğrenilen 2
