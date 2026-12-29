# Thüringer Kommunalordnung in Markdown

[Alle Paragraphen öffnen](thuerko/README.md) · [Landesrecht Thüringen](https://landesrecht.thueringen.de/bsth/document/jlr-NNLTH000037F7/part/X) · [Maschinenlesbarer Index](https://www.landesrecht.online/TH/Th%C3%BCrKO/llms.txt)

Diese **unamtliche Arbeitsfassung** enthält die Thüringer Gemeinde- und Landkreisordnung (ThürKO) in der Fassung der Bekanntmachung vom 28. Januar 2003. Die [Textquelle Landesrecht.online](https://www.landesrecht.online/TH/Th%C3%BCrKO) nennt als letzte Änderung den 30.12.2025. Der Abruf erfolgte am 29.12.2026. Das Änderungsdatum ist keine Bestätigung der Gültigkeit an einem bestimmten Tag.

## Ortsrecht der Gemeinde Elleben

[Verzeichnis mit Markdown und Originalen](ortsrecht/elleben/README.md) · [Hauptsatzung](ortsrecht/elleben/hauptsatzung.md) · [Baumschutzsatzung](ortsrecht/elleben/baumschutzsatzung.md)

Das zusätzliche Werkzeug `kommunalrecht_fragen` durchsucht auch die Abschriften aus Elleben. Beispiel `{"frage":"Darf ich einen Baum fällen?"}`. Für eine einzelne Satzung `{"frage":"§ 6","bereich":"baumschutzsatzung"}` verwenden. `elleben` begrenzt auf Ortsrecht. Ohne Auswahl beziehen sich reine Paragraphenangaben auf die ThürKO. Bis zu vier örtliche Dokumente mit jeweils bis zu vier passenden Seiten dienen als Einstieg. Auch die übrigen Seiten, Änderungen und den Originalscan prüfen.

Die wöchentliche Onlineprüfung unten betrifft die ThürKO. Für Änderungen am Ortsrecht die VG-Liste, Bekanntmachungen und PDF-Prüfsummen mit `ortsrecht/elleben/index.json` vergleichen. Die Markdown-Seiten sind die Datenquelle. Korrekturen anhand der Originale dort vornehmen und Metadaten und Verweise mit den Tests kontrollieren.

## Einstieg

- [§ 15 – Unterrichtung und Beratung der Einwohner](thuerko/15.md)
- [§ 22 – Gemeinderat](thuerko/22.md) und [§ 29 – Aufgaben des Bürgermeisters](thuerko/29.md)
- [§ 35 – Einberufung und Tagesordnung](thuerko/35.md)
- [§ 38 – Persönliche Beteiligung](thuerko/38.md)
- [§ 40 – Öffentlichkeit](thuerko/40.md) und [§ 42 – Niederschrift](thuerko/42.md)

Die 146 Einträge umfassen auch die aufgehobenen §§ 124, 125 und 130 a. § 132 enthält in der Quelle nur die Überschrift. Bei § 130 b unbedingt die Fußnote zur Nichtigkeit von Absatz 10 und 11 beachten. In § 115 steht im übernommenen Satz „Rechungsprüfungsamt“, während die Überschrift „Rechnungsprüfungsamt“ lautet. Die Schreibweise der Textquelle bleibt erhalten. Der Import entfernt die Seitennavigation und schützt Listennummern vor automatischer Umnummerierung.

Die Prüfung umfasst Gliederung, Überschriften, Vollständigkeit des Imports und Stichproben. Ein vollständiger Abgleich mit der amtlichen Verkündung steht aus. Die [Drucksache 8/4675](https://parldok.thueringer-landtag.de/ParlDok/dokument/110052#page=61) enthält auch Änderungsvorschläge. Sie dient ausschließlich dem Vergleich. Vor Entscheidungen aktuelle Verkündungen, örtliche Satzungen, Geschäftsordnung, weitere einschlägige Gesetze und den konkreten Sachverhalt prüfen.

## MCP lokal nutzen

Node.js 24 genügt. Nach dem Klonen im MCP-Client den absoluten Dateipfad einsetzen.

```json
{
  "mcpServers": {
    "thuerko": {
      "command": "node",
      "args": ["/absoluter/pfad/kommunalrecht-thueringen/server.mjs"]
    }
  }
}
```

Der Server liest die Markdown-Dateien beim Start. Er verwendet stdio und öffnet keinen Netzwerkport. Das Werkzeug `thuerko_fragen` erwartet `{"frage":"§ 35 Abs. 1"}` oder eine Frage wie „Sind Gemeinderatssitzungen öffentlich?“. Es liefert bis zu fünf vollständige Paragraphen, Quellen, Änderungsdatum und gegebenenfalls eine redaktionelle Orientierung. Die Themenzuordnung arbeitet mit Suchmustern. Sie kann eine Frage missverstehen. Die Hinweise sind vom Gesetzestext getrennt und ersetzen keine Rechtsberatung.

## Pflege

```sh
node --test test.mjs
python3 importieren.py --pruefen
```

GitHub Actions vergleicht den Bestand wöchentlich mit der Textquelle. Abweichungen oder Abruffehler führen zu einem fehlgeschlagenen Lauf. Es gibt keine automatische Veröffentlichung neuer Fassungen. Die Prüfung erkennt keine Änderungen, die in der Textquelle selbst fehlen.

Bei Abweichungen Quelle, Verkündung und Inkrafttreten abgleichen. In einem eigenen Branch Änderungsdatum und gegebenenfalls Gliederung im Import anpassen. Mit `python3 importieren.py` neu erzeugen, alte Dateien bei Wegfall prüfen, den Diff einschließlich Fußnoten kontrollieren und die Hinweise in `mcp.ts` nachprüfen. Abrufdatum und Quellen hier aktualisieren, Tests ausführen und die Änderung als Pull Request vorlegen. Verbraucher müssen eine neue Fassung separat übernehmen.

Gesetzestexte siehe [§ 5 Abs. 1 UrhG](https://www.gesetze-im-internet.de/urhg/__5.html). Die redaktionellen Hinweise gehören nicht zum Gesetz.
