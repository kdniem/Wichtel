# Wichtel

Wichteln für die Familie, ganz ohne Anmeldung. Eine Person gründet die Familie und teilt den Link. Alle anderen treten mit Namen und 4-stelliger PIN bei, pflegen Wunschlisten (Preis, Link, Notiz), reservieren heimlich Geschenke, erstellen per KI einen Big-Head-Avatar aus einem Foto und losen am Ende aus.

## Aufbau

- **Frontend:** Vite, React, TypeScript (`src/`), Hash-Routing, hostbar auf GitHub Pages
- **Backend:** Supabase (`supabase/`)
  - `migrations/0001_init.sql`: Tabellen, RLS ohne Policies (kein direkter Tabellenzugriff)
  - `migrations/0002_rpc.sql`: alle Funktionen als `SECURITY DEFINER`-RPCs, geprüft per Sitzungs-Token (nur der SHA-256-Hash liegt in der DB, PINs als bcrypt)
  - `functions/generate-avatar`: Foto an OpenAI (Bildbearbeitung), Ergebnis in den Storage-Bucket `avatars`. Das Foto wird nicht gespeichert.
  - `functions/link-preview`: Titel, Bild und Preis aus einem Wunsch-Link
  - `tests/draw_test.sql`: prüft Login, Reservierung (für den Besitzer unsichtbar), Rechte und 300 Auslosungen mit Ausschlüssen

## Entwickeln

```bash
npm install
cp .env.example .env.local   # Supabase-URL und Publishable Key eintragen
npm run dev
```

## Einrichtung

1. Supabase-Projekt anlegen, Migrationen `0001` und `0002` ausführen.
2. Edge Functions deployen (`supabase functions deploy generate-avatar link-preview --no-verify-jwt`).
3. OpenAI-Key als Secret setzen: `supabase secrets set OPENAI_API_KEY=...` (optional `OPENAI_IMAGE_MODEL`). Ohne Key zeigt die App eine Platzhalterfigur und eine freundliche Fehlermeldung.
4. GitHub Pages: Settings, Pages, Source „GitHub Actions“. Der Workflow baut bei jedem Push auf `main`.

Der Publishable Key in `.env.production` ist für den Browser gedacht. Daten schützen RLS und die Token-Prüfung in den Funktionen.

## Sicherheit und Datenschutz

- Familienlink mit nicht erratbarem Code (`tanne-k7x9q2`), PIN-Sperre nach 5 Fehlversuchen für 15 Minuten
- Wer wen gezogen hat, sieht nur die jeweilige Person, auch die Admin nicht
- Avatare sind über zufällige Pfade öffentlich lesbar, Originalfotos werden nicht abgelegt
