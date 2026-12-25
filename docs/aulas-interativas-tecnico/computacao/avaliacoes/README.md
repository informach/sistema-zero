# Encerramento de Computação

As atividades são autorais e usam o Complemento à BNCC de Computação como referência. São uma amostra de situações dos três eixos, Pensamento Computacional, Mundo Digital e Cultura Digital. As questões observam leitura, interpretação e aplicação. Produzir um programa, construir um artefato e colaborar em um projeto também requerem observação durante a prática. [Complemento à BNCC de Computação](https://basenacionalcomum.mec.gov.br/images/historico/anexo_parecer_cneceb_n_2_2022_bncc_computacao.pdf)

| Faixa | Referência | Encerramento |
| --- | --- | --- |
| Faísca | Educação Infantil | [Desafio mediado com 6 situações, 3 escolhas e sem nota](../../../aulas-interativas/faisca/computacao/avaliacoes/computacao-faisca-desafio-final.json) |
| Explorador | 2º e 3º anos | [Simulado com 15 questões](../../../aulas-interativas/explorador/computacao/avaliacoes/computacao-explorador-simulado-final.json) |
| Construtor | 4º e 5º anos | [Simulado com 9 questões](../../../aulas-interativas/construtor/computacao/avaliacoes/computacao-construtor-simulado-final.json) |
| Inventor | 6º e 7º anos | [Simulado com 9 questões](../../../aulas-interativas/inventor/computacao/avaliacoes/computacao-inventor-simulado-final.json) |
| Arquiteto | 8º e 9º anos | [Simulado com 9 questões](../../../aulas-interativas/arquiteto/computacao/avaliacoes/computacao-arquiteto-simulado-final.json) |
| Visionário | Ensino Médio | [Simulado com 9 questões](../../../aulas-interativas/visionario/computacao/avaliacoes/computacao-visionario-simulado-final.json) |
| Realizador | Habilidades do Ensino Médio aplicadas à vida adulta | [Simulado com 9 questões](../../../aulas-interativas/realizador/computacao/avaliacoes/computacao-realizador-simulado-final.json) |

O simulado do Explorador tem uma questão para cada habilidade do 2º e do 3º ano. Nos outros, as nove questões passam pelos três eixos, e uma situação pode cobrar mais de uma habilidade. Todos têm quatro alternativas em cada questão e a opção de deixar em branco. O total de acertos e a correção comentada de cada questão ficam disponíveis após a entrega. Na Faísca, o adulto pode ler, representar os passos com objetos e tocar na opção escolhida pela criança. A devolutiva aparece durante a prática.

## Cadastro

Cada arquivo importa uma biblioteca independente, com uma atividade e variantes para família e educador. Faça a prévia no Admin da faixa e acrescente a biblioteca ao fim da trilha de Computação correspondente quando o percurso estiver pronto. As avaliações têm as próprias chaves para que possam ser cadastradas sem alterar as bibliotecas em construção.

Cada questão tem um tema curto, que aparece na tela, e um porquê para cada alternativa errada. Na correção, o botão "Treinar" abre o jogo da faixa que treina aquela habilidade. O endereço de cada jogo está em `packages/member-shell/src/components/activity-library/explorador-simulado/treino-computacao.tsx`.

A fonte editorial com enunciados, respostas e comentários está em [questoes.ts](questoes.ts), e os desenhos das questões, em [desenhos.ts](desenhos.ts). Para regenerar ou conferir os manifestos, rode na raiz do repositório.

```sh
bun docs/aulas-interativas-tecnico/computacao/avaliacoes/gerar.ts
bun docs/aulas-interativas-tecnico/computacao/avaliacoes/gerar.ts --check
bun test ./docs/aulas-interativas-tecnico/computacao/avaliacoes/avaliacoes.test.ts
(cd packages/member-shell && bun test ./tests/computacao-simulado.test.ts ./tests/computacao-simulado-tela.test.ts)
(cd packages/community-kids && bun test ./tests/computacao-simulado.test.ts)
```
