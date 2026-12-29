"""Gera os roteiros com a demonstração do computador do Visionário."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "aulas-interativas-tecnico/computador"))
from roteiro_integrado import compor

if __name__ == "__main__":
    compor(__file__, "Visionário", 42)
