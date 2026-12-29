# Homologação A a H (seção 17 da missão)

Lote 8, 21/11/2026. A régua é a seção 17 de [`missao-original.md`](missao-original.md): "A
implementação só deve ser considerada completa depois de ser exercitada com projetos reais e
cenários de estresse." Para cada item que a seção pede há uma linha com o que foi feito, a prova
versionada e onde ela foi conferida.

Nada foi rodado de novo para escrever este documento. As marcas vêm dos registros citados: os
documentos desta pasta, os relatórios de `docs/qa/` e as rodadas do GitHub Actions consultadas em
21/11/2026 (`gh run list` e `gh run view`, só leitura). Escrito com o Estúdio em `7fb0c4f30` e
atualizado no fim do lote 8 da missão (21/11), depois da homologação integral em `d2f238b62` e do
full review final (até `b182d1313`). As seções D e E são dos lotes da conclusão do plano, em
22/11/2026 (o jogo E nos lotes 5 a 7, o jogo D no lote 8 da conclusão), e a persistência da seção
H foi alinhada à [`persistencia-matriz.md`](persistencia-matriz.md) do mesmo dia.

## As marcas

| Marca | Quer dizer |
|---|---|
| CI Linux | passou num job do GitHub Actions em `ubuntu-24.04`, na rodada citada |
| CI Windows | passou num job em `windows-2025`, na rodada citada |
| Windows local | rodado na estação Windows 11 da equipe (Ryzen 5 5600G, 32 GB, estação compartilhada) e registrado no documento citado |
| staging logado | conferido no app de staging com a conta da equipe, no Chrome de mesa |
| emulado | CPU do editor desacelerada pelo CDP (4x ou 6x), só no Chromium, no `studio-modest-device.yml` |
| não verificado | sem rodada registrada, ou ainda não feito |

## Estado do CI quando este documento foi escrito

- **Homologação integral (`.github/workflows/studio-mission.yml`).** Roda sob pedido
  (`workflow_dispatch`) ou em push numa branch `estudio-missao-*`. A última rodada com os 12 jobs
  verdes é a **44860362872**, em `48a8d0f05` (21/11, 03:17 UTC). A última rodada é a
  **44904766980**, em `1dd1f51c6` (21/11): 11 de 12 jobs verdes; o shard 1 do Chromium no Linux
  reprovou, e a revisão do lote 1 atribui a falha ao `css-learning.spec.ts`, intermitente
  ([`revisao-2026-11-20.md`](revisao-2026-11-20.md)). **Homologação integral no fim do lote 8:
  44949817617, em `d2f238b62`** (os lotes 2 a 7 e a revisão dos lotes 6 e 7): 11 de 12 jobs verdes,
  inclusive as cinco aulas protegidas (66 de 66 objetivos, capturas abaixo), o Firefox, o WebKit, o
  Windows e o Python. O job `contracts` do Linux reprovou num teste do Estúdio que passava por sorte
  de tempo ("o resultado acompanha o programa", que esperava só um `setTimeout(0)` pelo evento do
  Blockly), consertado em `b182d1313`. Homologação seguinte, **44954172658 em `7b00717b6`**
  (todos os consertos do full review): 10 de 12 verdes; reprovaram o `css-learning.spec.ts` no
  shard 1 do Chromium (o intermitente que já tinha reprovado em `1dd1f51c6` e passou em
  `d2f238b62`) e, no `contracts` do Linux, um caso do `ProjectList.creationScope` (a janela de
  projeto novo sem a opção "Com código" na abertura; passa 3 de 3 localmente e não tinha falhado
  antes). O CI do `7b00717b6` passou no lint, nos testes do Estúdio e no typecheck de todos os
  pacotes. Os dois intermitentes foram investigados e consertados pela causa: a janela de projeto
  novo escolhia a linguagem num efeito (`ff230c579`), e o `css-learning` era perda de código na troca
  da Ponte para os Blocos (`4eddccb1b`, com o e2e `bridge-blocks-race.spec.ts`; detalhe em
  `../qa/2026-11-21-studio-lote8-staging.md`). **Homologação final, 44972735574 em `4eddccb1b`
  (22/11, 01:42 UTC): os 12 jobs verdes**, inclusive o shard 1 do Chromium no Linux, o `contracts`
  do Linux e do Windows, o Firefox, o WebKit, o Windows, o `hosted-runtime`, o Python e a medida de
  isolamento. No mesmo SHA, o CI do monorepo (44969118148) passou no lint, nos testes de todos os
  pacotes, nos testes do Estúdio, no typecheck de todos os pacotes e nos e2e do Estúdio (três shards
  do Chromium, Firefox, WebKit e o armazenamento no macOS).
- **CI do monorepo (`.github/workflows/ci.yml`, a cada push na staging).** Desde `61ef65f2d`
  nenhuma rodada terminou inteira: as seguintes foram canceladas por pushes novos ou ainda estavam
  rodando. O job `ci` reprova no lint (`biome ci`) por arquivos de outras frentes
  (`docs/arquipelago-manual/index.html` e
  `docs/aulas-interativas-legado/desafio-primeiro-jogo-v6/interacoes/protecao.html`, rodada
  44944817526), e os passos seguintes daquele job não chegam a rodar. Os três shards do Chromium da
  suíte do Estúdio (o projeto `chromium` inteiro de `packages/studio/playwright.config.ts`, com até
  duas novas tentativas no CI) terminaram verdes juntos em `2bed3c2da`, `6d495f877`, `33cd419d8` e
  `f3b11d15a`, nesta ordem. Os jobs do Estúdio no Firefox e no WebKit ficaram verdes em várias
  rodadas; a última terminada é a de `ee82d0dfd` (44944817526).
- **Workflows específicos.** `studio-classic-equivalence.yml` verde em `ee82d0dfd` (44944817550);
  `studio-export.yml` verde em `ee82d0dfd` (44944817571); `studio-engines.yml` verde em
  `d2b6ef238` (44944417041); `studio-modest-device.yml` rodou em `e5391751a` (44896882655), com os
  números em [`aparelho-modesto-emulado.md`](aparelho-modesto-emulado.md).

## Resumo

| Jogo | Estado | Onde foi conferido |
|---|---|---|
| A. Cadê Todo Mundo? | feito | CI Linux, CI Windows, Windows local, staging logado |
| B. Desafio do Primeiro Jogo | feito | CI Linux, CI Windows, Windows local, staging logado |
| C. Clássico com milhares de blocos | parcial | CI Linux, CI Windows, Windows local, emulado; três itens não verificados |
| D. Jogo 2D de grande porte | feito | Windows local (testes, navegador e editor) e CI Linux (`studio-engines.yml`, run 45087601282: as sete provas, inclusive a sessão de 10 minutos) |
| E. Jogo 3D de exploração | feito, com 384 m em vez de 1 km | CI Linux (GPU emulada), Windows local e staging logado (22/11: a galeria abria o jogo em branco, depois sem os blocos, o céu dos cenários saía preto no Estúdio e a tela vinha sem descrição; os quatro consertados) |
| F. Projeto Pro grande | parcial | CI Linux, CI Windows, Windows local, emulado |
| G. Python | parcial | CI Linux, staging logado; os custos separados não foram medidos |
| H. Falhas intencionais | parcial: 7 de 10 com prova no navegador | CI Linux, CI Windows, Windows local, staging logado, emulado |

"Feito" em A e B quer dizer que os itens pedidos têm prova. As lacunas que ficam (os vídeos
gravados, nunca acessados, e os 6 de 6 da parte 4 do Desafio com a casca ligada) estão escritas em
cada linha.

## A. Cadê Todo Mundo?

Duas aulas com Estúdio: aula 1 (22 gestos) e aula 2 (35 gestos), refeitas pelo robô que gravou as
aulas (`packages/studio/e2e/helpers/palco.ts`) dentro de `packages/studio/e2e/protected-lessons.spec.ts`.

| Item | O que foi feito | Prova | Onde foi conferido |
|---|---|---|---|
| Blocos | Os 23 tipos de bloco ensinados no Cadê (35 nos dois cursos) estão na matriz com texto, caminho na paleta, cor, campos e padrões; os projetos das aulas gravam de volta iguais e geram o código guardado | `docs/aulas-interativas-tecnico/qa/matriz-compatibilidade.test.ts` (43 testes), `packages/studio/src/blockly/__tests__/protectedCourses.test.ts` (15), `protected-lessons.spec.ts` | CI Linux e CI Windows (jobs `contracts` e `browsers`, rodadas 44860362872 e 44904766980); CI Linux (`ci.yml`, shards do Chromium verdes em `f3b11d15a`); Windows local (43 + 15 testes e os 399 gestos, [`plano-execucao.md`](plano-execucao.md)) |
| Variáveis | A contagem dos achados ("contar sem recontar") é objetivo de execução; a parte "contar-achados" da aula 2 passa com 4 de 4 | `packages/studio/scripts/check-lesson-objectives.ts` com o executor do servidor (`studio-runtime/runtime/check-objectives.mjs`); `evidencias/a3-depois-windows/cade-todo-mundo-aula-2/contar-achados.objetivos.json` | CI Linux, CI Windows, Windows local |
| Eventos | Clique e toque em sprites de grupo (`sz_g2d_on_group_click`, "Quando clicar/tocar num sprite do grupo"), refeitos pelos gestos; o passo "Clicar no sprite … do grupo" de Meus testes foi conferido com o jogo final do Cadê (clicar no esconderijo2 conta um achado) | `protected-lessons.spec.ts`; `packages/studio/e2e/student-tests.spec.ts` (Chromium, Firefox e WebKit) | CI Linux (`ci.yml`: Chromium, Firefox e WebKit); Windows local |
| Visibilidade | "Deixar o sprite … com … % de visibilidade" (`Jogo 2D → Sprites → Aparência`). Prova de que o teste morde: com o texto trocado para "Tornar o sprite…", a aula 1 reprova no gesto 14 | [`README.md`](README.md), seções A2 e A3 | O teste: CI Linux e CI Windows. A sabotagem foi feita em 17/11 na sessão em Linux fora do CI |
| Imagens | A troca das imagens do jogo na parte "personalizar" da aula 2, pelos gestos do roteiro; o jogo da aula 2 rodou na casca isolada, com o jardim desenhado | `protected-lessons.spec.ts`; [`../qa/2026-11-21-studio-casca-staging.md`](../qa/2026-11-21-studio-casca-staging.md) | CI Linux, CI Windows, Windows local; staging logado (21/11) |
| Execução | Os objetivos de execução rodam o jogo no executor de verdade do servidor (no Cadê, 2 na aula 1 e 4 na aula 2; 17 nos dois cursos). Desde `ae53e7ca0` o CI não aceita objetivo sem nota | `protected-lessons.spec.ts` com `SZ_CHECK_CHROMIUM`; [`../qa/2026-11-20-studio-course-generation-and-undo.md`](../qa/2026-11-20-studio-course-generation-and-undo.md) (17 aprovados, zero sem medição) | CI Linux, CI Windows, Windows local |
| Verificação | "Verificar projeto" na página real da aula: Cadê adulto, aula 1, parte 4, 2 de 2 objetivos | [`../qa/2026-11-20-studio-casca-staging.md`](../qa/2026-11-20-studio-casca-staging.md) | staging logado (20/11, com a casca desligada; e 21/11 com a casca ligada, de novo 2 de 2, [`../qa/2026-11-21-studio-casca-staging.md`](../qa/2026-11-21-studio-casca-staging.md)) |
| Salvamento | Rodar só depois de gravar; recarregar logo depois de uma mudança traz a mudança; os rascunhos de aula têm testes no member-shell (linha 7 de [`persistencia-matriz.md`](persistencia-matriz.md)); no staging, recarregar 50 ms depois de Rodar trouxe o último código inteiro | `packages/studio/e2e/run-save-revision.spec.ts`, `packages/studio/e2e/reload-flush.spec.ts`, `packages/member-shell/tests/lesson-draft-*.test.ts` | CI Linux (`ci.yml`), CI Windows (job `browsers` do Windows, 44904766980), staging logado (20/11). A lacuna 5 da matriz (dois reenvios apagavam a original) foi fechada em 22/11: a entrega guarda só a versão anterior, mas cada versão enviada fica em `lesson_evidence` e aparece no histórico da equipe, com o projeto inteiro para baixar (`members/tests/db/studio-submission-previous.test.ts`, `480b1d801`; `admin/tests/lesson-evidence-history.test.tsx`, `2bb893918`); a matriz registra esses testes por leitura, sem rodada citada aqui |
| Envio | "Enviar meu projeto" respondeu "Projeto enviado! Foi em 20/11/2026, 11:15:18." e "Concluir aula" respondeu "Aula concluída!"; com a casca ligada, "Enviar de novo" respondeu "Projeto enviado! Foi em 21/11/2026, 18:13:39." | [`../qa/2026-11-20-studio-casca-staging.md`](../qa/2026-11-20-studio-casca-staging.md), [`../qa/2026-11-21-studio-casca-staging.md`](../qa/2026-11-21-studio-casca-staging.md) | staging logado (20/11, casca desligada; 21/11, casca ligada) |
| Resultado visual e funcional | Capturas de cada parte antes (17/11) e depois (19/11); o jogo montado pelos gestos é o projeto final do curso, linha por linha | `evidencias/a3-antes/`; `evidencias/a3-depois-windows/manifesto.json` (`sourceCommit` `0b169f83`, Chromium 148 completo, 399 gestos, 66 objetivos aprovados) | Windows local (19/11). Depois das mudanças de 20 e 21/11: as 13 capturas e os 66 objetivos em `evidencias/a3-depois-2026-11-21-ci/` (homologação 44949817617, `d2f238b62`, Chromium 159 completo no Windows Server 2025). Vídeos gravados: nunca acessados |

## B. Desafio do Primeiro Jogo: A Chave do Farol

Três dias com Estúdio: dia 1 (55 gestos, 5 de 5 objetivos de estrutura e 4 de 4 de execução), dia
2 (99 gestos, 19 de 19 e 2 de 2) e dia 3 (188 gestos, 25 de 25 e 5 de 5), números de 17/11 no
[`README.md`](README.md), mantidos nas rodadas seguintes.

| Item | O que foi feito | Prova | Onde foi conferido |
|---|---|---|---|
| Controles | "Ativar controles clássicos" com "só as quatro direções" (`Jogo 2D → Controles → Teclado, ações e toque`), com teclado e com as setas da tela | `protected-lessons.spec.ts` (dia 1); matriz | CI Linux, CI Windows, Windows local |
| Movimento | "Mover sprite em 4 direções com setas" (`Jogo 2D → Movimento → Movimentos prontos`) e "Manter o sprite … dentro da tela"; objetivo de execução das quatro direções | `protected-lessons.spec.ts`; [`../qa/2026-11-20-studio-casca-staging.md`](../qa/2026-11-20-studio-casca-staging.md): Desafio no Kids, aula 1, parte 6, de 1 de 3 para 3 de 3 com o bloco "Manter o sprite personagem dentro da tela" | CI Linux, CI Windows, Windows local, staging logado (20/11) |
| Colisões | "Quando o sprite … começar a encostar no sprite …" (`Jogo 2D → Colisões → Encostar e bloquear`) e "Destruir o sprite" | `protected-lessons.spec.ts` (dia 2) | CI Linux, CI Windows, Windows local |
| Variáveis | "Criar variável", "Alterar variável" e "Somar … em variável" (`Programação → 🏷️ Variáveis`); objetivo "Guarde a coleta e continue com a chave ao se afastar." | `evidencias/a3-depois-windows/desafio-dia-3/decisao.objetivos.json` | CI Linux, CI Windows, Windows local |
| Condições | "Se" com "senão" (`Programação → ❓ Lógica & Se`) | o mesmo arquivo de objetivos | CI Linux, CI Windows, Windows local |
| Chave e porta do farol | Objetivos "Com a chave, acenda o farol e chame o barco." e "Sem chave, mantenha o farol apagado e mostre um aviso.", os dois de execução | `decisao.objetivos.json`; `docs/aulas-interativas-tecnico/qa/desafio-farol-browser.ts` (farol que não muda reprova) | CI Linux, CI Windows, Windows local |
| Troca de imagens | "Trocar imagem do sprite … para …"; o objetivo confere que a imagem do farol muda ao vencer, pelo nome curto `sprite.imageName` | `packages/studio/CLAUDE.md` (seção de 29/10); objetivos de execução | CI Linux, CI Windows, Windows local |
| Mensagens | "Escrever …" e "Mostrar placar …" (`Jogo 2D → Vida e placar → Indicadores e texto na tela`); parte "farol-mensagens" do dia 3 | `evidencias/a3-depois-windows/desafio-dia-3/farol-mensagens.objetivos.json` | CI Linux, CI Windows, Windows local |
| Reinício da partida | O gesto `[rodar de novo]` do roteiro do dia 2 ("Para ver, clique em Rodar de novo, no alto do Estúdio") é refeito pelo robô. O antigo "Atualizar o preview" do palco não existe desde o redesenho (achado A5, conferido em 17/11) | `docs/aulas-interativas/arquivados/desafio-primeiro-jogo/desafio-dia-2.roteiro.md`; `protected-lessons.spec.ts` | CI Linux, CI Windows, Windows local |
| Verificação e envio | Desafio no Kids, aula 1, parte 6: "Projeto enviado! Foi em 20/11/2026, 11:25:30." e "Aula concluída!" (+10 XP, +5 moedas); com a casca ligada, parte 4: Verificar respondeu (0 de 6 no projeto inicial) e "Projeto enviado! Foi em 21/11/2026, 18:15:56." | [`../qa/2026-11-20-studio-casca-staging.md`](../qa/2026-11-20-studio-casca-staging.md), [`../qa/2026-11-21-studio-casca-staging.md`](../qa/2026-11-21-studio-casca-staging.md) | staging logado (20/11, casca desligada; 21/11, casca ligada) |
| Posições e caminhos visuais | Cada caminho dos roteiros achado na paleta real da aula (matriz); o robô acha cada bloco pelo texto da paleta, como na gravação; a parte "decisao" do dia 3 monta o projeto final do curso, linha por linha | matriz; `protected-lessons.spec.ts`; capturas em `evidencias/a3-antes/` e `evidencias/a3-depois-windows/` | CI Linux, CI Windows, Windows local (capturas de 19/11). Capturas depois de 20 e 21/11: não verificado |

## C. Projeto Clássico com milhares de blocos

Projetos reais usados: **Reino Zero** (1.510 blocos) e **Reino Zero Ultra** (7.297 blocos),
comparados no navegador em 20/11 ([`classico-em-escala.md`](classico-em-escala.md)). O Pac-Man
citado na missão é um exemplo **Python** (2.021 blocos), medido em 08/11, antes da missão
([`../qa/2026-11-08-python-classic-performance.md`](../qa/2026-11-08-python-classic-performance.md)).
Fixtures: o dia 3 do Farol com os eventos repetidos até o tamanho pedido (`/aula?…&escala=N`, até
10.000) e a sequência única de instruções (`&forma=sequencia`).

| Item | O que foi feito | Prova | Onde foi conferido |
|---|---|---|---|
| Abrir | 10.000 blocos abrem nas três engines (Chromium 14,8 s, Firefox 33,9 s, WebKit 19,5 s). Com 5.002, de 3,8 a 6,2 s pela abertura adiada, dentro da meta de 8 s nesta máquina | `packages/studio/e2e/classic-scale.spec.ts`, `packages/studio/scripts/measure-classic-opening.mjs`; `evidencias/classico-equivalencia-2026-11-21/` | Windows local; CI Linux (run 44925989770: 11,9 s adiado e 36,1 s inteiro); emulado (5.002 blocos: 13,3 s a 4x e 19,3 s a 6x, fora da meta) |
| Navegar | Rolar 30 vezes 900 px com 5.002 blocos sem nenhuma tarefa longa (a base tinha 30, a maior de 349 ms); a cauda distante nasce sem desenho e volta ao chegar perto | [`classico-em-escala.md`](classico-em-escala.md), etapa 3; `packages/studio/e2e/offscreen-lifecycle.spec.ts` (Blockly de verdade, três engines) | Windows local; CI Linux e CI Windows (passo "Blockly demand-rendering lifecycle" do `studio-mission.yml`, 44904766980) |
| Procurar | "Procurar no programa" (a partir de 300 blocos, também com Ctrl+F) acha pelo modelo, inclusive na cauda sem desenho, e "Mostrar o bloco" leva até ele; desde `f84f54255` o resultado é a linha do próprio bloco | `packages/studio/e2e/classic-workspace-search.spec.ts` (2.000 blocos); `packages/studio/src/blockly/__tests__/workspaceSearch.test.ts` | CI Linux (`ci.yml`, shards verdes em `6d495f877` e depois). A correção `f84f54255`: não verificado em CI |
| Editar | Com 10.000 blocos a edição chega ao código. O gesto é uma tarefa de 220 a 354 ms; a meta de 50 ms vale até cerca de 2 mil blocos | `studio-classic-equivalence.yml`; `evidencias/classico-equivalencia-2026-11-21/perfil-do-gesto-10mil-*.txt` | Windows local, CI Linux; emulado (editar um campo com 5.002: 361 ms a 4x, 520 ms a 6x) |
| Arrastar pilhas | Arrastar o primeiro evento, que leva a cauda, com 5.002 blocos: maior tarefa de 334 ms (a base, 2.004 ms); mover uma área: 158 ms. Limite: nesse arrasto a pilha não encaixa por baixo em outro bloco | [`classico-em-escala.md`](classico-em-escala.md) | Windows local; emulado (mover a área com 5.002: 420 ms a 4x, 593 ms a 6x) |
| Desfazer e refazer | Funcionam num bloco que estava fora da página, junto com "Mostrar o bloco" e o cursor do código da Ponte | `offscreen-lifecycle.spec.ts`; `packages/studio/e2e/classic-offscreen.spec.ts` (`2fed26d57`) | CI Linux, CI Windows (44904766980), Windows local |
| Converter | Blocos para código: o mesmo estado salvo e o mesmo código com e sem a montagem sob demanda, depois de abrir, de editar no alto e de editar dentro da cauda. Código para blocos com a sequência única de 10 mil: o editor de blocos não abre e mostra "Não deu para abrir estes blocos", sem perder nenhum bloco. "Virar profissional" com milhares de blocos: não verificado | `.github/workflows/studio-classic-equivalence.yml`; `packages/studio/e2e/classic-long-sequence.spec.ts` | CI Linux (44944817550), Windows local |
| Salvar | O estado do Blockly sai em objetos comuns (`jsonPlainCopy`) antes de ir ao projeto, à Ponte, à nuvem e à exportação; a qualificação profunda do armazenamento roda com 10 mil blocos | `packages/studio/src/blockly/__tests__/savedWorkspaceState.test.ts`; `packages/studio/src/state/projectStorageBrowser.test.ts` com `STUDIO_STORAGE_DEEP=1` | CI Linux e CI Windows (job `contracts`, 44904766980). A gravação do autosave com 10 mil blocos não foi medida |
| Reabrir | Reino Zero e Reino Zero Ultra abrem com estado e código iguais aos da base; abrir não regrava o projeto (os 185 exemplos abrem sem mudar um byte, `021e5ff72`) | [`classico-em-escala.md`](classico-em-escala.md); [`revisao-2026-11-20.md`](revisao-2026-11-20.md) | Windows local |
| Executar | O Reino Zero Ultra roda sem voltar à tela de título no meio da partida | `packages/studio/e2e/reino-zero-ultra.spec.ts` | CI Linux (`ci.yml`, shards verdes em `f3b11d15a`). A fixture de 10 mil blocos rodando o jogo: não verificado |
| Trocar de modo | Blocos e Ponte com milhares de blocos | nenhuma | não verificado |

## D. Jogo 2D de grande porte

**Feito no lote 8 da conclusão (22/11/2026), conferido no Windows local e no CI Linux
(`studio-engines.yml`, run 45087601282: as sete provas do `jogo-d.flow.ts` verdes, inclusive a
sessão de 10 minutos).** O jogo D é o exemplo "Mundo das Portas": um mundo do Pinta de 96 × 72 peças com seis
regiões, três cavernas e quatro casas ligadas por 14 portas, 603 entidades, sons e músicas, tudo
feito por código, e um programa só com blocos que já existem no Jogo 2D. Detalhe e números em
[`evidencias/jogo-d-2026-11-22/`](evidencias/jogo-d-2026-11-22/README.md).

| Item pedido | Prova | Onde foi conferido |
|---|---|---|
| Vila, floresta, cavernas e interiores, centenas de entidades | `src/examples/jogoD.test.ts` (cenas no leitor do Pinta, tetos, 603 entidades) | Windows local |
| Regiões: só a região e as vizinhas ficam ativas (no máximo 300) | `jogoD.test.ts` (rodada no motor: 225 vivas na Vila) e `e2e/jogo-d.flow.ts` (recibo) | Windows local |
| Transições pelas portas, chegada certa, 70 passagens sem aviso | `jogoD.test.ts` e a sessão longa do `jogo-d.flow.ts` (pior passagem 7,8 ms) | Windows local |
| Persistência: o que foi pego continua pego; a cama guarda e o jogo volta depois de recarregar | `jogoD.test.ts` e `jogo-d.flow.ts` (site exportado) | Windows local |
| Carregamento progressivo: os destinos das portas prontos antes de passar, cache das cenas | `map-2d/__tests__/scenePlayerCache.test.ts` (também com "Quando entrar em área", o caso que a revisão pegou) e `jogoD.test.ts` (no jogo D, passar pela porta não lê nada) | Windows local |
| Sprites fora do palco não chamam desenho nenhum | `game-2d/__tests__/offscreenCulling.test.ts`, `e2e/engine-2d-offscreen.spec.ts` (0 desenhos com os 400 fora) | Windows local |
| 60 quadros por segundo: p95 ≤ 8 ms, p99 ≤ 16,7 ms, ≤ 1% acima de 20 ms | `jogo-d.flow.ts` (2,1 / 2,4 ms, 0%, com o herói andando) | Windows local |
| Sessão longa: memória e imagens estáveis, sem aviso, sem recomeço | `jogo-d.flow.ts` (10 minutos no CI: 55 voltas, 770 passagens, pior 14,3 ms, memória da última volta 3,7% acima da segunda, 11 imagens em todas; 60 s e 6 voltas no Windows local) | CI Linux (45087601282) e Windows local |
| Destino quebrado: o herói fica e o aviso sai uma vez | `jogoD.test.ts` e `jogo-d.flow.ts` | Windows local |
| Abre nos blocos e roda na prévia | `jogo-d.flow.ts` (importado no Estúdio do playground) | Windows local |

## E. Jogo 3D de exploração

**Feito nos lotes 5 a 7 da conclusão (22/11/2026), com um mundo de 384 m em vez de 1 km.** O jogo
E é um mundo do Molda Cenários com seis regiões (Vila, Floresta, Caverna, Lago, Praia, Montanha),
433 objetos juntados em 23 lotes, um lago, luzes, o herói do Molda com física, moedas e o placar
de cada região, montado pelo caminho de verdade (a oficina compila, o Estúdio importa) e sem
nada do Arquipélago. Detalhe e números em
[`evidencias/jogo-e-regioes-2026-11-22/`](evidencias/jogo-e-regioes-2026-11-22/README.md).

| Item pedido | Prova | Onde foi conferido |
|---|---|---|
| Terreno extenso, várias regiões, centenas de objetos, personagens animados, água, luzes e física | `packages/studio/playground/cenarios-integration/preparar-jogo-e.ts` (o gerador confere a ida e volta código ⇄ blocos) | CI Linux (`studio-engines.yml`, 45064624513) e Windows local |
| Carregamento por regiões: a região do herói e as vizinhas; a Caverna só entra quando ele chega; sai na volta | `packages/studio/e2e/engine-regions.spec.ts` (Vila → Floresta → Caverna → Floresta → Vila, dez vezes) | CI Linux (45064624513) |
| "Quando … entrar na região" uma vez por entrada | `engine-regions.spec.ts` (Vila 11, Floresta 20, Caverna 10) e os testes do bloco nos três motores 3D | CI Linux e Windows local |
| Objetos de GPU estáveis nas últimas voltas | `engine-regions.spec.ts` (buffers, texturas, programas e VAOs iguais nas quatro últimas voltas) | CI Linux |
| Com e sem regiões, lado a lado | `medidas.json` (quadros mais curtos com regiões, p50 217 contra 283 ms; desenhos parecidos, menos só na Vila: Vila 27 contra 31, Floresta 36 contra 35, Caverna 29 contra 27) | medida local sem SHA (`medidoEm` 22/11, 18:11 UTC, antes da rodada 45064624513 do CI; o campo `gpu` do arquivo é frase fixa do teste). A rodada 45064624513 prova as regras das linhas acima, não estes números |
| Regiões no Python (Raylib 3D) | `__tests__/cenario_test.py`, `e2e-runtime/python-raylib.spec.ts` (a rota pelas regiões) | CI Linux e Windows local |
| Na galeria "Ver os jogos prontos" | `src/examples/bigExamples.test.ts` (o arquivo fora do pacote, conferido pelo hash e recusado sem programa), `src/projects/KitGallery.placement.test.ts` (o bloco fora do lugar vira código em vez de quebrar a carga) | Windows local e staging logado (22/11: na primeira conferência o jogo abria em branco e depois sem os blocos; consertado em `c9f69bf6b`, `73f8fbc34` e `b1b3de3ab`, ver [`../qa/2026-11-22-studio-lote9-staging.md`](../qa/2026-11-22-studio-lote9-staging.md)) |
| A ferramenta Regiões no Molda Cenários (desenhar, nomear, vizinhas em par) | `packages/molda-cenarios/tests/regioes-formulario.test.ts`, `regioes-tela.test.tsx`, `playground/oficina/verificar-regioes.mjs` | Windows local e staging logado (22/11, com `CENARIOS_REGIOES` ligado: Vila e Floresta guardadas, vizinhas uma da outra; [`../qa/2026-11-22-studio-lote9-staging.md`](../qa/2026-11-22-studio-lote9-staging.md)) |

O tamanho: com os tetos de hoje, o maior mundo que o Estúdio aceita fica perto de 384 m. O motivo
é a geometria do relevo (corrigido em 23/11/2026; a versão anterior culpava o chão pintado, que
neste jogo sai a 2 pixels por metro): o terreno tem um vértice por metro e vai duas vezes no
pacote, nos lotes desenhados e na colisão do chão, e por isso 512 m passa dos 24 MiB de arquivos
por projeto e 1 km passa dos 256 MiB decodificados do pacote. Decisão dela em 23/11/2026: mundos
de 2 km, sem subir nenhum teto, pelo plano
[`docs/plans/2026-11-23-mundos-de-2km.md`](../plans/2026-11-23-mundos-de-2km.md). Os 30 quadros
por segundo valem para GPU de verdade e não são medidos no CI (GPU emulada, SwiftShader); a medida
local com placa de vídeo é o `e2e/grande-gpu.spec.ts` (`playwright.gpu.config.ts`).

## F. Projeto Pro grande

O projeto modular de 60 arquivos TypeScript que se importam em cinco camadas
(`packages/studio/e2e/fixtures/pro-workspace/modularProject.ts`), medido dentro da página em
`packages/studio/e2e/pro-workspace-performance.spec.ts` ([`pro-em-escala.md`](pro-em-escala.md)).

| Item | O que foi feito | Prova | Onde foi conferido |
|---|---|---|---|
| Muitos arquivos, JS e TS | 60 arquivos: digitar p95 32,9 ms (Linux) e 33,9 ms (Windows), abrir painel 28,9 e 30,4 ms, primeira resposta da busca 18,4 e 12,4 ms; o serviço de linguagem também com 1.000 arquivos | `evidencias/pro-modular-2026-11-20/`; `packages/studio/scripts/measure-pro-modular.ts` (`STUDIO_PRO_LANGUAGE_FILES=1000`) | CI Linux e CI Windows (homologação 44854588851 em `a674e4c16`; os 1.000 arquivos no job `contracts` de 44904766980); Windows local; emulado (digitar a 4x 47,8 ms; a 6x 55,4 ms, acima dos 50 ms) |
| Diagnósticos | Quebrar o tipo de um método da classe base acusa os arquivos fechados que dependem dela em cerca de 0,4 s; consertar tira os problemas; nenhum resultado de versão antiga aparece | `pro-workspace-performance.spec.ts`, caso "modular 60-file project" | CI Linux, CI Windows (44854588851), Windows local |
| Operações do editor | "Onde isto é usado" p95 56 ms, "Trocar nome em todo lugar" (21 arquivos) 97 ms e "Arrumar código" 87 ms, teto de 200 ms; "Organizar as importações" com teste do serviço e e2e provado por sabotagem | `evidencias/pro-operacoes-2026-11-21/windows-local.json` | Windows local. Rodada completa dos shards do CI depois de `9d8934d5a`: não confirmada |
| Dependências | Projeto novo com `npm install nanoid@5.0.9` no terminal: o `package.json` volta ao projeto, a importação funciona na prévia, `npm run build` passa e a dependência continua depois de recarregar | `packages/studio/e2e-pro-full/pro-full-preview.spec.ts` (sob demanda, `playwright.pro-full.config.ts`) | Windows local (Chrome do sistema). O build hospedado com dependências reais: CI Linux (`templates-smoke.ts` nos jobs `hosted-runtime`, `ci.yml` e `studio-runtime-image.yml`: three, React, Phaser e a faixa `^` com a trava preparada) e o Worker de staging (22/11, os mesmos modelos com 200 e os módulos saindo do caminho do próprio artefato; [`../qa/2026-11-22-studio-lote9-staging.md`](../qa/2026-11-22-studio-lote9-staging.md)) |
| Materiais | A exportação leva os materiais em `public/` com o `studio-assets/manifest.json` | `packages/studio/scripts/verify-exports.ts` | CI Linux e CI Windows (44944817571). No ensaio com tudo ligado: não exercitado |
| Testes | "Meus testes" do Pro roda no executor do servidor ("Testar o jogo" e "Testar uma função"), com os testes do core, do Members, do gateway, da rota e da gaveta | [`paineis-proposta.md`](paineis-proposta.md), lote 10 da interface | não verificado no navegador nem no staging |
| Build | O mesmo ZIP instala com `npm ci` e constrói duas vezes igual; o mesmo build, byte a byte, no Linux e no Windows, para os 15 projetos | `verify-exports.ts`; [`exportacao.md`](exportacao.md); `evidencias/exportacao-2026-11-21/windows-local.json` | CI Linux e CI Windows (44944817571), Windows local |
| Histórico | O Histórico do projeto guarda a versão antes de uma operação, compara com agora e volta | `packages/studio/src/state/__tests__/proProjectHistory.cases.ts`; `packages/studio/e2e/pro-workspace.spec.ts` ("the project history keeps the version before an operation…") | CI Linux (homologação 44949817617, `d2f238b62`, shard 3 do Chromium); Windows local. Desde o full review final, também a janela sem versões e a linha "Antes de voltar para a versão de…" (`0fe5d470e`, Windows local) |
| Execução | As três execuções: leve (montada no navegador, sem o compilador do servidor), hospedada (o Vite no contêiner) e completa (WebContainer) | `packages/studio/e2e/pro-light-runtime.spec.ts` (Chromium, Firefox e WebKit); job `hosted-runtime` ("Real build and validation in the sandbox without network"); `pro-full-preview.spec.ts` | Leve: CI Linux (`ci.yml` e homologação). Hospedada: CI Linux (44904766980). Completa: Windows local. O mesmo projeto pelo compilador de staging, lado a lado: não verificado ([`pro-execucao.md`](pro-execucao.md)) |
| Exportação | 15 de 15 projetos exportados, instalados e construídos fora do Estúdio | `.github/workflows/studio-export.yml` | CI Linux, CI Windows, Windows local |
| Editor, linguagem, prévia, console e Zappy juntos | Ensaio com a análise dos 61 arquivos, o jogo rodando, uma pergunta ao Zappy em voo (um adaptador de teste que responde em 1,5 s, não o Zappy de verdade), painéis, busca, um arquivo criado e renomeado com o jogo rodando e 10 ciclos de Parar e Rodar: digitar p95 32,0 ms (Linux) e 31,2 ms (Windows), quadros do jogo p95 16,7 e 16,8 ms, memória do editor +1,5% | `pro-workspace-performance.spec.ts`, caso "tudo ligado ao mesmo tempo"; `evidencias/pro-ensaio-2026-11-21/` | CI Linux e CI Windows (homologação de `1dd1f51c6`), Windows local. O console não aparece na lista do ensaio: não confirmado |

## G. Python

Runtimes oferecidos: Python sem biblioteca de jogo, Turtle, Pygame Zero, pygame-ce e Raylib (2D e
3D) ([`capacidades-dos-runtimes.md`](capacidades-dos-runtimes.md)).

| Item | O que foi feito | Prova | Onde foi conferido |
|---|---|---|---|
| Testes representativos no navegador | Supervisor, provedor, isolamento do host, Python clássico, jogos (o Pac-Man original chega à cena real; o Space Arena acusa a incompatibilidade de `randint` com float no CPython 3.14), mundos e física do Pinta, no Worker de verdade | `packages/studio/playwright.mission-python.config.ts` (job `python-browser-isolation`) | CI Linux (44860362872 e 44904766980) |
| Execução no contêiner | Missão e playtest Python e os objetivos do Three no contêiner isolado, sem rede | `packages/studio-runtime/tests/python-mission-smoke.ts`, `python-playtest-smoke.ts --docker`, `three-objectives-smoke.ts` (jobs `hosted-runtime` e `studio-runtime-image.yml`) | CI Linux |
| pygame-ce | Todos os jogos pygame-ce em blocos com o Python do runtime; a ponte e os materiais do Pinta com o pygame-ce 2.5.7 nativo | `packages/studio/scripts/python/pygame-block-coverage.ts --check`, `packages/studio/scripts/python/test-pinta-module.py` (job `studio-python-extensions` do `ci.yml` e job `contracts` da homologação) | CI Linux |
| Raylib | Existe a configuração `packages/studio/playwright.python-raylib.config.ts` | nenhuma rodada nesta missão | não verificado |
| Painéis no Python | Projeto novo com Pygame Zero, na distribuição nova: Desempenho com 59 quadros por segundo e 17 ms por quadro; "Pausar" ("O jogo está pausado, Quadro 355"); "Avançar 1 quadro" anda exatamente um (Quadro 356, `pos` de 308 para 310); "Investigar" com "Valores agora" e "Mostrar o bloco" | [`../qa/2026-11-21-studio-casca-staging.md`](../qa/2026-11-21-studio-casca-staging.md) | staging logado (21/11) |
| Custo do interpretador, do transporte dos quadros, da renderização e do editor, medidos à parte | Não feito nesta missão. A medição de 08/11 (antes da missão, local, Pac-Man Python) mede o editor (tarefas longas somadas de 1.393 para 106 ms), o intervalo de desenho da prévia (p95 de 33,1 para 26,0 ms) e o `Audio.play()` (de 7,6 para 0,2 ms), mas não separa interpretador e transporte. Os portões de `packages/studio/e2e-runtime/PERFORMANCE.md` (F1, F3 e Space Arena) não rodaram nesta missão | [`../qa/2026-11-08-python-classic-performance.md`](../qa/2026-11-08-python-classic-performance.md) | não verificado |

## H. Falhas intencionais

Os programas hostis moram num só lugar, `packages/studio/e2e/helpers/hostilePrograms.ts`, e rodam
em `preview-hostile-programs.spec.ts` (prévia direta, Chromium) e `preview-shell-hostile.spec.ts`
(prévia na casca, Chromium e Firefox). Desde o lote 2, "o editor sobrevive" inclui salvar com o
programa hostil rodando: o "Salvar" do menu ⋯ responde e o selo volta a "Salvo" depois que o banco
confirma. O WebKit fica fora, por decisão registrada (B4, [`isolamento-da-previa.md`](isolamento-da-previa.md)).
Os cinco programas que existiam antes do lote 2 (trabalho síncrono longo, recursão sem fim,
enxurrada de mensagens, execução interrompida e memória crescendo) são os que rodaram no CI Windows
e no emulado.

| Falha | O que se confere | Prova | Onde foi conferido |
|---|---|---|---|
| Laço infinito | A guarda corta em cerca de 4 s e as "Mensagens do jogo" dizem "laço interrompido"; o editor responde e salva | `preview-hostile-programs.spec.ts`, `preview-shell-hostile.spec.ts` | Windows local (10 de 10 na prévia direta, 9 de 9 na casca no Chromium e no Firefox); CI Linux (`ci.yml`: Chromium em `f3b11d15a`, Firefox em `ee82d0dfd`) |
| Recursão sem fim | Vira erro do jogo ("Opa, a página parou"), não do editor | os mesmos | Windows local, CI Linux, CI Windows (44904766980), emulado (4x e 6x) |
| Excesso de mensagens | A enxurrada no console e a de eventos (500 ouvintes, 2.000 teclas falsas e 2.000 mensagens forjadas por volta) não travam o editor | os mesmos | Windows local, CI Linux; a enxurrada de mensagens também em CI Windows e emulado |
| Material inválido | Cena do Pinta (v1, v2 e v3) ou do Molda com campo ou versão desconhecida recusa o projeto inteiro, sem regravar nada; a varredura dos desenhos não apaga a cena que a versão não lê | `packages/studio/src/testing/contracts/contracts.test.ts` (fixtures congeladas, `1136c01a1`); `b380d05a8`; linha 8 de [`persistencia-matriz.md`](persistencia-matriz.md) | CI Linux e CI Windows (suíte isolada do job `contracts`, 44904766980). Imagem ou som corrompido num jogo rodando: não verificado |
| Dependência ausente | No Pro, sem a pasta `node_modules` (instalação ainda não terminada) o índice das bibliotecas sai vazio e sem erro; outro erro do sistema de arquivos vira frase para a criança, sem o "ENOENT" cru | `packages/studio/src/modes/pro/dependencyDeclarations.test.ts` (`74c852e78`) | Windows local (registro do lote 6). Importar no build hospedado uma biblioteca que o `package.json` não declara (`nanoid`): recusada com 422 `DEPENDENCY_NOT_DECLARED` e o recado da criança, no CI Linux (`templates-smoke.ts`) e no Worker de staging (22/11). No WebContainer, importar sem instalar: não verificado |
| Falha de carregamento | A casca sem resposta em 4 s volta ao documento direto e avisa; um documento novo que não carrega em 3 s ganha um iframe novo; uma carga de blocos que falha mostra "Não deu para abrir estes blocos" e trava a gravação dos blocos até uma carga dar certo | `PreviewIframe.test.tsx` (`2494eb0db`); `classic-long-sequence.spec.ts` | CI Linux (`ci.yml`, shards verdes em `6d495f877` e depois), Windows local |
| Projeto acima do orçamento | Arquivo grande demais é recusado com "Este arquivo é grande demais para importar. Nada mudou na sua lista."; no Pro, a mudança que passaria das cotas do compilador é recusada e o projeto que não cabe na execução leve vai ao servidor; os tetos dos motores avisam | `ProjectTooLargeError` (`packages/studio/src/core/projectDocumentGuards.ts`); `packages/studio/src/modes/pro/lightProBuild.test.ts` (as cotas); `limitWarnings.test.ts` | CI Linux e CI Windows (suíte isolada, 44904766980) para o Pro; Windows local para os avisos dos motores. Prova no navegador: não verificado |
| Fechamento inesperado | Recarregar logo depois de uma mudança, com a CPU 6x mais lenta e com uma transação de saída abortada, traz a mudança; a marca de execução interrompida faz a prévia esperar o Rodar | `reload-flush.spec.ts` (Chromium e WebKit), `src/state/projectStorageBrowser.test.ts` (12 recargas com escrita em voo; `STUDIO_STORAGE_EXIT_FAULT=abort`), `run-save-revision.spec.ts`, o caso "depois de uma execução interrompida" | CI Linux e CI Windows (job `contracts` e `browsers`, 44904766980), staging logado (recarregar 50 ms depois de Rodar, 20/11), emulado (a execução interrompida a 4x e 6x) |
| Conflito de salvamento | A segunda aba recebe `ProjectWriteConflict` e a primeira gravação vence; um cliente v3 depois da migração não apaga o v4; a gravação pendente vai para o perfil em que nasceu | `projectStorageBrowser.test.ts` (fase de duas abas), `packages/studio/e2e/storage-downgrade.flow.ts`; [`../qa/2026-11-21-studio-casca-staging.md`](../qa/2026-11-21-studio-casca-staging.md) | CI Linux e CI Windows (job `contracts`), staging logado (troca de perfil, 21/11). Desde `299f28772` (lacuna 1 da matriz, fechada em 22/11) a cópia "(edição recuperada)" da aba que perde também é lida em navegador real, depois de recarregar e depois de fechar a aba (`runBeforeUnload`), no `packages/studio/scripts/verify-project-storage-browser.mjs` que o `projectStorageBrowser.test.ts` roda; rodada no CI com essa fase: não citada aqui |
| Código com erro de compilação | É erro do jogo, com o lugar ("Opa, a página parou"), e o conserto roda | `preview-hostile-programs.spec.ts`, caso "erro de compilação" | Windows local, CI Linux (`ci.yml`, shards verdes em `f3b11d15a`) |

O editor continua seguro e os dados preservados em todos os casos acima com prova no navegador. As
oito lacunas de persistência que o levantamento de 21/11 deixou (duas abas no mesmo projeto, a
janela de 120 ms dos blocos, o terminal do Pro na saída, a cota no WebKit, o envio da aula, a
migração interrompida de verdade, a troca de perfil no app e a subida em voo) foram fechadas em
22/11/2026, cada uma com o teste e o commit em [`persistencia-matriz.md`](persistencia-matriz.md)
(seção "As oito lacunas"). Pela matriz, continuam fora delas o Python, que não tem prova de saída
em navegador real (só IndexedDB falso), e o game-storage (o save do jogo da criança), que lê um
registro corrompido ou futuro como `{}` e o sobrescreve na próxima gravação.

## O que falta para fechar a seção 17

1. Feito no fecho do plano: a homologação integral com os consertos do full review final e da
   conferência no staging, 44972735574 em `4eddccb1b`, com os 12 jobs verdes.
2. Feito no lote 8: as capturas de depois das mudanças de 20 e 21/11 nas 13 partes
   (`evidencias/a3-depois-2026-11-21-ci/`).
3. Feito no lote 8: Verificar e Enviar com a casca ligada, Cadê adulto (2 de 2 e enviado) e Desafio
   no Kids (enviado; os 6 de 6 da parte 4 com a casca ficaram sem conferir).
4. Os jogos D e E estão feitos (lotes 5 a 8 da conclusão; o D com a sessão de 10 minutos verde no
   CI 45087601282 e o E com 384 m em vez de 1 km, decisão de produto no relatório final).
5. No C: trocar de modo, executar e "Virar profissional" com milhares de blocos.
6. No F: Meus testes do Pro no navegador (o Histórico do projeto já passou no CI, na homologação
   de `d2f238b62`; o build hospedado com dependências reais foi conferido no CI e no Worker de
   staging em 22/11).
7. No G: o Raylib, e o custo do interpretador, do transporte dos quadros, da renderização e do
   editor medidos à parte.
8. No H: material corrompido num jogo rodando, importação de biblioteca ausente e projeto acima do
   orçamento no navegador.
