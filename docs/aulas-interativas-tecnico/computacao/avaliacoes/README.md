# Encerramento de Computação

As atividades são autorais e usam o Complemento à BNCC de Computação como referência. São situações dos três eixos, Pensamento Computacional, Mundo Digital e Cultura Digital. As questões observam leitura, interpretação e aplicação. Produzir um programa, construir um artefato e colaborar em um projeto também requerem observação durante a prática. [Complemento à BNCC de Computação](https://basenacionalcomum.mec.gov.br/images/historico/anexo_parecer_cneceb_n_2_2022_bncc_computacao.pdf)

| Faixa | Referência | Encerramento |
| --- | --- | --- |
| Faísca | Educação Infantil | [Jogo com 6 situações, 3 cartas em cada uma, estrela no fim e sem nota](../../../aulas-interativas/faisca/computacao/avaliacoes/computacao-faisca-desafio-final.json) |
| Explorador | 2º e 3º anos | [Simulado com 15 questões](../../../aulas-interativas/explorador/computacao/avaliacoes/computacao-explorador-simulado-final.json) |
| Construtor | 4º e 5º anos | [Simulado com 20 questões](../../../aulas-interativas/construtor/computacao/avaliacoes/computacao-construtor-simulado-final.json), com segunda prova no mesmo arquivo |
| Inventor | 6º e 7º anos | [Simulado com 20 questões](../../../aulas-interativas/inventor/computacao/avaliacoes/computacao-inventor-simulado-final.json), com segunda prova no mesmo arquivo |
| Arquiteto | 8º e 9º anos | [Simulado com 20 questões](../../../aulas-interativas/arquiteto/computacao/avaliacoes/computacao-arquiteto-simulado-final.json), com segunda prova no mesmo arquivo |
| Visionário | Ensino Médio | [Simulado com 20 questões](../../../aulas-interativas/visionario/computacao/avaliacoes/computacao-visionario-simulado-final.json), com segunda prova no mesmo arquivo |
| Realizador | Habilidades do Ensino Médio aplicadas à vida adulta | [Simulado com 20 questões](../../../aulas-interativas/realizador/computacao/avaliacoes/computacao-realizador-simulado-final.json), com segunda prova no mesmo arquivo |

O simulado do Explorador tem uma questão para cada habilidade do 2º e do 3º ano. O do Construtor cobra as 28 habilidades do 4º e do 5º ano em 20 questões, em quatro trechos de cinco. O do Inventor cobra as 21 habilidades do 6º e do 7º ano e mais duas do 6º ao 9º (EF69CO09 e EF69CO10), também em 20 questões: as outras EF69 repetem o texto das do 6º ano. O do Arquiteto cobra as 33 habilidades da faixa em 20 questões: a EF69CO09 e a EF69CO10 repetem o texto da EF08CO05 e da EF08CO06 e vão junto com elas. Os do Visionário e do Realizador cobram as 26 habilidades do Ensino Médio em 20 questões; no do Realizador, as situações são de trabalho e de vida adulta. Uma questão só conta para duas habilidades quando exige mesmo as duas. Todos têm quatro alternativas em cada questão e a opção de deixar em branco. O total de acertos e a correção comentada de cada questão ficam disponíveis após a entrega. Na Faísca, a criança joga sozinha na tela dos jogos: o Zappy lê a pergunta e cada carta, e o recado aparece na hora.

## Segunda prova

A segunda prova cobra as mesmas habilidades, na mesma ordem, com outros números e outras cenas. Ela serve para quem já fez a primeira e quer tentar de novo sem encontrar as perguntas que conhece. É a segunda variante da mesma atividade (`familia-segunda`). A trilha conta a atividade como feita com uma das duas. O título, o tempo e os temas são da atividade e valem para as duas, por isso cada questão da segunda usa o mesmo tema da primeira.

No Kids, Começar abre sempre a primeira prova. Quem já entregou encontra "Fazer outra prova" na ficha e no fim do resultado. O botão abre a prova que falta. Com as duas feitas, abre a que foi entregue há mais tempo. O resultado de cada entrega continua guardado.

## Cadastro

Cada arquivo importa uma biblioteca independente, com uma atividade e variantes para família e educador. A segunda prova é mais uma variante de família. Faça a prévia no Admin da faixa e acrescente a biblioteca ao fim da trilha de Computação correspondente quando o percurso estiver pronto. As avaliações têm as próprias chaves para que possam ser cadastradas sem alterar as bibliotecas em construção.

Cada questão tem um tema curto, que aparece na tela, e um porquê para cada alternativa errada. Na correção, o botão "Treinar" abre o jogo da faixa que treina aquela habilidade. O endereço de cada jogo está em `packages/member-shell/src/components/activity-library/explorador-simulado/treino-computacao.tsx`.

A fonte editorial com enunciados, respostas e comentários está em [questoes.ts](questoes.ts), a segunda prova, em [segunda-prova.ts](segunda-prova.ts), e os desenhos das questões, em [desenhos.ts](desenhos.ts). Para regenerar ou conferir os manifestos, rode na raiz do repositório.

```sh
bun docs/aulas-interativas-tecnico/computacao/avaliacoes/gerar.ts
bun docs/aulas-interativas-tecnico/computacao/avaliacoes/gerar.ts --check
bun test ./docs/aulas-interativas-tecnico/computacao/avaliacoes/avaliacoes.test.ts
(cd packages/member-shell && bun test ./tests/computacao-simulado.test.ts ./tests/computacao-simulado-tela.test.ts)
(cd packages/community-kids && bun test ./tests/computacao-simulado.test.ts)
```
