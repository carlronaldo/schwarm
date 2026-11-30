# Schwarm

Deine Vogelsammlung fürs Handy: Vögel fotografieren, als 3D-Sammelfiguren sammeln, nach Seltenheit sortieren und im Duell gegen Freunde antreten.

Schwarm ist eine Web-App, die sich wie eine App auf dem Homescreen installieren lässt. Es gibt keinen Server und kein Konto – Sammlung und Fotos bleiben auf dem Gerät.

## Was die App kann

- **Sammlung** – 100 Arten aus Deutschland in fünf Seltenheitsstufen (Häufig bis Legendär). Fehlende Arten erscheinen als Schattenriss.
- **Sichtungen** – Foto aufnehmen oder aus der Mediathek wählen, Art auswählen, Datum und Ort eintragen. Jede weitere Sichtung derselben Art bringt Erfahrung und Sterne.
- **3D-Figuren** – Jede Art wird aus einem Steckbrief (Körperbau und Gefiederfarben) als 3D-Figur erzeugt. Es werden keine Modelle geladen.
- **Duell** – Rundenkämpfe mit einem Team aus drei Vögeln: Training gegen wilde Trupps, Duell gegen das Team eines Freundes (per Link oder Code) oder zu zweit an einem Gerät.
- **Schwarmschlacht** – Die ganze Sammlung kämpft gemeinsam gegen einen anderen Schwarm. Jede Sichtung ist ein Vogel (höchstens 6 je Art, 120 insgesamt). Jeder Typ hat eine Rolle (Bollwerk, Sturzjäger, Fernkämpfer …); man wählt eine von drei Taktiken und setzt einmal den Schlachtruf ein, der Rest läuft von selbst.
- **Aufwerten** – Erfahrung aus Kämpfen und Sichtungen, neue Aktionen ab Stufe 3 und 6. Trainieren (kostet Federn) geht nur, wenn man die Art erneut gesehen und mit einem neuen Foto belegt hat: Jede weitere Sichtung schaltet 3 Trainingseinheiten frei. Dasselbe Foto zählt für eine Art nur einmal.
- **Profil** – Sammlerrang, Trophäen, Sicherung und Wiederherstellung der Sammlung als Datei.

## Entwickeln

Voraussetzung: [Node.js](https://nodejs.org) ab Version 20.

```bash
npm install
npm run dev
```

Danach die angezeigte Adresse im Browser öffnen. Zum Testen auf dem Handy im selben WLAN:

```bash
npm run dev -- --host
```

Fertige Version bauen (Ergebnis liegt in `dist/`):

```bash
npm run build
```

## Veröffentlichen über GitHub Pages

Die Datei `.github/workflows/deploy.yml` baut die App bei jedem Push auf `main` und veröffentlicht sie.

1. Repository auf GitHub anlegen und den Code pushen.
2. Im Repository unter **Settings → Pages** als Quelle **GitHub Actions** wählen.
3. Nach dem ersten Durchlauf ist die App unter `https://<name>.github.io/<repository>/` erreichbar.

**Aufs Handy holen:** Adresse in Safari (iPhone) oder Chrome (Android) öffnen und „Zum Home-Bildschirm“ wählen. Die App startet dann im Vollbild.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `src/data` | Arten (`species.ts`), Typen, Seltenheit und Aktionen (`types.ts`) |
| `src/game` | Speicherstand, Fortschritt, Duell-Regeln (`battle.ts`), Schwarmschlacht (`swarm.ts`), Herausforderungs-Codes, Foto-Ablage |
| `src/three` | 3D-Figuren (`bird.ts`), Licht und Kamera (`stage.ts`), Kartenbilder (`thumbs.ts`), Flug-Bilder für die Schwarmschlacht (`sprites.ts`) |
| `src/ui` | Bildschirme: Sammlung, Detail, Sichtung hinzufügen, Arena, Duell, Schwarmschlacht, Profil |
| `public` | App-Icon, Manifest und Offline-Unterstützung (`sw.js`) |

### Eine Art hinzufügen

In `src/data/species.ts` einen Eintrag ergänzen: Name, wissenschaftlicher Name, Typ, Seltenheit (1–5), Größe, Grundform (z. B. `songbird`, `raptor`, `owl`) und Gefiederfarben. Figur, Karte, Werte und Aktionen entstehen daraus automatisch.

## Bekannte Grenzen

- Die Art wird von Hand ausgewählt – eine automatische Erkennung aus dem Foto gibt es noch nicht.
- Die 3D-Figur entsteht aus dem Steckbrief der Art, nicht aus dem einzelnen Foto.
- Duelle und Schwarmschlachten gegen Freunde laufen über einen Link: Der Freund tritt gegen dein gespeichertes Team oder deinen Schwarm an, den dann die App steuert. Echtzeit-Kämpfe über das Internet bräuchten einen Server.
- In der Schwarmschlacht fliegen aus Leistungsgründen keine echten 3D-Figuren, sondern vorab gerenderte Bilder der Figuren.
- Daten liegen nur im Browser des Geräts. Regelmäßig im Profil sichern.
