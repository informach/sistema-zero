# Registros: caso próprio do Inventor nos jogos de Matemática (22/12/2026)

Scripts de uso único que trocaram, no core, os 19 jogos da Matemática do Inventor que repetiam o caso do Construtor com os mesmos números (aulas 1, 2, 3, 4, 9, 12, 14, 15, 17, 19, 22, 23, 24, 25, 26, 29, 30, 31 e 32, os dois momentos). **Todos já foram aplicados.** Ficam aqui como registro do que foi feito. Rodar de novo não reproduz o resultado (os arquivos já mudaram) e pode estragar o que está certo. As decisões e a tabela dos casos estão no [REVIEW](../../../../../aulas-interativas/inventor/matematica-olimpica/producao-flat2d/REVIEW.md), na seção “Adequação à faixa”.

| Script | O que fez |
| --- | --- |
| `momento1_antes.py` | Montou o `CASO_ANTES_DO_INVENTOR` de `packages/core/src/activity-games/explorador/antes-do-inventor.ts`: o momento 1 de antes, que o Arquiteto e o Realizador continuam usando. |
| `momento1_nr1.py` | Momento 1 das aulas 1, 2, 3, 4, 9, 12 e 17 (`nr1-aulas.ts`) e a previsão do momento 2 das aulas 1 a 4. |
| `momento1_nr2.py` | Momento 1 das 12 aulas do `nr2-aulas.ts` (o caso vai no `CasoProprio` do `par`). |
| `momento1_revisao.py` | Revisão do momento 1 das aulas 14, 19, 22, 31 e 32, cujos números os vídeos já diziam. A aula 12 foi revista à mão. |
| `momento2_antes.py` | Guardou no `MOMENTO2_ANTES_DO_INVENTOR` o momento 2 de antes. |
| `momento2_nr1.py` | Momento 2 das aulas 1, 2, 3, 4, 9, 12 e 17. |
| `momento2_nr2.py` | Momento 2 das 12 aulas do `nr2-aulas.ts`. |
| `momento2_fixtures.py` | Testes de DOM do momento 2 em `packages/member-shell/tests/fixtures/aulas-inventor-nr{1,2}-dom.fixture.tsx`. |
| `ditos.py` | Consulta, não escreve nada: diz se um número é dito nos clipes de uma aula, com a régua do `checar.py`. Foi usado para escolher números que os vídeos não falam. |
| `falas.py` | Consulta, não escreve nada: imprime a fala e as imagens dos clipes das aulas pedidas. |

O que conferiu o resultado continua valendo e deve ser rodado a cada mudança:
- `../catalogos.ts --comparar <antes.json>`: só momentos do Inventor mudam; o Arquiteto, o Visionário, o Realizador e as faixas de antes ficam idênticos.
- `../checar.py`: nenhum clipe diz uma resposta do jogo (tabela `RESPOSTAS`).
- Os testes `packages/core/tests/aulas-inventor-nr{1,2}.test.ts` e `packages/member-shell/tests/aulas-inventor-nr{1,2}.test.ts`.
