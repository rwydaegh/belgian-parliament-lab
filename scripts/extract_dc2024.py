"""Reproduce the 2024 evidence ledger from the FPB results and linked PDFs.

Uses the Python standard library and pdftotext. Network files stay in .research/.
Run from any directory: python3 scripts/extract_dc2024.py [--refresh]
"""
import argparse
import concurrent.futures
import html
import json
import re
import subprocess
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / ".research"
BASE = "https://www.dc2024.be"
PAGE = BASE + "/results/results_nl.html"
PARTIES = {"OPENVLD": "VLD", "PVDAPTB": "PTB"}

# One main topic per submission. Classification describes the instrument, not
# party agreement with another submission on this topic.
TOPICS = {
    "pensions": """
    GROEN:301 MR:301,302,303 NVA:301,302,303,305,402 OPENVLD:301 PVDAPTB:301 VB:301,302,303
    """,
    "health": """
    CDV:203,401,402 DEFI:401,402 ECOLO:401 GROEN:401,402 LE:401,402,403,404
    MR:402 NVA:401 OPENVLD:402,403 PS:401,402,403 PVDAPTB:401,402,403,404
    VB:402,403 VOORUIT:401,402,404
    """,
    "employment": """
    CDV:201,202,204 DEFI:201,202,204 ECOLO:202,204 GROEN:201,202 LE:201,204,205
    MR:201,202,203,205,206,401 NVA:201,202,203,403,501
    OPENVLD:201,202,203,204,205,206,207,209,210,211,212,302,501
    VB:201,202,203 VOORUIT:201
    """,
    "administration": """
    CDV:105,106,107,602 ECOLO:110,111,112,601,602 GROEN:116,117,118,502,601,602
    LE:104,605,606,607,608 MR:601,602,603,604,606 NVA:602,604,605 OPENVLD:401,601,603
    PS:107,108,109 PVDAPTB:105,601,602,603,604,605 VB:105,106,107,404,601
    VOORUIT:108,109,110,601,602
    """,
    "capital": """
    DEFI:105 ECOLO:102,103,104 GROEN:105,106 LE:102,103
    OPENVLD:103 PS:101,102,103 PVDAPTB:101,103 VOORUIT:103,104,105,106,107
    """,
    "labour": """
    CDV:102,103,104 DEFI:101,102,103,104,203,501 ECOLO:101,105,201,203,503
    GROEN:101,102,103,104,110,111,112,113,114,115 LE:101,105,302
    MR:101,102,204,503 NVA:101,102,105,107,606 OPENVLD:101,102,208,502
    PS:104,105,106,201,302 VB:101,102,103,104,204,205 VOORUIT:101,102,202
    """,
    "consumption": """
    ECOLO:106,108,109,804 GROEN:107,503,802,803,804,805,806 LE:803 NVA:106,109
    PVDAPTB:102,804 VB:502,803 VOORUIT:803,804
    """,
    "corporate": """
    CDV:101 DEFI:106 ECOLO:107,502 GROEN:108,109 MR:501,502 NVA:104,108 PVDAPTB:104
    """,
    "defence": """
    CDV:701 DEFI:602,702 ECOLO:603 LE:601,602,603,604 MR:605,701,702
    NVA:608,701 PS:601,602,603
    """,
    "international": "CDV:601 NVA:103,603,607 VB:306,401,602",
}
# Detail is deliberately incomplete where the fiscal jurisdiction was not
# independently resolved. This column is a publication filter, never a score.
LEVELS = {
    "subnational": """
    CDV:202,301,402,801,804,805 DEFI:401 ECOLO:702 GROEN:107 LE:101,102,202,303,304,403,606,607,608,701,702,703
    MR:202,203,602,603,604 OPENVLD:102,103 PS:301,701,702,802
    PVDAPTB:602,603,604,801,802,803 VB:304,305,402,403,503,602
    VOORUIT:106,107,301,302,303,401,402,403,404,701,702,703,704,705,706,707,708,709,710,801,802,804
    """,
    "mixed": """
    CDV:602,702,703 DEFI:601,602 ECOLO:602,703 GROEN:601,602 LE:603,604 MR:606 NVA:304,604
    VB:501,601,801 VOORUIT:601,602,603
    """,
    "federal": """
    CDV:101,102,103,104,105,106,107,201,401,601,701 DEFI:101,102,103,104,105,106,201,202,203,402,501,701,702
    ECOLO:101,102,103,104,105,107,108,110,111,112,201,202,203,301,302,401,502,503,603,802,804
    GROEN:102,103,104,105,106,108,109,110,111,112,113,114,115,116,117,118,201,202,301,401,402,503,802
    LE:103,104,105,201,301,302,401,402,601,602,605 MR:101,102,201,205,206,301,302,303,401,402,501,502,503,601,605,701,702,801
    NVA:101,102,103,104,105,106,107,108,109,201,202,203,301,302,303,305,401,402,403,601,602,603,605,606,607,608,701,702,801
    OPENVLD:101,201,202,203,207,208,209,210,212,301,401,402,403,501,502,601,602
    PS:101,102,103,104,105,106,107,108,109,201,302,401,402,403,601,602,801
    PVDAPTB:101,102,103,104,105,301,401,402,403,404,502,601,605,804
    VB:101,102,103,104,105,106,107,201,202,204,205,301,302,303,306,401,404,502,802
    VOORUIT:101,102,103,104,105,108,109,110,201,202,803
    """,
}


def invert(groups):
    output = {}
    for value, specs in groups.items():
        for spec in specs.split():
            party, ids = spec.split(":")
            for measure in ids.split(","):
                key = f"{party}_{measure}"
                if key in output:
                    raise ValueError(f"Duplicate assignment {key}")
                output[key] = value
    return output


def get(url, path, refresh):
    if refresh or not path.is_file():
        request = Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urlopen(request, timeout=60) as response:
            content = response.read()
        path.write_bytes(content)
    return path


def pdf_pages(party, refresh):
    url = f"{BASE}/uploaded/downloads/{party}.pdf"
    pdf = get(url, CACHE / f"{party}.pdf", refresh)
    document = subprocess.check_output(["pdftotext", "-layout", str(pdf), "-"]).decode()
    # Read the table of contents. Cross-check against the heading on each
    # actual PDF page whenever it has the parenthesized measure identifier.
    pages = {int(i): int(p) for i, p in re.findall(r"\((\d{3})\)\s*\.{2,}\s*(\d+)\s*(?:\n|$)", document)}
    for number, body in enumerate(document.split("\f"), 1):
        header = re.split(r"Catégorie|Categorie|Modalités techniques|Modalités Techniques", body, maxsplit=1, flags=re.I)[0].strip()
        match = re.search(r"\((\d{3})\)\s*$", header)
        if match:
            pages[int(match[1])] = number
    return party, pages


def plaintext(value):
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", value)).split())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true", help="Download fresh copies of source files.")
    refresh = parser.parse_args().refresh
    CACHE.mkdir(exist_ok=True)
    source = get(PAGE, CACHE / "results.html", refresh).read_text()
    sections = source.split('<div class="modal fade" id="fiche_')[1:]
    names = {section.split("_")[0] for section in sections}
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
        pages = dict(executor.map(lambda name: pdf_pages(name, refresh), sorted(names)))

    topics, levels = invert(TOPICS), invert(LEVELS)
    rows = []
    for section in sections:
        key = section.split('"')[0]
        party, item = key.split("_")
        title = plaintext(re.search(r'<h4 class="modal-title">(.*?)</h4>', section, re.S)[1]).rsplit(" (", 1)[0].strip()
        link = re.search(r'href="(/uploaded/downloads/[^"]+\.pdf)"', section)[1]
        impulse = re.search(r"<td>Budgettaire impuls.*?</td>((?:<td class=\"text-right\">-?\d+</td>){5})", section)
        annual = [int(value) for value in re.findall(r">(-?\d+)<", impulse[1])] if impulse else None
        page = pages[party].get(int(item))
        rows.append({
            "party": PARTIES.get(party, party),
            "id": int(item),
            "title": title,
            "axis": topics.get(key, "other"),
            "annual": annual,
            "source": BASE + link + (f"#page={page}" if page else ""),
            "level": levels.get(key, "unresolved"),
        })
    # The publisher puts the same annual vectors in its summary tables and
    # individual dossiers. Check both versions before replacing the ledger.
    summary = source.split('<div class="modal fade"')[0]
    table_rows = re.findall(
        r'<td width="55%"><a data-toggle="modal" href="#"  data-target="#fiche_([^"]+)"[^>]*>'
        r'.*?</a></td>\s*((?:<td width="7%" class="text-right">-?\d+</td>\s*){5})',
        summary,
    )
    vectors = {key: [int(x) for x in re.findall(r">(-?\d+)<", cells)] for key, cells in table_rows}
    assert len(vectors) == 301
    for row, section in zip(rows, sections):
        assert row["annual"] == vectors.get(section.split('"')[0])
    ids = {section.split('"')[0] for section in sections}
    assert (set(topics) | set(levels)) <= ids
    assert len(rows) == len(ids) == 342
    assert sum(row["annual"] is not None for row in rows) == 301
    (ROOT / "data" / "measures.json").write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n")
    print(f"{len(rows)} submissions, 301 annual series, {sum('#page=' in r['source'] for r in rows)} page anchors")


if __name__ == "__main__":
    main()
