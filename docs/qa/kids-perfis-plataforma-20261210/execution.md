# Qualificação integrada Kids por perfis

Lotes1–8 implementados e revisados; lote9 em execução. Não houve deploy.
Base integrada: a5b97daff8 (inclui staginga395dd944b e Kidsa7e25cefaf).

## Contrato de execução

A descoberta automática da raiz não detecta os workspaces; prevalecem CLAUDE.md, ci.yml e os manifests de cada pacote. Bun1.3.11, instalação congelada, Biome, tipos por workspace, suítes completas e builds em GitHub Actions. O CI completo será disparado na própria branch feature; deploy-staging exige refs/heads/staging e não ocorre nessa execução.

Browser: smoke Next standalone de login/player já existente (`bun run e2e:smoke`), cenas (`bun run e2e:scenes`) e novo ensaio `node packages/community-kids/tests/kids-platform-browser.mjs`, no harness existente `runKidsComponentBrowser`. A matriz visual utiliza componentes/modelos/CSS/fontes reais com transporte controlado; não é prova de autenticação da aplicação publicada. Não confundir com testes HTTP reais e PostgreSQL de Auth/Members/Hub. Fontes Baloo2 e Nunito são obrigatórias; falha de fonte reprova.

## Matriz

| Fluxo | Cobertura | Verificação |
| --- | --- | --- |
| Início nas sete faixas | needs-e2e, ensaio criado | começo, retomada, conclusão, falha ×375/768/1280, sem overflow |
| Trilhas | needs-e2e, ensaio criado | mapa/lista, todas etapas publicadas, nenhuma trava inventada,21 combinações |
| Menu | needs-e2e, ensaio criado | desktop/mobile, Faísca direta, Explorador Mural, gaveta/Escape, teclado, voltar |
| Apoios | needs-e2e, ensaio criado | gravação, erro conserva escolha, reducedMotion/largeControls, limpeza |
| Ouvir | visual/manual-dependent | controle real quando voz do Chromium disponível; saída audível requer aparelho com voz |
| Mural/Clube | HTTP e PostgreSQL existentes | filtro antes LIMIT/pinned, sete faixas, aniversário, reserva/replay, anexos diretos |
| Portfólio | HTTP, SQL e UI existentes | histórico público aprovado, paginação microsegundos, opt-in e pares atuais |
| Ranking | HTTP, SQL e UI existentes | sete faixas×true/false/null,18anos, snapshot/cursor, segunda-feira, prazo original |
| Admissão/continuidade | Auth HTTP/SQL e Família UI existentes |18–24,25 recusa novo/continua existente, fuso civil e29/02 |
| Login e player público | existing-e2e | smoke standalone canônico e regressões das cenas |

## Evidência preliminar

L8: tiposCore/Auth/Members/Kids exit0; SQLranking10/119; Auth8/32; regressõesdireitos/preferências52/227; UI25/101; Core/gateway/budget19/105; review0083/3 resolvidos. Medida SQL201sujeitos242ms na execução independente, fonteAuthcontrolada, não p95 de rede. Full review do plano em andamento. Resultados remotos e capturas serão acrescentados após execução.


## Full review e primeira rodada remota

Review009 concluído:2/2 resolvidos,0pendentes. Corrigiu TTL de fatos sociais até a meia-noiteSP (incluindo lease já emitido, callback de perfil público e corrida entre leituras síncronas) e preservou atalho móvel do Arquipélago sob a liberação existente. Core comparte cálculo civil; nenhuma nova concessão de jogo. Testes dirigidos e rechecagem independente verdes.

CI48616388522 em234e311a7e encontrou expectativas antigas no script de trilhas (KidsRealizador) e Auth público (agora exigeviewer), além de duas falhas de tipos em commits publicados dos editores: opção exact não suportada por TestingLibrary e creatorBand colocado nas opções de storage do Escola. Corrigidos na origem: teste confirma públicos KidsR/adultR e recusaadultF; requisição pública autenticada ainda recusa pending; nome acessível conserva correspondência exata; creatorBand fica no contexto de apresentação, sem mudar storage. Família também mantém casos18permitido/25recusado/29fevereiro.

Provas dirigidas: socialcalendar4GREEN após3RED iniciais, Coretime+social/regressões/script37/115; navMobile11/34 apósRED; aulaEscola9/66; StudioTopbar1/3; Authpending1/7; tiposMembers0 apósprimeiras correções. Próxima rodada remota reexecuta o gate completo. Nenhum deploy.


## Matriz remota, segunda rodada

CI48619113706 emd905a471d8 executou todas84combinações visuais do Início e21trilhas, gerando105capturas com fonte real. Não houve overflow; menus, alvos móveis e lista/mapa passaram antes da falha posterior de navegação. Artefato16440495635 foi baixado e capturas das sete faixas foram inspecionadas, inclusive amostras375/768/1280. O ensaio como um todo NÃO passou: a navegação nativa do Next fora do Nextserver descartava o parâmetro da persona da fixture. Corrigido apenas o harness: conserva a persona visual por sessionStorage, e verifica pathname real sem exigir query. Isso não implementa autorização por navegador.

A barreira de manutenção passou526testes/2556expectativas. Lint global detectou somente a formatação do CSS de apoios, corrigida com o formatter canônico. Nova execução completa será exigida; não rebaixar gate nem alegar sucesso das etapas ainda não executadas.

Conferência funcional autenticada de staging depende de sessão/perfil de teste, solicitados ao usuário; os dois navegadores conectados estavam sem sessão. Enquanto isso seguem as qualificações locais/remotas. Nenhuma implantação desta entrega até aqui.


A terceira rodada48620632130 completou também a navegação e Escape/teclado da fixture. O ensaio posterior de preferências usava Playwright.check(), que exige marcação imediata, enquanto o contrato do produto só confirma a escolha após resposta do servidor. Corrigido o gesto do ensaio para click()+confirmação da resposta+assert do estado final, preservando teste de erro/rollback; nenhum comportamento produtivo foi alterado para fazer teste passar. A última troca de persona também aguarda montagem e apoios antes da conferência. Nova rodada completa exige o ensaio inteiro verde.
