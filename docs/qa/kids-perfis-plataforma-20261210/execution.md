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
