"""Rebuild the public FPB June 2026 options index (standard library only)."""
import argparse
import hashlib
import io
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

SOURCE = "https://www.plan.be/sites/default/files/documents/DATA_BUDGET2027_13320.xlsx"
SHA256 = "266a46ab5c3eaf010a72353a5633beaaba8117bd68d2ec671dd9b072fcf51415"
NS = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
DESTINATION = Path(__file__).resolve().parents[1] / "data/options-2026.json"


def extract(payload):
    checksum = hashlib.sha256(payload).hexdigest()
    if checksum != SHA256:
        raise ValueError(f"FPB workbook version changed: {checksum}. Review it before updating.")
    with zipfile.ZipFile(io.BytesIO(payload)) as archive:
        strings = ["".join(el.itertext()) for el in ET.fromstring(archive.read("xl/sharedStrings.xml"))]
        sheet = ET.fromstring(archive.read("xl/worksheets/sheet1.xml"))
    records = []
    for row in sheet.findall(".//s:row", NS)[1:]:
        cells = {}
        for cell in row.findall("s:c", NS):
            value = cell.findtext("s:v", namespaces=NS)
            if value is not None:
                column = re.sub(r"[0-9]", "", cell.attrib["r"])
                cells[column] = strings[int(value)].strip() if cell.get("t") == "s" else value
        if not cells.get("C"):
            continue
        records.append({
            "row": int(row.attrib["r"]),
            "category": cells.get("A"),
            "subcategory": cells.get("B"),
            "description": cells["C"],
            "type": "DC2024 carry-forward" if cells.get("G") else "new uncosted option",
            "sourceReference": cells.get("G"),
            "historicalImpulse2029MillionEUR": int(cells["F"]) if cells.get("F") else None,
        })
    if len(records) != 263 or sum(r["historicalImpulse2029MillionEUR"] is not None for r in records) != 39:
        raise ValueError("Unexpected coverage for the pinned workbook")
    return {"source": SOURCE, "sheet": "Lijst met voorstellen", "sha256": checksum,
            "note": "Column F as printed. Includes financial transactions. Blank means uncosted. Figures cannot be added or treated as fresh savings.",
            "rows": records}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workbook", type=Path, help="Local copy of the official workbook")
    args = parser.parse_args()
    payload = args.workbook.read_bytes() if args.workbook else urllib.request.urlopen(SOURCE, timeout=30).read()
    output = extract(payload)
    DESTINATION.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
