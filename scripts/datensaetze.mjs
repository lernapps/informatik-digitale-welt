// Erzeugt die Leihrad-Datenbanken der App (erfundenes städtisches Leihrad-System „Stadtrad“), mit festem Seed:
//   node scripts/datensaetze.mjs [Zielordner]   (Standard: src/datasets)
// Zwei Datenbanken mit denselben Tabellen: leihrad (sichtbar) und leihrad-verdeckt (für die Prüfung der Abfragen).
// Alle Stationen, Viertel und Kennnummern sind erfunden; es sind keine echten Personendaten. Die Kennnummer
// (nutzer_id) ist pseudonym: Sie verbindet alle Fahrten einer erfundenen Person.
// Im Seed fährt genau eine Person werktags um 7 Uhr vom Lindenweg (12) zum Gymnasium Nord (5); keine andere Fahrt
// hat diese Kombination. Die Seite zeigt daran, wie wenige Merkmale eine Person wiedererkennbar machen.
// Bibliothek: die Datenbanken bibliothek und bibliothek-verdeckt sind aus lernapps/informatik-datenbanken kopiert.
// © 2026 Oliver Jägle, MIT (Code), Daten CC0-1.0.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const ziel = process.argv[2] ?? "src/datasets";

/** Zufallszahlen aus einem Seed (mulberry32), der Seed gemischt mit Math.imul(seed, 2654435761). */
function zufall(seed) {
  let a = Math.imul(seed, 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STATIONEN = [
  [1, "Bahnhof", "Mitte"],
  [2, "Am Markt", "Mitte"],
  [3, "Rathaus", "Mitte"],
  [4, "Stadtbad", "Mitte"],
  [5, "Gymnasium Nord", "Nord"],
  [6, "Sportpark Nord", "Nord"],
  [7, "Birkenweg", "Nord"],
  [8, "Hafen", "Ost"],
  [9, "Werftstraße", "Ost"],
  [10, "Klinikum", "Ost"],
  [11, "Seeufer", "Ost"],
  [12, "Lindenweg", "West"],
  [13, "Ahornplatz", "West"],
  [14, "Mühlenbach", "West"],
  [15, "Gesamtschule West", "West"],
  [16, "Einkaufszentrum", "Süd"],
  [17, "Uferpark", "Süd"],
  [18, "Kastanienallee", "Süd"],
  [19, "Gewerbepark", "Süd"],
  [20, "Messe", "Süd"],
  [21, "Bibliothek", "Mitte"],
  [22, "Theaterplatz", "Mitte"],
  [23, "Freibad", "Nord"],
  [24, "Kirchplatz", "West"],
  [25, "Hochschule", "Ost"],
  [26, "Feldrand", "Nord"],
  [27, "Brückenstraße", "Mitte"],
  [28, "Zoo", "Süd"],
  [29, "Sternwarte", "West"],
  [30, "Busbahnhof", "Mitte"],
];
// Wie beliebt eine Station als Start oder Ziel ist (Bahnhof, Markt, Schulen und Busbahnhof mehr).
const GEWICHT = { 1: 9, 2: 6, 3: 3, 5: 4, 8: 3, 10: 3, 15: 4, 16: 5, 21: 3, 25: 4, 30: 6 };
const TAGE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
// Wie viele Fahrten in einer Stunde beginnen (5 bis 23 Uhr), mit Spitzen am Morgen und am Nachmittag.
const STUNDE = {
  5: 1,
  6: 4,
  7: 9,
  8: 8,
  9: 4,
  10: 3,
  11: 3,
  12: 4,
  13: 6,
  14: 6,
  15: 6,
  16: 8,
  17: 9,
  18: 7,
  19: 5,
  20: 3,
  21: 2,
  22: 1,
  23: 1,
};

function waehle(r, gewichte) {
  const eintraege = Object.entries(gewichte);
  const summe = eintraege.reduce((s, [, g]) => s + g, 0);
  let x = r() * summe;
  for (const [k, g] of eintraege) {
    x -= g;
    if (x < 0) return Number(k);
  }
  return Number(eintraege[eintraege.length - 1][0]);
}

const STATION_GEWICHT = Object.fromEntries(STATIONEN.map(([id]) => [id, GEWICHT[id] ?? 1]));

function kennnummer(r, vergeben) {
  for (;;) {
    const id = "R" + String(10000 + Math.floor(r() * 90000));
    if (!vergeben.has(id)) {
      vergeben.add(id);
      return id;
    }
  }
}

/** Eine Datenbank: Stationen und Fahrten. `person` ist die Kennnummer mit dem festen Schulweg. */
function erzeuge(seed, anzahl, person) {
  const r = zufall(seed);
  const vergeben = new Set([person]);
  const nutzer = Array.from({ length: 4000 }, () => kennnummer(r, vergeben));
  const fahrten = [];
  // Der feste Schulweg: 36 Wochen, Mo bis Fr, um 7 Uhr hin, um 13 oder 14 Uhr zurück; dazu Fahrten am Wochenende.
  for (let woche = 0; woche < 36; woche++) {
    for (const tag of TAGE.slice(0, 5)) {
      fahrten.push([person, 12, 5, tag, 7, 9 + Math.floor(r() * 4)]);
      fahrten.push([person, 5, 12, tag, r() < 0.5 ? 13 : 14, 9 + Math.floor(r() * 4)]);
    }
    if (r() < 0.6)
      fahrten.push([
        person,
        12,
        waehle(r, STATION_GEWICHT),
        r() < 0.5 ? "Sa" : "So",
        10 + Math.floor(r() * 8),
        8 + Math.floor(r() * 25),
      ]);
  }
  while (fahrten.length < anzahl) {
    const wer = nutzer[Math.floor(Math.pow(r(), 1.6) * nutzer.length)];
    const start = waehle(r, STATION_GEWICHT);
    let zielId = waehle(r, STATION_GEWICHT);
    if (zielId === start) continue;
    const stunde = waehle(r, STUNDE);
    // Die Kombination des Schulwegs bleibt der einen Person vorbehalten.
    if (start === 12 && zielId === 5 && stunde === 7) continue;
    const tag = TAGE[Math.floor(r() * (r() < 0.8 ? 5 : 7))];
    fahrten.push([wer, start, zielId, tag, stunde, 4 + Math.floor(r() * 36)]);
  }
  // Mischen, damit die Fahrten der Person nicht am Anfang stehen.
  for (let i = fahrten.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [fahrten[i], fahrten[j]] = [fahrten[j], fahrten[i]];
  }
  return fahrten;
}

function schreibe(ordner, titel, fahrten) {
  const pfad = join(ziel, ordner);
  mkdirSync(pfad, { recursive: true });
  const station =
    ["station_id,name,viertel", ...STATIONEN.map(([id, name, viertel]) => `${id},${name},${viertel}`)].join("\n") +
    "\n";
  const fahrt =
    [
      "fahrt_id,nutzer_id,start_id,ziel_id,wochentag,stunde,dauer_min",
      ...fahrten.map((f, i) => `${i + 1},${f.join(",")}`),
    ].join("\n") + "\n";
  writeFileSync(join(pfad, "station.csv"), station);
  writeFileSync(join(pfad, "fahrt.csv.gz"), gzipSync(fahrt, { level: 9 }));
  const yaml = `# Erzeugt von scripts/datensaetze.mjs (festes Seed); nicht von Hand ändern.
# Zeilen: station ${STATIONEN.length}, fahrt ${fahrten.length}
title:
  de: ${titel.de}
  en: ${titel.en}
source:
  de: Erfundene Daten, mit scripts/datensaetze.mjs für diese App erzeugt
  en: Made-up data, generated for this app with scripts/datensaetze.mjs
licence: CC0-1.0
tables:
  station:
    columns: { station_id: INTEGER, name: VARCHAR, viertel: VARCHAR }
    primaryKey: [station_id]
  fahrt:
    columns: { fahrt_id: INTEGER, nutzer_id: VARCHAR, start_id: INTEGER, ziel_id: INTEGER, wochentag: VARCHAR, stunde: INTEGER, dauer_min: INTEGER }
    primaryKey: [fahrt_id]
    references: { start_id: station.station_id, ziel_id: station.station_id }
`;
  writeFileSync(join(pfad, "dataset.yaml"), yaml);
  return fahrten.length;
}

const n1 = schreibe(
  "leihrad",
  { de: "Fahrten des Leihrad-Systems Stadtrad", en: "Trips of the Stadtrad bike-share system" },
  erzeuge(7, 150000, "R48213"),
);
const n2 = schreibe(
  "leihrad-verdeckt",
  { de: "Andere Fahrten, für die Prüfung der Abfragen", en: "Other trips, to check the queries" },
  erzeuge(11, 120000, "R27591"),
);
console.log(`leihrad: ${n1} Fahrten, leihrad-verdeckt: ${n2} Fahrten`);
