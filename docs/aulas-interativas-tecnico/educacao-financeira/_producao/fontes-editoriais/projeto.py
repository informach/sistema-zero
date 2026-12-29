"""Caminhos de construção explícitos, independentes do computador da autoria."""
from pathlib import Path
import os

def repository():
    explicit=os.environ.get('SZ_FINANCE_REPO')
    if explicit:return Path(explicit).resolve()
    for parent in Path(__file__).resolve().parents:
        if (parent/'package.json').is_file() and (parent/'packages/core').is_dir():return parent
    raise RuntimeError('Defina SZ_FINANCE_REPO para a raiz do repositório.')

REPO=repository()
BASE=Path(os.environ.get('SZ_FINANCE_BUILD_DIR',REPO/'.cache/educacao-financeira')).resolve()
COMMON=REPO/'docs/aulas-interativas-tecnico/educacao-financeira'
TARGETS={band:REPO/'docs/aulas-interativas'/band/'educacao-financeira' for band in ['faisca','explorador','construtor','inventor','arquiteto','visionario','realizador']}
TARGETS.update({'realizador-responsaveis':REPO/'docs/aulas-interativas/pais/educacao-financeira','realizador-educadores':REPO/'docs/aulas-interativas/professores/educacao-financeira'})
