# Simulados de Matemática · Explorador

O passo 5 da trilha (curso → básica → intermediária → avançada → avaliação): três provas em modo
avaliação, uma tentativa reservada cada.

## Versão 2 (o simulado do canvas)

As três provas foram reescritas no formato do cartão de desafio dos jogos, para 7 e 8 anos:
enunciado curto lido pelo Zappy, uma figura em cada questão (que não entrega a resposta), cinco
alternativas (números, formas ou setas), trechos com pausa e uma correção que leva ao jogo da
mesma aula.

| Prova | Questões | Trechos | Arquivo |
|---|---|---|---|
| Mirim 1 · 1ª fase | 15 | 3 de 5 | `importacao/mirim-1-fase-1.v2.json` |
| Mirim 1 · 2ª fase | 15 | 3 de 5 | `importacao/mirim-1-fase-2.v2.json` |
| Canguru P adaptado | 24 (3, 4 e 5 pontos) | 3 de 8 | `importacao/adaptado-canguru-p.v2.json` |

- As provas cobrem o conteúdo das aulas 1 a 32: 14 questões tratam dos assuntos das aulas 19 a 32,
  com figuras próprias (`explorador-desenhos-ano.ts` no core e `figuras/ano.tsx` no member-shell).
- As questões ficam em `provas/*.ts` (tipo em `provas/tipos.ts`). O gerador confere o padrão
  (até 30 palavras, a certa distribuída, um porquê por errada, correção sem álgebra, figura
  válida) e o que o importador e o player vão ler, e escreve os `.v2.json`, os `.v2.privado.json`
  (gabarito editorial), `composicao.json` e `../vozes/simulados-explorador.elevenlabs.txt`:

  ```bash
  bun docs/aulas-interativas/explorador/matematica-olimpica/simulados/gerar-simulados-explorador.ts [--check]
  ```

- As figuras são desenhos do Explorador (`figure.kind = 'explorador'`), feitos em código no
  member-shell (`explorador-simulado/figuras/`); os ids ficam em
  `packages/core/src/activity-interactions/explorador-desenhos-*.ts`.
- Cada questão leva `learning.skillKey = explorador-aula-NN` (o jogo da correção) e, no Canguru,
  os pontos em `problemFamilyKey` (`…:3pts`), que só o relatório do adulto usa.
- `composicao.json` diz ao cadastro (`producao/preparar-cadastro.py`) que vale a versão 2. Os
  arquivos de antes (`importacao/<prova>.json`, de `producao/simulados.py`) ficam como histórico.
  O Canguru P do Explorador deixa de ser copiado do Construtor: tem edição própria.
- A importação no Admin é a etapa editorial.
