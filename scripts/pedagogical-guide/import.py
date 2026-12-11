"""Import the official guide without converting observations into assessments.

Usage: python scripts/pedagogical-guide/import.py <official.docx>
The edition is immutable: a different document requires an explicit new edition.
"""
import hashlib
import json
from pathlib import Path
import sys
import xml.etree.ElementTree as ET
import zipfile

EDITION = "2026-12-06"
BANDS = ["faisca", "explorador", "construtor", "inventor", "arquiteto", "visionario", "realizador"]
TITLES = ["Faísca", "Explorador", "Construtor", "Inventor", "Arquiteto", "Visionário", "Realizador"]


def import_guide(source):
    with zipfile.ZipFile(source) as archive:
        document = ET.fromstring(archive.read("word/document.xml"))
    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    rows = []
    for index, paragraph in enumerate(document.findall(".//w:p", ns)):
        text = "".join(node.text or "" for node in paragraph.findall(".//w:t", ns)).strip()
        style = paragraph.find("w:pPr/w:pStyle", ns)
        style = style.get("{" + ns["w"] + "}val", "") if style is not None else ""
        if text:
            rows.append({"id": f"{EDITION}:p{index}", "paragraph": index, "style": style, "text": text})
    headings = [r for r in rows if r["style"] == "Heading1"]
    bands = {}
    for band, title in zip(BANDS, TITLES):
        start = next(r["paragraph"] for r in headings if r["text"].startswith(title + " —"))
        end = next(r["paragraph"] for r in headings if r["paragraph"] > start)
        bands[band] = [r for r in rows if start <= r["paragraph"] < end]
    common = [r for r in rows if 37 <= r["paragraph"] < 87]
    observation = [r for r in rows if 6356 <= r["paragraph"] < 6399]
    # Reject a source whose edition or structure differs from the reviewed document.
    if not any("Edição de 6 de dezembro de 2026" in r["text"] for r in rows):
        raise ValueError("Unexpected guide edition")
    if common[0]["text"] != "Como consultar o guia" or observation[0]["text"] != "Como registrar a aprendizagem":
        raise ValueError("Guide structure changed; review paragraph boundaries")
    return {"edition": EDITION, "sourceSha256": hashlib.sha256(source.read_bytes()).hexdigest(),
            "sourceTitle": "Perfis pedagógicos por faixa etária — Sistema Zero",
            "common": common, "observation": observation, "bands": bands}


if __name__ == "__main__":
    target = Path(__file__).resolve().parents[2] / "packages/core/src/pedagogical-guide/official.json"
    result = import_guide(Path(sys.argv[1]))
    if target.exists():
        previous = json.loads(target.read_text(encoding="utf-8"))
        if previous["edition"] == EDITION and previous["sourceSha256"] != result["sourceSha256"]:
            raise ValueError("This edition already has an official source; publish a new reviewed edition")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
