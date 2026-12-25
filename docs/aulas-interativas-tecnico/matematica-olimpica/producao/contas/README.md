# Contas refeitas

Cada questão numérica da prática é calculada duas vezes: uma pela resposta guardada no banco e outra
aqui, por um caminho diferente. Os enunciados iniciais usam as regras de `../conferir-editorial.py`.
Enunciado novo ou reescrito entra no arquivo da sua faixa (`construtor.py`, `inventor.py`...).

```python
from itertools import combinations

REFERENCIAS = {
    'Entre 6 pessoas, quantos grupos de 3 dá para formar sem que A e B fiquem no mesmo grupo?':
        lambda: sum(not {0, 1} <= set(g) for g in combinations(range(6), 3)),
}
```

- A chave é o enunciado inteiro, igual ao do banco. Mudou uma palavra, a conta precisa ser relida.
- O valor vem de uma contagem, busca ou construção. Não copie a resposta nem a fórmula da solução.
- Enunciado que saiu do banco sai daqui também: a conferência acusa a sobra.

Para conferir: `python docs/aulas-interativas-tecnico/matematica-olimpica/producao/conferir-editorial.py`.
