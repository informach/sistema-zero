# Simulados de Matemática · Construtor

O passo 5 da trilha (curso → básica → intermediária → avançada → avaliação): quatro provas em
modo avaliação, uma tentativa reservada cada.

## Simulados vigentes do Construtor

As quatro provas foram reescritas para 9 e 10 anos (4º e 5º anos), no player de prova com a casca
do Construtor: plano da prova sempre à vista, marcar para revisar, rabiscar na figura, figura em
toda questão, leitura pelo Zappy e a correção que leva ao jogo da mesma aula no Básico.

| Prova | Questões | Resposta | Arquivo |
|---|---|---|---|
| Mirim 2 · 1ª fase | 15, em 3 trechos de 5 | cinco alternativas | `importacao/mirim-2-fase-1.v2.json` |
| Mirim 2 · 2ª fase | 15, em 3 trechos de 5 | cinco alternativas | `importacao/mirim-2-fase-2.v3.json` |
| Canguru P | 24 (3, 4 e 5 pontos) | cinco alternativas | `importacao/canguru-p.v2.json` |
| Canguru E adaptado | 24 (3, 4 e 5 pontos) | cinco alternativas | `importacao/adaptado-canguru-e.v2.json` |

- As questões ficam em `provas/*.ts` (tipo em `provas/tipos.ts`: escolha ou número). O gerador
  confere o padrão (até 30 palavras, a certa distribuída, um porquê por errada, até 3 erros típicos
  na numérica, correção sem álgebra, figura válida, aula de 1 a 25) e o que o importador e o player
  vão ler, e escreve os manifestos, os gabaritos privados, `composicao.json` e
  `../vozes/simulados-construtor.elevenlabs.txt`:

  ```bash
  bun docs/aulas-interativas/construtor/matematica-olimpica/simulados/gerar-simulados-construtor.ts [--check]
  ```

- As figuras são desenhos em código (`figure.kind = 'explorador'`, ids `co-`, `co2-`, `cop-`,
  `coe-`), no member-shell (`explorador-simulado/figuras/construtor-*.tsx`).
- Cada questão leva `learning.skillKey = construtor-aula-NN` (o jogo NN do Básico do Construtor)
  e, no Canguru, os pontos em `problemFamilyKey` (`…:3pts`), que só o relatório do adulto usa.
- A segunda fase da Mirim 2 segue o [item 12.5 do regulamento de 2026](https://olimpiadamirim.obmep.org.br/regulamento). A versão 3 mantém as respostas, os desenhos e os enunciados da versão 2 e oferece cinco alternativas com correção individual. A opção em branco é um controle do player.
- `composicao.json` identifica a versão de cada prova; os arquivos de antes ficam como
  histórico. O Canguru E deixa de ser copiado do Inventor: tem edição própria do Construtor.
- A importação no Admin é a etapa editorial.
