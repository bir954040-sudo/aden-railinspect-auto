# ADEN RailInspect Auto — Indian Railways P-Way Inspection Auto-Filler

Mobile-first inspection app built specifically for **ADEN/TKD, Delhi Division, Northern Railway (MTJ–OKA, Km 1479–1518)**.

## Download & Install Android APK
1. Go to the **Releases** tab on this GitHub repo (or download `ADEN-RailInspect-Auto.apk` from the latest release).
2. Tap `ADEN-RailInspect-Auto.apk` on your Android phone.
3. Allow **"Install from this source" / Unknown sources** if Android prompts.
4. Open **ADEN RailInspect Auto** — all 6,130 real TKD Excel asset records and 120 official TMS templates work **100% offline**!

## Features
- **17-Sheet Asset Register Engine (SheetJS)**: Pre-loaded with 6,130 real records from `New_AssetRegister_TKD.xlsx` + upload updated Excel files offline.
- **5 Isolated Line Tabs**: UP (Blue), DN (Emerald), 3rd (Purple), 4th (Amber), Loop/Yard (Teal) with adjacent-line quick selector.
- **8 IRPWM Inspection Modules**: Push Trolley, On-Foot, Rear Window, Footplate (Day/Night), P&C, Curve, LC Gate, LWR/SEJ/Bridge/Siding/OMS.
- **Field Productivity**: One-Click Auto-Fill, 12-chip Field Keypad, OHE Mast Stepper (`-2/-1/+1/+2`), Range Clubbing, Gang & Register Check Strip, Photo Capture with Canvas Auto-Watermark, Pending Carry-Forward tracker.
- **Voice Dictation (`hi-IN` & `en-IN`)**: Continuous hands-free mode with smart Km/Mast/Asset extraction.
- **TMS Copy Engine**: Chronological vs Topic-Wise TMS Box Mode, Copy Next Point helper, green tick tracker, 250-char live counter, 100% plain-text sanitizer.
- **6-Color Ink-Tank A4 PDF Export & WhatsApp Share**: Active Line Only or All-Lines Pack with watermarked photos and signature blocks.
- **Themes & Bilingual UI**: Daylight, Sunlight High-Contrast (Push Trolley), Night Footplate Dark, and English / Hindi (`EN / हिं`).

## Automatic APK Builds
Every push to `main` runs `.github/workflows/build-apk.yml` on GitHub Actions to compile and publish an updated `ADEN-RailInspect-Auto.apk` release automatically.
