# Simulados de Matemática · Construtor

O passo 5 da trilha (curso → básica → intermediária → avançada → avaliação): quatro provas em
modo avaliação, uma tentativa reservada cada.

## Versão 2 (o simulado do canvas do Construtor)

As quatro provas foram reescritas para 9 e 10 anos (4º e 5º anos), no player de prova com a casca
do Construtor: plano da prova sempre à vista, marcar para revisar, rabiscar na figura, figura em
toda questão, leitura pelo Zappy e a correção que leva ao jogo da mesma aula no Básico.

| Prova | Questões | Resposta | Arquivo |
|---|---|---|---|
| Mirim 2 · 1ª fase | 15, em 3 trechos de 5 | cinco alternativas | `importacao/mirim-2-fase-1.v2.json` |
| Mirim 2 · 2ª fase | 15, em 3 trechos de 5 | número, no teclado da tela | `importacao/mirim-2-fase-2.v2.json` |
| Canguru P | 24 (3, 4 e 5 pontos) | cinco alternativas | `importacao/canguru-p.v2.json` |
| Canguru E adaptado | 24 (3, 4 e 5 pontos) | cinco alternativas | `importacao/adaptado-canguru-e.v2.json` |

- As questões ficam em `provas/*.ts` (tipo em `provas/tipos.ts`: escolha ou número). O gerador
  confere o padrão (até 30 palavras, a certa distribuída, um porquê por errada, até 3 erros típicos
  na numérica, correção sem álgebra, figura válida, aula de 1 a 25) e o que o importador e o player
  vão ler, e escreve os `.v2.json`, os `.v2.privado.json`, `composicao.json` e
  `../vozes/simulados-construtor.elevenlabs.txt`:

  ```bash
  bun docs/aulas-interativas/construtor/matematica-olimpica/simulados/gerar-simulados-construtor.ts [--check]
  ```

- As figuras são desenhos em código (`figure.kind = 'explorador'`, ids `co-`, `co2-`, `cop-`,
  `coe-`), no member-shell (`explorador-simulado/figuras/construtor-*.tsx`).
- Cada questão leva `learning.skillKey = construtor-aula-NN` (o jogo NN do Básico do Construtor)
  e, no Canguru, os pontos em `problemFamilyKey` (`…:3pts`), que só o relatório do adulto usa.
- A questão de número pulada é entregue em branco (`state.blank`, avaliador
  `activity-interactions-v11`).
- `composicao.json` diz ao cadastro que vale a versão 2; os arquivos de antes ficam como
  histórico. O Canguru E deixa de ser copiado do Inventor: tem edição própria do Construtor.
- A importação no Admin é a etapa editorial.
