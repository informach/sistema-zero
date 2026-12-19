# Kids e Família em staging • 19/12/2026

## O que a equipe deve encontrar

Inventário das fontes de [Matemática](../aulas-interativas/matematica-olimpica/producao/catalogo-staging.json) e [Educação financeira](../aulas-interativas/educacao-financeira/_producao/catalogo-nativo.json). Os números abaixo são metas de conferência. O deploy do código e o cadastro editorial são operações separadas.

| Perfil | Aulas de Matemática | Práticas de Matemática | Simulados de Matemática | Aulas de Educação financeira | Práticas de Educação financeira por nível | Avaliação financeira |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| Faísca | 12 | 39 | 0 | 6 | 9, 17, 17 | Desafio |
| Explorador | 18 | 54 | 3 | 13 | 44, 44, 44 | 1 |
| Construtor | 25 | 359 | 4 | 13 | 44, 44, 44 | 1 |
| Inventor | 32 | 494 | 4 | 13 | 46, 46, 46 | 1 |
| Arquiteto | 38 | 558 | 4 | 14 | 48, 48, 48 | 1 |
| Visionário | 42 | 614 | 4 | 14 | 48, 48, 48 | 1 |
| Realizador | 68 | 498 | 6 | 14 | 48, 48, 48 | 1 |
| Responsáveis | 8 | 0 | 0 | 20 | 12, 12, 12 | — |
| Educadores | 10 | 0 | 0 | 20 | 12, 12, 12 | — |

- Matemática tem 253 aulas e 46 bibliotecas nas trilhas. As 21 oficinas de peças já integram a prática. Os seis simulados próprios do Realizador têm 92 questões e 106 etapas. O catálogo também conserva referências de adaptações anteriores fora das trilhas.
- Educação financeira tem 127 aulas e 34 bibliotecas, com 956 atividades contando as avaliações. Cada coluna de prática segue a ordem básico, intermediário e avançado.
- O número de aulas considera os manifestos. Confira a disponibilidade dos vídeos finais e dos materiais separadamente.

## Verificação do perfil de teste

Em 19/12, antes da importação editorial, a trilha de Matemática da Faísca mostrava 13 atividades por nível. A de Educação financeira mostrava 16 por nível e um desafio. Essa diferença impede atestar a homologação financeira. Mesmo quando o total coincide, confira as chaves e revisões vigentes.

1. Confira a prévia no Admin de staging. Separe conflitos e rascunhos com edições independentes. Confira a edição de origem das tentativas já abertas. Siga os procedimentos de [Matemática](../aulas-interativas/matematica-olimpica/producao/CADASTRO-STAGING.md) e [Educação financeira](../aulas-interativas/educacao-financeira/_producao/REPRODUCAO.md).
2. Confira no perfil de destino a aula, a experiência interativa, a retomada e o resultado. Nas adaptações do Canguru, confira as idades de 7 a 8, 9 a 10 e 11 a 12 anos, respectivamente para Explorador, Construtor e Inventor.
3. No Realizador, compare a tentativa em andamento e o resultado com a visão do responsável. O relatório público exige que o aluno decida gerar um link. Confira a revogação e a expiração sem expor o link em evidências de QA.
4. Confronte as revisões de [ajuda do Kids](../como-fazer/README.md) e [ajuda do Família](../como-fazer-adulto/README.md) com o texto exibido. Confira os modelos de acesso sem disparar mensagens. Um endereço acessível pode conter a edição anterior.

## Conferência local

Na raiz do repositório, use os validadores de cada coleção.

```sh
bun docs/aulas-interativas/matematica-olimpica/producao/validar-nativo.ts
bun test ./docs/aulas-interativas-tecnico/qa/matematica-olimpica.test.ts
bun docs/aulas-interativas/educacao-financeira/_producao/verificar-nativo.ts
bun docs/como-fazer/validar.ts
bun docs/como-fazer-adulto/validar.ts
```
