"""Exportação de autoria; Python não participa do runtime do Catalog."""
import argparse
import ast
import hashlib
import json
from pathlib import Path


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=["check", "write"])
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[3]
    source = root / "docs/propostas/sistema-zero-familia-2026-12-03/precificacao.py"
    target = root / "packages/catalog/src/domain/pricing/family-pricing.source.json"
    raw = source.read_bytes()
    assignments = [
        node for node in ast.parse(raw.decode("utf-8")).body
        if isinstance(node, ast.Assign)
        and any(isinstance(name, ast.Name) and name.id == "PRECOS" for name in node.targets)
    ]
    if len(assignments) != 1:
        raise ValueError("Fonte deve ter exatamente uma definição literal de PRECOS.")
    artifact = {
        "sourcePath": source.relative_to(root).as_posix(),
        "sourceSha256": hashlib.sha256(raw).hexdigest(),
        "publicationState": "hypothesis",
        "prices": ast.literal_eval(assignments[0].value),
    }
    expected = (json.dumps(artifact, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    if args.mode == "write":
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(expected)
    elif not target.exists() or json.loads(target.read_text(encoding="utf-8")) != artifact:
        raise SystemExit("Artefato divergente. Execute export-family-pricing.py write e revise o delta.")
    print(f"{args.mode}: fonte {artifact['sourceSha256']}; hipótese comercial, sem publicação.")


if __name__ == "__main__":
    main()
