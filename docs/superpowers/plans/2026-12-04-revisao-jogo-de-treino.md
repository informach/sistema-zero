# Revisão e integração do Jogo de Treino

Estado: código revisado e integrado em staging local e remota; CI/deploy geral em acompanhamento.
Sem produção.

Objetivo: revisar a extensão e os recursos gerais introduzidos por ela, corrigir falhas
reproduzidas e integrar em staging sem perder projetos ou trabalho das outras frentes.

Referências aprovadas: proposta completa da Família (Downloads, capítulos 13 e 15),
Jogos que a criança constrói.html e Jogo de Treino no Estúdio-project. São referências
de produto; as pranchas não comprovam execução nem cobertura curricular publicada.

Base inicial: staging `46c0f613e0b9af243675ee8f96f80c326a5d12cc`.
Área isolada: `D:/sz-jogo-treino-review-20261204`. Evidências privadas em
`D:/review-jogo-treino-20261204`. Checkout principal preservado.

## Restrições e arquitetura

- Extensão oficial JavaScript, runtime DOM/SVG, catálogo/codec próprios; preservar
  blocos, IR, código, materiais e metadados existentes.
- Nenhum build, suíte, conversão ou renderização extensa local. Qualificação no GitHub.
- Não alterar compras, direitos, conteúdo publicado ou produção nesta entrega.
- Integrações das bibliotecas pertencem às frentes P1-10/P1-11: revisar os contratos
  e atualizar o repasse com evidências, sem declarar o player completo por causa do motor.
- Estúdio livre continua sujeito às fontes de acesso e aos blocos conquistados.
- A referência prevê 25 representações; o catálogo encontrado oferece 16. Inventariar
  a diferença explicitamente; não confundir peças disponíveis com cobertura de toda a BNCC.

## Trabalho e aceite

- [x] Localizar a implementação remota, commits, propostas e guias de integração.
- [x] Revisar catálogo, codecs, áreas, parser, ciclo de vida, todas as mecânicas e peças.
- [x] Reproduzir no GitHub: ordem de execução na volta pela Ponte; entradas assinadas,
  decimais e extensas; soma decimal; valores que extrapolam os desenhos; reinício e pausa;
  edição guiada e seus metadados. Testes devem falhar antes e passar após a correção.
- [x] Corrigir as causas nos codecs e no motor; preservar o comportamento dos projetos antigos.
- [x] Revisar travas, lacunas, montador e eventos de autoria, incluindo salvamento e desfazer.
- [x] Exercitar runtime real em navegador, teclado, toque simulado e viewport estreito;
  conferir salvar/reabrir e código → blocos → código com Blockly real.
- [ ] Executar tipos, lint, testes focados e regressão dos consumidores remotamente.
- [x] Atualizar relatório de achados, limites de cobertura e repasse para as bibliotecas.
- [x] Integrar em staging remota com histórico normal e atualizar staging local com segurança.
- [x] Registrar SHAs e resultado do CI; distinguir integração de código de implantação efetiva.

Arquivos centrais: `training-game/{runtime,runtimeMechanics,runtimePieces,codec,catalog}.ts`,
`blockly/workspaceState.ts`, recursos gerais `blockly/{authoring,assembler,lockIcon}.ts`,
seus testes e os consumidores realmente afetados. Falhas na aplicação de um desenho não
podem alterar silenciosamente o número a ser ensinado.

## Evidência e decisões da revisão

Relatório canônico: `docs/qa/2026-12-04-jogo-de-treino.md`; auditoria estrutural em
`.audits/architectural-analysis-2026-12-04-jogo-treino.md`. A Ponte guiada é de leitura para
conservar metadados; projetos comuns seguem editáveis. Autoria usa o histórico nativo.
Paleta, player, vínculo imutável e validação server-side das bibliotecas seguem no repasse
P1-10/P1-11/F3; não são declarados concluídos por esta revisão.

Commit `219166690`: 25 cenários em cada um dos três navegadores e tipos focados passaram.
Commit `395d1d480`: composição sem conflitos com as frentes recentes de staging; cartões
autorizados passaram na reprodução focada. O CI completo revelou um import JSON sem atributo
exigido pelo Node; corrigido em `c0386b00a`, com nova qualificação remota 47396847225.
Não relaxar CI nem promover a candidata que falhou. Atualizar resultados após término.

Integração remota: PR 327, `9c3983c41`. Local: `4aecf5b99`, preservando os 11 commits locais
inéditos da Jornada sem publicá-los. Suíte específica no SHA integrado: 47398764409 passou os
25 cenários por navegador (Chromium/Firefox/WebKit) e os dois cenários de preservar/editar/reabrir
no editor real. CI geral 47398764281 aguardava a rodada anterior de staging; não se declara
implantação do aplicativo concluída. O item de regressão ampla permanece aberto até essa prova.
