# Simulados de Matemática · Construtor

O passo 5 da trilha (curso → básica → intermediária → avançada → avaliação): quatro provas em
modo avaliação, uma tentativa reservada cada.

## Simulados vigentes do Construtor

As quatro provas foram reescritas para 9 e 10 anos (4º e 5º anos), no player de prova com a casca
do Construtor: plano da prova sempre à vista, marcar para revisar, rabiscar na figura, figura em
toda questão, leitura pelo Zappy e a correção que leva ao jogo que treina o mesmo assunto, em
qualquer um dos três níveis.

| Prova | Questões | Resposta | Arquivo |
|---|---|---|---|
| Mirim 2 · 1ª fase | 15, em 3 trechos de 5 | cinco alternativas | `importacao/mirim-2-fase-1.v3.json` |
| Mirim 2 · 2ª fase | 15, em 3 trechos de 5 | cinco alternativas | `importacao/mirim-2-fase-2.v4.json` |
| Canguru P | 24 (3, 4 e 5 pontos) | cinco alternativas | `importacao/canguru-p.v3.json` |
| Canguru E adaptado | 24 (3, 4 e 5 pontos) | cinco alternativas | `importacao/adaptado-canguru-e.v3.json` |

- As questões ficam em `provas/*.ts` (tipo em `provas/tipos.ts`: escolha ou número). O gerador
  confere o padrão (até 30 palavras, a certa distribuída, um porquê por errada, até 3 erros típicos
  na numérica, correção sem álgebra, figura válida, aula de 1 a 45, jogo de treino em toda questão) e o que o importador e o player
  vão ler, e escreve os manifestos, os gabaritos privados, `composicao.json` e
  `../vozes/simulados-construtor.elevenlabs.txt`:

  ```bash
  bun docs/aulas-interativas/construtor/matematica-olimpica/simulados/gerar-simulados-construtor.ts [--check]
  ```

- As figuras são desenhos em código (`figure.kind = 'explorador'`, ids `co-`, `co2-`, `cop-`,
  `coe-`, `cano-`), no member-shell (`explorador-simulado/figuras/construtor-*.tsx`).
- Cada questão leva `learning.skillKey = construtor-aula-NN` (a aula do curso). O jogo do "Treinar"
  vem do campo `treino: { nivel, jogo, caso }` da questão e vai para `problemFamilyKey`
  (`…:treino-intermediario-07`); `caso` é a chave do caso que treina a mesma conta. Toda
  questão tem `treino`: o número do jogo não é o número da aula. No Canguru, os pontos ficam no fim
  (`…:3pts`) e só o relatório do adulto usa.
- O Canguru P segue o programa do 3º e 4º ano: peça que completa, folha furada, vista de trás, fila
  e quadro sem repetir no lugar de oitavos, contorno com medida, porcentagem e chance, que ficam
  nas outras provas.
- A segunda fase da Mirim 2 segue o [item 12.5 do regulamento de 2026](https://olimpiadamirim.obmep.org.br/regulamento). Ela vai do mais fácil ao mais difícil e oferece cinco alternativas com correção individual. A opção em branco é um controle do player.
- **27/12/2026, as 45 aulas:** cada questão aponta para a aula do curso de hoje, e nove questões foram
  trocadas para a prova medir os assuntos que entraram: dividir por dois algarismos, parcelas,
  temperatura, área com metades, somar perto de números redondos, virar e andar no mapa, pesquisa,
  escala e o contrário de “todas”. Nenhuma questão pede assunto que o curso não ensina.
- `composicao.json` identifica a versão de cada prova; os arquivos de antes ficam como
  histórico. O Canguru E deixa de ser copiado do Inventor: tem edição própria do Construtor.
- A importação no Admin é a etapa editorial.
