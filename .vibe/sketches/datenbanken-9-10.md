# Skizze: Datenbanken für Kapitel 4 (9-10)

```
ausleihe (klein, sichtbar)          ausleihe-verdeckt (anderes Seed)
  leser(leser_id PK, vorname, klasse)
  buch(buch_id PK, titel, genre)
  ausleihe(ausleihe_id PK, leser_id -> leser, buch_id -> buch, datum)

leihrad (~150 000 Fahrten, .csv.gz)  leihrad-verdeckt (anderes Seed, andere „Schulweg“-Person)
  station(station_id PK, name, viertel)          ~30 erfundene Stationen
  fahrt(fahrt_id PK, nutzer_id, start_id -> station, ziel_id -> station,
        wochentag, stunde, dauer_min)
```

Seite `stadtrad`, Ablauf:

1. `SELECT COUNT(*) FROM fahrt;` → so viele Zeilen liest niemand von Hand.
2. Chance: `SELECT COUNT(*) FROM fahrt WHERE start_id = 1;` (Bahnhof) → wo Räder gebraucht werden.
3. Gefahr: `SELECT nutzer_id FROM fahrt WHERE start_id = 12 AND ziel_id = 5 AND stunde = 7;` → immer dieselbe id:
   drei Merkmale reichen, um eine „anonyme“ Person zu erkennen.
4. Schützen: nur Zahlen je Station und Stunde weitergeben (Aggregation), keine Nutzer-id speichern
   (Datensparsamkeit), Fahrten nach kurzer Zeit löschen (Speicherbegrenzung).
