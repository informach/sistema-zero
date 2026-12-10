# Integração da extensão Multiplayer na staging local, 05/12/2026

Estado: extensão integrada por caminho, sem o financeiro Família. Nenhum push da staging, deploy, banco compartilhado ou catálogo ativado por esta frente. A extensão continua oculta na loja e a prévia recusa `mp.*` para todos.

## Decisões da dona nesta rodada

1. Executar o plano inteiro do Multiplayer, lote a lote, até a MP-64.
2. Integrar na staging local. Depois da revisão R2, escolheu **extensão agora, financeiro depois**: o financeiro MP-09 a 13 fica na branch até as matrículas antigas serem qualificadas, com prova de que nenhum acesso muda.
3. Durante a construção, a extensão fica visível só para admin (entra com o anfitrião do editor, Etapa 2; nesta integração ela segue oculta para todos).

## Branches e commits

- Branch da frente: `feat/multiplayer-familia-integracao-20261203`.
  - `ceb9a54d01`: merge conciliado da staging local `f0d4117b66` (72 conflitos resolvidos por domínio).
  - `12b14836be`: o Jogo de Treino passa a ser extensão principal sem Multiplayer.
  - `bbf6e238ef`: suítes do kernel e do cliente separadas da fundação do serviço (`scripts/multiplayer/test-kernel-suites.ts`).
  - `46a19baaa3`: loja Python explica a tela ocupada antes da regra de composição.
  - `61d2b28264`: Jogo 3D preserva regras escritas antes do primeiro `runProject`.
  - `35777903a2`: apps que embutem o Estúdio acompanham `multiplayer-client`/`multiplayer-sim` (watchPatterns e seleção de deploy).
  - `63a3a9993a`: runtime regional dos jogos 2D importa os módulos exatos do Pinta.
  - `6b7e7d7773`: gerados oficiais (run `47553017963`, patch SHA-256 `b59de897b0d2c857d799017b49619f4a2864e0d3ec1f08474c2e3b59857ca79b`).
- Integração da extensão: `integra/multiplayer-extensao-20261205` (worktree `D:/sz-mp-extensao-20261205`), commit `44c6258464` sobre a staging local `f0d4117b66`, restaurando da branch só os caminhos da extensão.

## O que entrou

Core (`core/multiplayer`, documento v3 com `multiplayer` opcional, capacidades, impressão digital, subcaminhos novos), `multiplayer-sim`, `multiplayer-client`, Estúdio (extensão, blocos, simulador, adaptadores, runtime Python multiplayer), studio-runtime (gerados e perfil de validação), ajustes de Molda Cenários/Arquipélago/Pinta ligados aos subcaminhos, CI (`multiplayer-kernel`, `test-kernel-suites.ts`, kernel conferido antes dos e2e), Railway (watchPatterns) e a documentação da frente. Do serviço `packages/multiplayer` vem só o `compatibility.lock.json`, que qualifica o kernel.

## O que ficou de fora, e por quê

O financeiro Família (Members, Payments, Funil, Hub, Admin, Gateway, Auth, Catalog, Referrals) e o serviço de salas, que depende dele. A [revisão R2](REVISAO-R2-financeiro-familia-20261205.md) confirmou no código que matrículas existentes, sem os registros novos, sairiam `unregistered` e a leitura de acesso responderia `review` (503 ao abrir aula), sem preenchimento retroativo. Também: estorno de cartão pelo admin nunca chega a REFUNDED, recompra de oferta de 6 meses com matrícula legada entra em retry, concessão manual repetida responde 503, falhas transitórias da Efí sem nova tentativa, entre outros. As migrations regeneradas desse lote (Members 0276 a 0293, Payments 0040 a 0046, Funil 0032 a 0037, Hub 0035) estão só na branch.

## Correções que a integração revelou

- **Jogo de Treino recusado:** a regra de composição só conhecia os dez motores; `projectValidation` recusaria abrir projetos do Jogo de Treino. Agora ele conta como extensão principal; pedir Multiplayer nele recebe aviso com o projeto preservado. Testes em `core/src/multiplayer/composition.test.ts`.
- **Loja Python:** a mensagem de composição (que cita o Multiplayer oculto) aparecia antes da instrução de tela ocupada. Ordem restaurada, com teste.
- **Jogo 3D:** o `rules.reset()` do primeiro `runProject` apagava "Quando…" registrados à mão antes dele. Teste vermelho sem a correção e verde com ela.
- **Runtime regional dos jogos 2D (defeito já presente na staging local):** depois de `89f0720277` (Escola), o barril `core/creations` reexporta `storage-owner`, que traz zod e os esquemas de identidade. Regenerado, o runtime regional passava de 27 mil para 305 mil caracteres, acima do teto, e o gerado commitado ficou desatualizado (o CI reprovaria `check:pinta-region-runtime` no próximo push). Os importadores passaram a usar subcaminhos exatos e o runtime voltou a 27.574 caracteres. Aviso para a frente Escola.
- **Deploy:** community, community-kids, admin, members e escola passam a vigiar os dois pacotes novos.

## Provas

- Merge: prova do histórico de migrations (8 casos, 578 asserções), `migrations-journal`, `journey-migration-contract`, `durable-migration-backup`; deltas regenerados idênticos aos anteriores nos quatro pacotes.
- Members portados (um arquivo por processo): leitura de direitos, Escola E6/A4, Jornada única, cursos do aluno, autorização de curso, material da escola, vitrine.
- Composição, Jogo de Treino (codec, exemplos, revisão, runtime), lifecycle, loja Python, Jogo 3D (regras, lifecycle, runtime), runtime regional e desenho de cena do Pinta, workflows de CI e Railway.
- Grafo de imports do Members a partir das entradas do Estúdio (1.089 arquivos): não alcança `multiplayer-client`/`multiplayer-sim`, então o Dockerfile do Members não muda.
- [Revisão R3](REVISAO-R3-estudio-regressoes-20261205.md): nenhum documento salvo antigo passa a ser recusado e a impressão digital não muda para projetos sem Multiplayer.
- CI completo do commit da extensão `44c6258464`, run `47553579550`: kernel, Chromium (três grupos), Firefox, extensões Python, Molda, macOS, Windows e imagem do Members aprovados. Reprovaram e foram corrigidos depois: os quatro grupos de typecheck e o `next build` do Kids (união complexa demais em `parsers/js.ts`, tipos dos testes da Escola/Admin) e a fronteira do Arquipélago (barril `core/creations` com zod). O job `ci` não chegou às suítes, porque depende do typecheck. O WebKit reprovou nos cem recomeços (ver abaixo).

## WebKit: cem recomeços

Instrumentação com fase e tempo antes do prazo (`b9028c3ca7`). No Chromium, cerca de 2,25 s por ciclo, constante. No WebKit, cada ciclo fica mais lento (cerca de 3 s nos primeiros, 12 a 15 s perto do 90º), em todas as fases, inclusive o clique na página.

- Reaproveitar instâncias do kernel não mudou a curva (run `47562052395`); a mudança foi revertida (`299c5264fe`).
- Contadores por ciclo (run `47577590784`): quadros, Workers, DOM, listeners, portas e documentos filhos constantes nos dois navegadores.
- Troca de quatro iframes com o documento salvo, sem sala nem kernel (runs `47580633741` e `47581708744`), por 10 ciclos: com scripts, 7 s no início e 23 a 25 s no fim; sem scripts, 3,5 s estável; script inerte do mesmo tamanho (1,26 MB), estável; Chromium estável em todos.

Conclusão: o WebKit desacelera depois de cerca de 280 documentos que executam o runtime do Jogo 2D, com ou sem Multiplayer. A falha "A partida desta execução não está disponível" que apareceu em alguns ciclos é consequência da lentidão (o prazo do vínculo vence). Decisão da dona: 50 ciclos no WebKit (200 documentos) e 100 nos demais (`6f4c453f5b`). Numa criança jogando, o limite exigiria uns 70 recomeços seguidos da sala sem recarregar a página.

## Pendências e alertas

- **Mundo 3D:** o `managedProjectRun` (decisão anterior da dona na MP-38) muda o código gerado de todo projeto Mundo 3D ao ser salvo de novo. Conferir no navegador abrir, rodar, reiniciar, investigar, exportar e reabrir um projeto antigo.
- **studio-runtime:** `scene3d-pro`, `python-playtest` e o perfil de validação mudaram; o Worker precisa de deploy à mão, só quando ela pedir.
- **Distribuição Python:** as mudanças em Frame, Worker, `interpreter.py`, `turtle.py` e renderers só valem quando uma distribuição nova for publicada; exigirão regressão completa de Turtle e Pygame Zero.
- **Kernel no app implantado:** hoje o simulador recebe o kernel só pelas fixtures. Entregar o WASM qualificado ao editor faz parte do anfitrião (Etapa 2).
- **`check:pro-engine-copies`** não roda no CI normal; foi ele que mostrou o tamanho do runtime regional.
- **Staging local × `origin/staging`:** divergem (155 e 199 commits) e as migrations do Members colidem a partir de 0254. A conciliação é da coordenação; as migrations do financeiro terão de ser regeneradas outra vez depois dela.

## Fechamento da integração, 06/12/2026

A staging local recebeu, durante a qualificação, a junção com a `origin/staging` (338 commits) e vários lotes de outras frentes (Escola C2 a C4, E-3; Família; Bibliotecas). A branch da extensão mesclou a staging a cada rodada; os conflitos foram só no Estúdio (paleta com Jogo de Treino e `test-isolated.mjs`).

- CI canônico com o `ci.yml` real, runs `47605982507`, `47611380825`, `47615685252`, `47616968618`, `47622106903` e `47626703953`. Os jobs da extensão passaram em todas as rodadas em que chegaram ao fim: os quatro grupos de tipos (assim que os erros de outras frentes foram corrigidos), Chromium (três grupos), Firefox, WebKit (50 ciclos), kernel reproduzível, extensões Python, Molda, Arquipélago, macOS, Windows, imagem do Members e as suítes dos pacotes.
- O que reprovou nessas rodadas veio de código de outras frentes recém-integrado na staging local: tipos e provas de navegador da Escola (C2/C2b/C3b/C4) e da junção, o teste SSR e o relógio do player de atividades (Família/Bibliotecas), o `escola` com mock de `next/navigation`. Cada caso foi repassado à frente dona, que corrigiu na staging local.
- Intermitências registradas: a consulta da versão do Node no Windows (já conhecida) e a sala local que, sob carga no CI completo, às vezes não volta a "jogando" (Firefox ciclo 61, WebKit ciclo 19). Repetições isoladas passaram (600 recomeços no Chromium/Firefox, 200 no WebKit). O teste agora confere o botão com prazo e registra o erro da sala, para a causa aparecer na próxima ocorrência.
- Critério final, registrado: como cada rodada completa leva cerca de 1h30 e a staging local recebe commits novos nesse tempo, o último passo foi um portão (run `47629763730`) sobre o merge com a staging `9fe320d0e9`: geração e conferência de todos os gerados, lint do monorepo e tipos de todos os pacotes. Passaram, exceto dois testes novos do mural da escola (C4), repassados à frente Escola. O fast-forward da staging local foi feito sobre esse candidato.
