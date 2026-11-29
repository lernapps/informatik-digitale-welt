// Herkunft: kopiert aus lernapps/informatik-datenbanken, src/components/SqlUebung.test.ts (Branch main, 2026-11-29); die Aufgaben sind die der Seite recht/stadtrad. © 2026 Oliver Jägle.
import { expect, test } from "vite-plus/test";
import { check, describe, generate, reason, solution, unanswered, wrong } from "./SqlUebung.ts";

// Die Aufgabe „Fahrten ab dem Bahnhof“ der Seite recht/stadtrad: Der Build hat ihre Lösung und ihre typischen Fehler
// auf der sichtbaren und der verdeckten Datenbank ausgeführt.
const bahnhof = {
  task: "Wie viele Fahrten starten am Bahnhof (start_id 1) in der Stunde ab 7 Uhr (stunde 7)? Gib die Anzahl aus.",
  solution: "SELECT COUNT(*) FROM fahrt WHERE start_id = 1 AND stunde = 7;",
  mistakes: [
    {
      sql: "SELECT COUNT(*) FROM fahrt WHERE start_id = 1;",
      message: "Du zählst alle Fahrten ab dem Bahnhof, zu jeder Uhrzeit. Nimm noch die Bedingung für die Stunde dazu.",
    },
    {
      sql: "SELECT COUNT(*) FROM fahrt WHERE ziel_id = 1 AND stunde = 7;",
      message: "Du zählst Fahrten, die am Bahnhof ankommen. Gefragt ist, wo sie starten.",
    },
    {
      sql: "SELECT COUNT(*) FROM fahrt WHERE start_id = 1 OR stunde = 7;",
      message: "Mit OR zählst du Fahrten, die eine der beiden Bedingungen erfüllen. Beide sollen gelten.",
    },
  ],
  tables: ["fahrt"],
};
const props = { database: "leihrad", hidden: "leihrad-verdeckt", tasks: [bahnhof] };

test("die Lösung stimmt auf beiden Datenbanken, der erste typische Fehler nicht", () => {
  const task = generate(1, props);
  expect(task.expected.visible.rows.length).toBe(1);
  expect(Number(task.expected.visible.rows[0]?.[0])).toBeGreaterThan(0);
  expect(check(task, solution(task))).toBe(true);
  expect(check(task, wrong(task))).toBe(false);
});

test("jeder typische Fehler bekommt seinen eigenen Hinweis", () => {
  const task = generate(1, props);
  task.mistakes.forEach((mistake, i) => {
    expect(check(task, mistake)).toBe(false);
    expect(reason(task, mistake, props, "de")).toBe(bahnhof.mistakes[i]?.message);
  });
});

test("eine Abfrage mit Fehler bekommt die Meldung der Datenbank", () => {
  const task = generate(1, props);
  const fehler = {
    sql: 'SELECT COUNT(*) FROM fahrt WHERE start_id = "1";',
    visible: { error: "Binder Error" },
    hidden: { error: "Binder Error" },
  };
  expect(check(task, fehler)).toBe(false);
  expect(reason(task, fehler, props, "de")).toContain("Binder Error");
});

test("abgetippte Zahlen stimmen nur auf den sichtbaren Daten", () => {
  const task = generate(1, props);
  const abgetippt = { ...solution(task), sql: "SELECT 1234;", hidden: task.expected.visible };
  expect(check(task, abgetippt)).toBe(false);
  expect(reason(task, abgetippt, props, "de")).toContain("anderen Daten");
});

test("describe nennt Aufgabe, Tabellen und Lösung; ohne Abfrage gibt es einen Hinweis", () => {
  const task = generate(1, props);
  expect(describe(task, props, "de").task).toContain("fahrt (fahrt\\_id");
  expect(describe(task, props, "de").solution).toContain("stunde = 7");
  expect(unanswered(props, "en")).toContain("Run");
});
