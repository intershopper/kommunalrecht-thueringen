"""Erzeugt die Arbeitsfassung. Kein automatischer Wechsel des Rechtsstands."""
import argparse
from pathlib import Path
import re
import subprocess
import time

BASIS = "https://www.landesrecht.online/TH/Th%C3%BCrKO"
AMT = "https://landesrecht.thueringen.de/bsth/document/jlr-NNLTH000037F7/part/X"
STAND = "30.12.2025"
VERZEICHNIS = Path(__file__).resolve().parent / "thuerko"


def lesen(pfad, datei, archiv):
    if archiv:
        return (archiv / datei).read_text(encoding="utf-8")
    time.sleep(0.5)
    return subprocess.check_output(
        ["curl", "-fsS", "--max-time", "25", "--retry", "2", BASIS + pfad]
    ).decode("utf-8")


def erzeugen(archiv):
    seite = lesen("", "vergleich.html", archiv)
    if f"Stand: {STAND}." not in seite:
        raise ValueError("Änderungsdatum oder Format abweichend. Landesrecht prüfen.")
    index = lesen("/llms.txt", "llms.txt", archiv)
    zeilen = re.findall(r"^\|\[(§ [^\]]+)\]\(/TH/Th%C3%BCrKO/(\d+[a-z]?)/llms\.txt\)\|([^|]+)\|$", index, re.M)
    nummern = {nr for _, nr, _ in zeilen}
    erwartet = {str(i) for i in range(1, 133)} | set(
        "26a 36a 45a 52a 53a 62a 75a 76a 76b 76c 96a 105a 130a 130b".split()
    )
    if nummern != erwartet or len(zeilen) != len(erwartet) or index.count("[§") != len(zeilen):
        raise ValueError("Gliederung verändert oder unvollständig")
    dateien = {}
    inhalt = [f"# Thüringer Kommunalordnung\n\nUnamtliche Arbeitsfassung · Änderung vom {STAND}\n"]
    for label, nr, titel in zeilen:
        roh = lesen(f"/{nr}/llms.txt", f"text/{nr}.txt", archiv)
        norm, trennung, _ = roh.partition("\n---\n\nTitel:")
        kopf = f"# {label} {titel}"
        if not trennung or norm.splitlines()[0] != kopf or label[1:].replace(" ", "") != nr:
            raise ValueError(f"{label} fehlt oder ist falsch zugeordnet")
        if not norm[len(kopf):].strip() and nr not in {"124", "125", "130a", "132"}:
            raise ValueError(f"{label} ohne Text")
        if nr == "130b" and "für nichtig erklärt" not in norm:
            raise ValueError("Fußnote zu § 130 b fehlt")
        # Die Quelle trennt Zellen durch freistehende Tabulatoren (§§ 45 und 45 a).
        norm = re.sub(r"\n+\t\n+", " ", norm)
        norm = re.sub(r"\n{3,}", "\n\n", norm)
        # Die Ziffern sind Teil des Gesetzes. Markdown darf sie nicht umnummerieren.
        norm = re.sub(r"^(\d+)\. ", r"\1\\. ", norm.strip(), flags=re.M)
        dateien[nr + ".md"] = (
            f"{norm}\n\n---\n\nUnamtliche Arbeitsfassung · Änderung vom {STAND} · "
            f"[Landesrecht Thüringen]({AMT}) · [Textquelle]({BASIS}/{nr}) · [Übersicht](README.md)\n"
        )
        if nr in ("1", "86", "116"):
            teil = {"1": "Gemeindeordnung", "86": "Landkreisordnung", "116": "Gemeinsame Bestimmungen"}
            inhalt.append(f"\n## {teil[nr]}\n")
        inhalt.append(f"- [{label} {titel}]({nr}.md)")
    dateien["README.md"] = "\n".join(inhalt) + "\n"
    return dateien


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--archiv", type=Path, help="Lokale Rohdateien für reproduzierbare Übernahme")
    cli.add_argument("--pruefen", action="store_true", help="Nur vergleichen")
    args = cli.parse_args()
    daten = erzeugen(args.archiv)
    if args.pruefen:
        vorhanden = {f.name: f.read_text(encoding="utf-8") for f in VERZEICHNIS.glob("*.md")}
        anders = sorted(k for k in daten.keys() | vorhanden.keys() if daten.get(k) != vorhanden.get(k))
        if anders:
            raise SystemExit("Abweichende Dateien, bitte prüfen: " + ", ".join(anders))
    else:
        for name, text in daten.items():
            (VERZEICHNIS / name).write_text(text, encoding="utf-8")
    print(f"{len(daten)-1} Einträge und Inhaltsverzeichnis vollständig.")
