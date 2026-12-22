# Conteúdo dos 30 clipes da Computação do Arquiteto (fonte única do gerador).
# Os clipes moram em três arquivos, cinco aulas em cada; este junta tudo na ordem.
# Cada linha de rows: (âncora, plano, alvo, mecanismo, imagem, eventos de atuação, fica parado,
# função, pausa, nota). Ver o README.md desta pasta.

from aulas_01_05 import CLIPES as A1

try:
    from aulas_06_10 import CLIPES as A2
except ImportError:
    A2 = []
try:
    from aulas_11_15 import CLIPES as A3
except ImportError:
    A3 = []

FACA = {}

CLIPES = [*A1, *A2, *A3]
