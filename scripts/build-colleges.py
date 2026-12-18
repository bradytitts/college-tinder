"""Builds app/public/colleges.json from the IPEDS directory file (HD2023.csv).

The US Department of Education publishes every school that offers
undergraduate programs in its IPEDS "Institutional Characteristics:
Directory information" file. Download a newer year from
https://nces.ed.gov/ipeds/datacenter/DataFiles.aspx (file HDyyyy) and run:

    python3 scripts/build-colleges.py path/to/HD2023.csv

Each row in the output is [id, name, city, state, website, aliases, level]:
  level 1 = 4-year, 2 = 2-year (community / technical), 3 = under 2 years (trade)
"""
import csv, json, re, sys
from pathlib import Path

SKIP = re.compile(r"system office|board of (regents|trustees)|central office|administrative office|district office", re.I)

def main(src: str) -> None:
    rows = []
    with open(src, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            if r["CYACTIVE"] != "1" or r["UGOFFER"] != "1" or r["ICLEVEL"] not in ("1", "2", "3"):
                continue
            name = r["INSTNM"].strip()
            if SKIP.search(name):
                continue
            web = re.sub(r"^(https?://)?(www\.)?", "", r["WEBADDR"].strip().lower()).rstrip("/")
            aliases = " | ".join(a.strip() for a in re.split(r"[|,;]", r["IALIAS"]) if a.strip() and a.strip().lower() != name.lower())
            rows.append([int(r["UNITID"]), name, r["CITY"].strip(), r["STABBR"], web, aliases[:120], int(r["ICLEVEL"])])
    rows.sort(key=lambda x: x[1])
    out = Path(__file__).resolve().parent.parent / "app" / "public" / "colleges.json"
    out.write_text(json.dumps({"source": "IPEDS HD2023 (US Dept. of Education)", "fields": ["id", "name", "city", "state", "web", "aliases", "level"], "rows": rows}, separators=(",", ":"), ensure_ascii=False))
    print(f"{len(rows)} schools -> {out} ({out.stat().st_size // 1024} KB)")

if __name__ == "__main__":
    main(sys.argv[1])
