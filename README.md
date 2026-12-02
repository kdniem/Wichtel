# Wichtel

Wichteln für die Familie, ganz ohne Anmeldung. Eine Person gründet die Familie und teilt den Link. Alle anderen treten mit Namen und 4-stelliger PIN bei, pflegen Wunschlisten (Preis, Link, Notiz), reservieren heimlich Geschenke, erstellen per KI einen Big-Head-Avatar aus einem Foto und losen am Ende aus.

## Aufbau

- **Frontend:** Vite, React, TypeScript (`src/`), Hash-Routing, hostbar auf GitHub Pages
- **Backend:** Supabase (`supabase/`)
  - `migrations/0001_init.sql`: Tabellen, RLS ohne Policies (kein direkter Tabellenzugriff)
  - `migrations/0002_rpc.sql`: alle Funktionen als `SECURITY DEFINER`-RPCs, geprüft per Sitzungs-Token (nur der SHA-256-Hash liegt in der DB, PINs als bcrypt)
  - `functions/generate-avatar`: Foto an OpenAI (Bildbearbeitung), Ergebnis in den Storage-Bucket `avatars`. Das Foto wird nicht gespeichert.
  - `functions/link-preview`: Titel, Bild und Preis aus einem Wunsch-Link
  - `migrations/0004_wish_visibility.sql`: Einstellung für die Admin, ob alle alle Wunschlisten sehen oder nur die der gezogenen Person (in der Datenbank erzwungen)
  - `migrations/0003_hardening.sql`: Rate-Limits, längere Codes, eskalierende PIN-Sperre, Avatar-Kostenbremse
  - `tests/draw_test.sql`: prüft Login, Reservierung (für den Besitzer unsichtbar), Rechte und 300 Auslosungen mit Ausschlüssen
  - `tests/hardening_test.sql`: prüft Sperren, Limits und Constraints
  - `tests/visibility_test.sql`: prüft die Sichtbarkeit der Wunschlisten, auch für die Admin

## Entwickeln

```bash
npm install
cp .env.example .env.local   # Supabase-URL und Publishable Key eintragen
npm run dev
```

## Einrichtung

1. Supabase-Projekt anlegen, Migrationen `0001` bis `0004` ausführen.
2. Edge Functions deployen (`supabase functions deploy generate-avatar link-preview --no-verify-jwt`).
3. KI-Avatare sind standardmäßig aus (Foto-Upload im Frontend ausgeblendet). Zum Einschalten `VITE_AVATARS=on` im Build setzen und den OpenAI-Key als Secret setzen: `supabase secrets set OPENAI_API_KEY=...` (optional `OPENAI_IMAGE_MODEL`). Ohne Key zeigt die App eine Platzhalterfigur und eine freundliche Fehlermeldung.
4. GitHub Pages: Settings, Pages, Source „GitHub Actions“. Der Workflow baut bei jedem Push auf `main`.

Der Publishable Key in `.env.production` ist für den Browser gedacht (er steht ohnehin im ausgelieferten JavaScript). Niemals ins Repo gehören der OpenAI-Key, der `service_role`-Key und das Datenbank-Passwort.

## Sicherheit: Annahmen und Grenzen

Das Repo und der Publishable Key sind öffentlich, jeder kann jede Funktion direkt aufrufen. Deshalb gilt: Geschützt wird in der Datenbank, nicht im Frontend.

**Was schützt**
- Alle Tabellen haben RLS ohne Policies, der Browser-Key kommt nicht direkt an Daten. Alles läuft über Funktionen, die ein Sitzungs-Token prüfen (nur der Hash liegt in der DB, höchstens 10 Sitzungen pro Person). PINs sind bcrypt-Hashes.
- Familiencode mit ca. 53 Bit Zufall (`tanne-k7x9q2m4pa`), damit er sich nicht durchprobieren lässt.
- PIN-Sperre nach 5 Fehlversuchen, die sich verdoppelt (15 Minuten bis 6 Stunden). Die Admin kann sie per PIN-Reset aufheben.
- Missbrauchsbremsen für anonyme Endpunkte: höchstens 20 neue Familien pro Stunde, 300 Beitritte pro Stunde, Avatare höchstens 6 pro Person, 30 pro Familie und 150 insgesamt pro Tag.
- `link-preview` und `generate-avatar` verlangen ein gültiges Token. `link-preview` lehnt interne Ziele ab (kein localhost, keine IPs, DNS-Prüfung, Weiterleitungen werden einzeln geprüft).
- Links in Wünschen müssen mit `http(s)://` beginnen, Bilder mit `https://` (per Datenbank-Constraint). React escaped alle Ausgaben, die Seite hat eine Content-Security-Policy.

**Was nicht geschützt ist (bewusst so, bitte wissen)**
- Wer den Familienlink hat, kann beitreten und sieht, je nach Einstellung der Admin, alle Wunschlisten oder nur die seiner gezogenen Person (Einstellung unter „Mehr“, nur für die Admin). Link nur in der Familie teilen.
- Die Admin kann per PIN-Reset als eine andere Person einsteigen und deren Wichtelkind sehen. Die Person merkt das, weil sie abgemeldet wird. Wer die Datenbank verwaltet, sieht ohnehin alles.
- Mit dem Familiencode kann jemand die PIN einer Person über Wochen durchprobieren oder sie wiederholt sperren. Die Sperre bremst, verhindert es aber nicht. Wichtig ist deshalb, dass der Link privat bleibt.
- Wunschbilder werden direkt vom Shop geladen, der Shop sieht die IP. Auf GitHub Pages lassen sich keine Sicherheits-Header setzen (z. B. gegen Einbetten in fremde Seiten).
- Die Limits gelten global, nicht pro Nutzer. Ein Angreifer kann sie ausschöpfen und damit legitime Nutzung kurz blockieren.

**Datenschutz**
- Das Foto geht nur für die Avatar-Erzeugung an OpenAI und wird von uns nicht gespeichert. OpenAI kann API-Daten kurz zur Missbrauchsprüfung aufbewahren. Nur Fotos von sich selbst verwenden, bei Kindern die Eltern fragen.
- Avatare liegen in einem öffentlichen Bucket unter nicht erratbaren Pfaden.
- In OpenAI unter Billing ein monatliches Ausgabenlimit setzen, als zweite Bremse neben den Limits oben.
