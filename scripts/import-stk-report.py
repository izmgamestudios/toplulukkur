# scripts/import-stk-report.py
"""
Converts the Turkish civil-society inventory report (Markdown export of the Google Doc
"Türkiye Güncel Sivil Toplum Kuruluşları") into src/data/stk-report.json for /raporlar.

Usage:
    python3 scripts/import-stk-report.py data/stk-raporu-2026-12.md src/data/stk-report.json

Headline figures are curated from the report's narrative (they are not in tables);
every figure keeps the date and source the report gives for it.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

THEME_HEADING = re.compile(r"^###\s+\*\*(\d\.\d)\.\s+(.+?)\*\*\s*$")


def clean(text: str) -> str:
    """Strip Markdown emphasis/escapes and normalise whitespace."""
    text = text.replace("\\", "")
    text = re.sub(r"\*\*(.+?)\*\*", r"\1", text)
    text = re.sub(r"(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)", r"\1", text)
    return re.sub(r"\s+", " ", text).strip()


def parse_tables(lines: list[str]) -> list[dict]:
    """Returns every pipe table with the nearest preceding ### heading."""
    tables, heading, i = [], None, 0
    while i < len(lines):
        line = lines[i]
        match = THEME_HEADING.match(line)
        if match:
            heading = {"code": match.group(1), "title": clean(match.group(2))}
        if line.startswith("|") and i + 1 < len(lines) and re.match(r"^\|\s*:?-{3,}", lines[i + 1]):
            header = [clean(c) for c in line.strip().strip("|").split("|")]
            rows, j = [], i + 2
            while j < len(lines) and lines[j].startswith("|"):
                cells = [clean(c) for c in lines[j].strip().strip("|").split("|")]
                rows.append(dict(zip(header, cells)))
                j += 1
            tables.append({"heading": heading, "header": header, "rows": rows, "line": i + 1})
            i = j
            continue
        i += 1
    return tables


def tr_int(value: str) -> int:
    return int(value.replace(".", "").strip())


def parse_cities(table: dict) -> list[dict]:
    cities = []
    for row in table["rows"]:
        names = [n.strip() for n in re.split(r"[/,]", row["İl"])]
        raw_counts = row["Faal Dernek Sayısı"]
        # "1.778 / 1.750 (Sakarya 2026 günceli: 1.778)" -> take the first two numbers in order
        counts = re.findall(r"\d{1,3}(?:\.\d{3})+|\d+", raw_counts.split("(")[0])
        for name, count in zip(names, counts):
            cities.append(
                {
                    "rank": row["Sıra / Grup"],
                    "city": name,
                    "associations": tr_int(count),
                    "asOf": row["Veri Tarihi / Kaynak Kapsamı"],
                    "note": row["Öne Çıkan Örgütlenme Özelliği"],
                }
            )
    return cities


def parse_sources(text: str) -> list[dict]:
    block = text.split("Alıntılanan çalışmalar", 1)[-1].replace("\\", "")
    sources = []
    for match in re.finditer(r"(\d+)\. (.+?), (https?://\S+?)(?=\s+\d+\. |\s*$)", block, re.S):
        sources.append({"n": int(match.group(1)), "title": clean(match.group(2)), "url": match.group(3).rstrip(".,")})
    return sources


HEADLINE = {
    "title": "Türkiye'de Sivil Toplum Ekosistemi: Güncel Dernek, Vakıf ve Topluluklar Envanteri (2025–2026)",
    "kpis": [
        {"key": "dernek", "label": "Faal dernek", "value": 103299, "asOf": "19 Kasım 2026", "source": "DERBİS (Hangel aktarımı)"},
        {"key": "vakif", "label": "Aktif özel hukuk vakfı", "value": 6839, "asOf": "7 Ağustos 2026", "source": "VGM"},
        {"key": "mazbut", "label": "Mazbut vakıf (VGM yönetiminde)", "value": 52000, "asOf": "2026", "source": "VGM"},
        {"key": "kooperatif", "label": "Kooperatif", "value": 49000, "approx": True, "asOf": "2025–2026", "source": "Ticaret Bakanlığı (basın)"},
        {"key": "uye", "label": "Dernek üyesi", "value": 8669789, "asOf": "Haziran 2026", "source": "DERBİS 2025 haritası"},
        {"key": "yabanci", "label": "Yabancı STK izin satırı", "value": 114, "asOf": "10 Temmuz 2025", "source": "STİGM"},
    ],
    "associationTrend": [
        {"date": "2025-06-29", "label": "Haz 2025", "value": 100827, "source": "drdatastats (DERBİS)"},
        {"date": "2026-01-07", "label": "Oca 2026", "value": 101823, "source": "AA (STİGM)"},
        {"date": "2026-06-15", "label": "Haz 2026", "value": 102592, "source": "siviltoplum.net (DERBİS 2025 haritası)"},
        {"date": "2026-07-15", "label": "Tem 2026", "value": 102758, "source": "Aposto"},
        {"date": "2026-11-19", "label": "Kas 2026", "value": 103299, "source": "Hangel (DERBİS)"},
    ],
    "activityShares": {
        "asOf": "29 Haziran 2025 (100.827 dernek)",
        "source": "drdatastats (DERBİS)",
        "items": [
            {"label": "Mesleki ve dayanışma", "percent": 38.08},
            {"label": "Dini hizmet", "percent": 17.75},
            {"label": "Spor ve sporla ilgili", "percent": 4.61},
            {"label": "Hak ve savunuculuk", "percent": 1.53},
            {"label": "Gençlik", "percent": 0.49},
            {"label": "Diğer alanlar", "percent": 37.54},
        ],
    },
    "privilegedStatus": [
        {"label": "Kamu yararına çalışan dernek (KYD)", "count": 369, "of": 102758, "percent": 0.36, "asOf": "Temmuz 2026"},
        {"label": "Vergi muafiyeti tanınan vakıf (VMV)", "count": 348, "of": 6839, "percent": 5.09, "asOf": "Temmuz 2026"},
    ],
    "foundationTypes": {
        "asOf": "7 Ağustos 2026",
        "source": "VGM",
        "items": [
            {"label": "Yeni vakıf", "count": 6424},
            {"label": "Mülhak vakıf", "count": 245},
            {"label": "Cemaat vakfı", "count": 169},
            {"label": "Esnaf vakfı", "count": 1},
        ],
    },
    "thresholds": [
        {"label": "Yeni vakıf asgari mal varlığı (2026)", "value": "5.000.000 TL", "note": "2025'te 2.000.000 TL (%150 artış)"},
        {"label": "Dernek kuruluşu", "value": "En az 7 kurucu", "note": "Sermaye şartı yok"},
    ],
}


def main(src: str, dest: str) -> None:
    text = Path(src).read_text(encoding="utf-8")
    lines = text.splitlines()
    tables = parse_tables(lines)

    city_table = next(t for t in tables if t["header"] and t["header"][0].startswith("Sıra"))
    organisations = []
    themes = []
    for table in tables:
        heading = table["heading"]
        if not heading or not heading["code"].startswith("3."):
            continue
        themes.append({"code": heading["code"], "title": heading["title"]})
        name_key, type_key, status_key, activity_key = table["header"][:4]
        for row in table["rows"]:
            organisations.append(
                {
                    "theme": heading["code"],
                    "name": row[name_key],
                    "legalType": row[type_key],
                    "status": row[status_key],
                    "activity": row[activity_key],
                }
            )

    community_table = next(t for t in tables if t["heading"] and t["heading"]["code"] == "4.1")
    communities = [
        {
            "name": row["Topluluk / Kolektif / Kooperatif"],
            "structure": row["Yapı Türü"],
            "focus": row["Odak Alanı"],
            "activity": row["2025–2026 Güncel Faaliyetler ve Etki"],
        }
        for row in community_table["rows"]
    ]

    foreign_table = next(t for t in tables if t["heading"] and t["heading"]["code"] == "4.2")
    foreign = [
        {
            "permit": row["İzin Türü / Faaliyet Kümesi"],
            "count": int(re.match(r"\d+", row["Kayıt Sayısı (10 Temmuz 2025)"]).group(0)),
            "countNote": row["Kayıt Sayısı (10 Temmuz 2025)"],
            "examples": row["Öne Çıkan Kuruluşlar ve Faaliyet Bölgeleri"],
        }
        for row in foreign_table["rows"]
    ]

    result = {
        **HEADLINE,
        "cities": parse_cities(city_table),
        "themes": themes,
        "organisations": organisations,
        "communities": communities,
        "foreignPermits": foreign,
        "sources": parse_sources(text),
        "generatedFrom": Path(src).name,
    }
    Path(dest).write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"{len(result['cities'])} cities, {len(themes)} themes, {len(organisations)} organisations, "
        f"{len(communities)} communities, {len(foreign)} permit rows, {len(result['sources'])} sources -> {dest}"
    )


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
