# Revisão de matemática olímpica — 12/12/2026

**Claim:** conteúdo, formatos de publicação e código desta frente revisados; correções integradas à branch staging local e remota. Este relatório não certifica deploy nem publicação dos cursos para alunos.

**Executed:** 12/12/2026, verificações finais entre 13h26 e 13h30 BRT. Consulta final de Git e CI: 16:30:36 UTC. Evidências anteriores da produção estão versionadas em `docs/aulas-interativas-tecnico/matematica-olimpica/pesquisa/`.

**Verdict: PASS para a integração Git e as verificações específicas da entrega.** A homologação remota continua pendente do CI. A suíte local completa das aulas tem uma falha ainda aberta fora desta frente; portanto não há declaração de aprovação integral do monorepo.

## Estado da integração

- Autoria: `71b857e2ac5848e4823e80aca4ca3eecae492c31`.
- Integração de matemática sobre staging atualizada: `c7148e3c79dd2cef16e189710ec5690846c7dcf6`.
- Correção adicional do teste instável de anexos: `950ce5359d77637c3520b7d0eb55a428f3c7c9ce`.
- `git rev-parse HEAD` no worktree staging e `git ls-remote origin refs/heads/staging` retornam esse mesmo último SHA. Exit code: 0. `git status --porcelain` não retorna alterações no worktree staging.
- CI: https://github.com/informach/sistema-zero/actions/runs/48996723742. Estado observado: **pending**. A execução anterior de outra frente ainda ocupa o grupo de concorrência. Nenhuma execução ativa foi cancelada nem houve bypass dos gates.
- O deploy automático depende do CI verde. O ambiente consultado ainda servia a versão anterior `0c71fe7ff64049d02a7958e8dfd61db7965ac56e`; não houve comprovação de deploy desta revisão.
- A frente OLITEF e alterações compartilhadas de outros trabalhos foram preservadas. Os links de matemática nos READMEs foram separados no índice Git; arquivos financeiros não foram incluídos no commit desta frente.

## Correções e lacunas tratadas

1. Representações de fila e sequência preservam quantidade, ordem e alinhamento; a posição perguntada fica oculta na figura pública e aparece na resolução. Figuras pequenas foram ajustadas à função matemática.
2. O painel de peças impede sobreposição, conserva a coleção ao mover/girar/desfazer, limita rascunhos e aceita teclado. Uma falha de armazenamento passa a ser informada sem impedir a atividade. A ferramenta carrega sob demanda e fica desativada em avaliações reservadas.
3. Os simulados agora são uma atividade com múltiplas etapas dentro da mesma tentativa. Respostas, pistas e soluções não são enviadas à projeção pública do aluno. Há opção de deixar questão em branco.
4. Foram eliminadas repetições entre os 306 enunciados reservados. Os 18 problemas discursivos foram reescritos com subitens relacionados; os menores receberam quantidades e representações mais concretas.
5. A validação passou do simples JSON portátil ao contrato real de publicação da plataforma. Critérios das questões abertas e oficinas foram corrigidos para esse contrato. O registro de explicação não equivale a correção automática do raciocínio.
6. A conferência independente passou a cobrir as 1.618 questões fechadas autorais e as 288 objetivas dos simulados, sem divergências. As 551 abertas têm rubricas; não foram apresentadas como solucionadas por um oráculo automático.
7. Foram revistas falas, âncoras de edição, comandos concretos da Faísca, leitura de operadores e frações, e dependências de caminhos absolutos. A indicação de papel como prática principal foi removida de um caso para educadores.
8. Os 33 pares Word/PDF foram renderizados e medidos novamente: 4.348 páginas em cada formato. A verificação integral de limites foi complementada por inspeção visual de amostras de todas as faixas, capas, conceitos, filas, sequências e correções discursivas.
9. O editor preserva geometria e recursos de uma ilustração importada. Regressões de privacidade, importação, publicação e renderização entraram nos testes canônicos.
10. O CI anterior expôs um teste de anexo que calculava uma janela de dois segundos com duas leituras do relógio. A preparação agora usa um único instante. Um teste com relógio que avança reproduziu a falha anterior e passou após a correção; a validação de segurança de produção permaneceu intacta.

## Command, exit code e output summary

Os comandos abaixo foram executados a partir do worktree `C:/Users/tocha/projects/sistema-zero-staging`, salvo indicação. Os testes de pacote rodam no respectivo diretório e com seu preload, sem misturar suítes de vários pacotes em uma execução pela raiz.

| Verificação | Comando ou entrada | Resultado / Exit code | Evidência |
|---|---|---|---|
| Core, estado final | `bun --no-env-file test tests/activity-illustration.test.ts tests/activity-interactions.test.ts tests/activity-library.test.ts tests/activity-manifests.test.ts` em `packages/core` | 42 pass, 0 fail / 0 | `.cache/matematica-review/final-core.log` |
| Player, estado final | `bun --no-env-file test tests/activity-interaction-routes.test.ts tests/activity-labs-render.test.tsx tests/activity-pieces-fields.test.tsx tests/activity-player-public-bundle.test.ts tests/math-board-state.test.ts` em `packages/member-shell` | 17 pass, 0 fail / 0 | `.cache/matematica-review/final-member-shell.log` |
| Admin e relógio, estado final | `bun --no-env-file test tests/activity-interaction-editor.test.tsx tests/activity-manifests-ui.test.ts tests/hub-route-handlers.test.ts` em `packages/admin` | 18 pass, 0 fail / 0 | `.cache/matematica-review/final-admin.log` |
| QA canônico de matemática, estado final | `bun --no-env-file test docs/aulas-interativas-tecnico/qa/matematica-olimpica.test.ts` | 4 pass, 0 fail, 4.412 verificações / 0 | `.cache/matematica-review/final-matematica.log` |
| TypeScript Admin | `bun node_modules/typescript/bin/tsc --noEmit --pretty false` em `packages/admin` | Sem erros / 0; repetido após o último commit | `.cache/matematica-review/types-admin-recheck.log` e repetição final |
| TypeScript Kids | Mesmo comando em `packages/community-kids` | Sem erros / 0; repetido após o último commit | `.cache/matematica-review/types-kids-recheck.log` e repetição final |
| Biome integral | `bun run ci --diagnostic-level=error --max-diagnostics=10` | 26.794 arquivos, sem erros / 0; repetição após o último commit também aprovada, em 77 segundos | `.cache/matematica-review/biome.log`, `biome-final.log` |
| QA amplo das aulas | `bun --no-env-file test docs/aulas-interativas-tecnico/qa` | 1.584 pass, 4 fail / 1; veja limites abaixo | `.cache/matematica-review/qa-aulas.log` |
| Repetição CPython com versão correta | Testes CPython de A Tartaruga com Python 3.14 no PATH | 12 pass, 0 fail / 0; resolve três falhas de ambiente da execução ampla | `.cache/matematica-review/tartaruga-python314.log` |
| Prova do teste instável de anexos | `bun --no-env-file test tests/hub-route-handlers.test.ts` em `packages/admin`, com a preparação antiga restaurada temporariamente e depois revertida | Antes: falha reproduzida / 1. Depois: 6 pass, 0 fail / 0 | `.cache/matematica-review/hub-relogio-repro.log`, `hub-relogio-final.log` |

Os quatro grupos finais somam **81 testes aprovados, nenhum reprovado**. A quantidade de verificações internas é maior que a quantidade de testes. Não foram somadas novamente execuções repetidas.

### Produção editorial e documental

- 9 cursos: 7 faixas de alunos, pais/responsáveis e professores/educadores; 253 aulas, 1.214 partes de vídeo roteirizadas. Não são vídeos gravados.
- 2.812 atividades distintas de prática; 16 simulados reservados, com 306 questões.
- 128 arquivos nativos, 2.849 entradas de importação, 54 montagens com peças incluindo repetições de distribuição, arquivo máximo de 1.740.660 bytes; todos os rascunhos materializados passam pelo contrato real de publicação. As entradas incluem oficinas distribuídas em mais de um lugar; não equivalem a atividades distintas.
- Bancos e relatórios ligados por hashes: o QA final confere que a matemática validada corresponde aos arquivos atuais.
- Relatórios versionados: `pesquisa/validacao-nativa.json`, `validacao-cursos.json`, `verificacao-editorial.json`, `verificacao-documentos.json`, `verificacao-representacoes.json`, `verificacao-experiencias.json`.
- A revisão detalhada de autoria, didática, segurança e materiais está em `docs/aulas-interativas-tecnico/matematica-olimpica/REVISAO-E-INTEGRACAO.md`. Reprodutibilidade e limitações estão em `PRODUCAO-E-VALIDACAO.md`.

## Warnings e Errors

- **FAIL local ainda aberto, fora desta frente:** o teste de A Tartaruga que exige que o gerador não altere nenhum arquivo encontrou diferenças em sete arquivos no Windows. A causa dessas diferenças não foi determinada nesta revisão. Esse gerador não foi alterado para contornar o teste. O job remoto `ci-demais` da versão anterior `d8d9a802b3136ec12db4895669fb3605044b87b9` passou no Linux; isso é contexto, não prova do CI desta entrega.
- As outras três falhas locais de A Tartaruga eram incompatibilidade da execução com CPython 3.13; o analisador exige 3.14. A repetição com 3.14 passou.
- Uma execução inicial de múltiplos pacotes pela raiz foi descartada como evidência: não aplicava os preloads corretos e contaminava o ambiente entre suítes. Os testes finais acima foram executados por pacote.
- Não há aprovação remota desta revisão enquanto o run `48996723742` estiver pendente. Builds completos, banco e E2E dos serviços dependem desse gate.
- Os cursos e bibliotecas são arquivos de produção/importação. Não houve publicação em massa de dados, vídeos fictícios ou simulação de matrícula de alunos. Avatar Helena/Júlio, vídeos e voz ElevenLabs definitiva ainda dependem de produção.
- O tempo de simulado é uma referência, sem encerramento automático por cronômetro. O player não soma automaticamente a pontuação ponderada/penalização do Canguru. Os critérios estão nos materiais de correção; discursivas exigem análise humana.
- A inspeção visual foi amostral; as medições de limites e rodapé cobriram todos os documentos. Nenhuma promessa de acerto integral ou medalha substitui avaliação real do aluno.

## Automated Coverage

**Support detected:** sim. Bun e Playwright; a execução remota `.github/workflows/ci.yml` é o contrato integral de build, banco e E2E, seguido do deploy de staging. Os comandos canônicos são definidos nos pacotes e chamados por esse workflow; não há uma execução local única equivalente sem serviços e credenciais de CI.

**Specs adicionados/alterados:**

- `docs/aulas-interativas-tecnico/qa/matematica-olimpica.test.ts`: publicação de todos os arquivos, uma tentativa por prova, projeção privada/pública, hashes e manifestos das 253 aulas.
- `packages/core/tests/activity-illustration.test.ts`: figuras válidas, limites e exclusão de dados privados/executáveis.
- `packages/member-shell/tests/math-board-state.test.ts`: fila, limites, colisão, preservação da coleção e retomada de rascunho.
- `packages/admin/tests/activity-interaction-editor.test.tsx`: preservação de ilustração e ferramentas importadas.
- `packages/admin/tests/hub-route-handlers.test.ts`: regressão determinística do relógio.
- `producao/conferir-representacoes.py` e `conferir-experiencias.py`: testes de navegador dos componentes reais nas prévias locais.

**Required flows:** importação/publicação estrutural (`existing-e2e` na entrada CLI/QA, sem publicar dados), representação local e oficinas (`existing-e2e` pelas prévias Playwright), inspeção visual editorial (`manual-only`), importação/publicação/matrícula e uso completo no ambiente implantado (`blocked`: CI/deploy ainda não executados e mídia final não produzida).

## Browser Evidence

**Dev server URL:** `http://127.0.0.1:8771`, servidor de prévia local dos arquivos do repositório. As prévias exercitam o mesmo componente de representação usado pelo player, mas não substituem o E2E autenticado completo da plataforma.

**Flows tested count:** 10 verificações automatizadas nas duas prévias, mais inspeção remota somente de leitura.

| Fluxo / entrada e saída | Verdict | Evidência no workspace de autoria |
|---|---|---|
| `/docs/aulas-interativas-tecnico/matematica-olimpica/experiencias/representacao.html`: adicionar cinco peças em fila; recusar colisão; mover/girar/desfazer; arrasto e teclado; retomada/registro; falha real de armazenamento. A URL permanece a mesma. | PASS, seis verificações | `tmp/matematica-olimpica/inspecao/representacao-desktop.png`, `representacao-mobile.png`; `pesquisa/verificacao-representacoes.json` |
| `/docs/aulas-interativas-tecnico/matematica-olimpica/experiencias/index.html?faixa=faisca`: planificações válidas/inválidas, contagem de caminhos, percurso adulto e quatro oficinas sem rolagem horizontal. Mudança de faixa na própria página. | PASS, quatro verificações | `tmp/matematica-olimpica/inspecao/laboratorio-desktop.png`, `laboratorio-faces.png`, `laboratorio-mobile.png`; `pesquisa/verificacao-experiencias.json` |
| `https://community-kids-staging.up.railway.app/`: painel autenticado abre; `/bibliotecas` redireciona para `/trilhas` do perfil Explorador. | PASS somente para a versão anterior implantada | Snapshot da sessão Playwright; sem alteração de projetos, matrículas ou atividades |

**Viewports tested:** representação 1.200×1.100 e 390×844; oficinas 1.440×1.100 e 390×844. A versão remota foi consultada no viewport padrão.

**Authentication method:** prévias sem autenticação; staging com sessão QA existente. Não foram alterados dados de alunos.

**Blocked flows:** uso dos novos cursos no staging implantado, teste autenticado após deploy e comparação de desempenho antes/depois. Não há medição pós-deploy desta revisão. A consulta de desempenho da versão anterior é apenas uma observação de navegação fria, sem controle de rede/CPU.

## Conclusão operacional

O conteúdo e as correções estão integrados no Git local e remoto. O próximo marco de aceitação é o resultado do CI do SHA integrado e, se aprovado, o deploy automático e a homologação dos serviços. Esses marcos permanecem explicitamente pendentes neste relatório.
