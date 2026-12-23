# Kids e Família em staging • 19/12/2026

## O que a equipe deve encontrar

Inventário das fontes de [Matemática](../aulas-interativas-tecnico/matematica-olimpica/producao/catalogo-staging.json) e [Educação financeira](../aulas-interativas-tecnico/educacao-financeira/_producao/catalogo-nativo.json). Os números abaixo são metas de conferência. O deploy do código e o cadastro editorial são operações separadas.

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

## Novas bibliotecas de 19/12

- [Computação da Faísca](../aulas-interativas/faisca/bibliotecas/computacao/README.md) acrescenta o Básico e o Intermediário fora dos totais acima. Cada um tem seis paradas com três rodadas cada. No Intermediário, retome a pausa antes e depois da escolha. Guarde o convite de lanche e confira o bolo em outro aparelho. O envio por sons é simulado. No mapa, teste ouvir uma instrução e interrompê-la. Inverter pilha e botão deve dar uma pista sem ganhar estrela. Desconecte a rede na gravação, repita o envio e confira uma única estrela ao voltar. Na parada da foto, a recusa deve ser respeitada.
- [Educação financeira do Realizador](../aulas-interativas/realizador/bibliotecas/educacao-financeira/) tem 48 atividades no Avançado, com três rodadas cada. A edição de jogos substitui as duas partes anteriores no catálogo. Confira as chaves para evitar contar as edições em duplicidade. Em **Meu projeto**, compare as salas de 60 e 100 lugares com 90 interessados a R$ 10. Na maior, a queda de 21 pessoas ainda cobre a meta de R$ 150 com saldo de R$ 152. A queda de 22 deixa R$ 144. Com a venda depois do aluguel, faltam R$ 100 no caixa inicial dessa sala.

## Verificação do perfil de teste

Em 19/12, antes da importação editorial, a trilha de Matemática da Faísca mostrava 13 atividades por nível. A de Educação financeira mostrava 16 por nível e um desafio. Essa diferença impede atestar a homologação financeira. Mesmo quando o total coincide, confira as chaves e revisões vigentes.

1. Confira a prévia no Admin de staging. Separe conflitos e rascunhos com edições independentes. Confira a edição de origem das tentativas já abertas. Siga os procedimentos de [Matemática](../aulas-interativas-tecnico/matematica-olimpica/producao/CADASTRO-STAGING.md) e [Educação financeira](../aulas-interativas-tecnico/educacao-financeira/_producao/REPRODUCAO.md).
2. Confira no perfil de destino a aula, a experiência interativa, a retomada e o resultado. Nas adaptações do Canguru, confira as idades de 7 a 8, 9 a 10 e 11 a 12 anos, respectivamente para Explorador, Construtor e Inventor.
3. No Realizador, compare a tentativa em andamento e o resultado com a visão do responsável. O relatório público exige que o aluno decida gerar um link. Confira a revogação e a expiração sem expor o link em evidências de QA.
4. Confronte as revisões de [ajuda do Kids](../como-fazer/README.md) e [ajuda do Família](../como-fazer-adulto/README.md) com o texto exibido. Confira os modelos de acesso sem disparar mensagens. Um endereço acessível pode conter a edição anterior.

## Recuperação em Criações

Na Faísca, confira **Tirar daqui** e **Desfazer** com um desenho do Pinta, um modelo do Molda e uma ideia do Pensa. Para testar a recuperação, use uma criação fictícia salva na conta. Espere o botão sumir e reabra a galeria. Em **Minha família**, escolha o perfil e abra **Criações**. Quem pode decidir pelo perfil pode usar **Trazer de volta** antes de completar 30 dias. Volte à ferramenta no Kids para conferir a criação. Repita com um jogo do Estúdio.

Confira também **Mudar o nome** e reabra a ferramenta da criança. O Pensa guarda o quadro no servidor. A cópia baixada pela família usa a extensão `.pensa.json`. No Molda, o nome de um modelo pode ganhar um sufixo se já existir outro igual. Um trabalho salvo só no aparelho não aparece para o responsável. Se uma ideia salva na conta não aparecer, verifique a admissão do perfil no Auth. A lista e a cópia exigem a geração exata do perfil.

## Conferência local

Na raiz do repositório, use os validadores de cada coleção.

```sh
bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/validar-nativo.ts
bun test ./docs/aulas-interativas-tecnico/qa/matematica-olimpica.test.ts
bun docs/aulas-interativas-tecnico/educacao-financeira/_producao/verificar-nativo.ts
bun docs/como-fazer/validar.ts
bun docs/como-fazer-adulto/validar.ts
```

## Limites da revisão editorial

O verificador de Matemática cruza os 25 simulados das trilhas com os gabaritos privados. Confere os 476 enunciados e as 526 etapas, sendo 436 de escolha, 65 numéricas e 25 de justificativa. A unicidade do enunciado é verificada dentro de cada perfil. Há questões em comum entre perfis. Correspondência com o gabarito e recálculo independente são verificações diferentes. O recálculo cobre 1.618 questões fechadas do banco de prática e 288 questões objetivas da coleção inicial de simulados.

Para reproduzir a conferência, use Python com as dependências do projeto e os materiais completos. O teste de peças requer a compilação da prévia antes de servir os arquivos localmente na porta 8771.

```sh
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/conferir-editorial.py
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/conferir-linguagem.py
bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/compilar-previa.ts
```

O ajuste de pontuação dos mapas altera só a instrução inicial de 1.953 atividades. Se o Admin identificar conteúdo diferente em uma versão já importada, preserve a revisão existente e trate a diferença na próxima revisão editorial. Um ajuste de pontuação não justifica retirar atividades ou interromper tentativas.
