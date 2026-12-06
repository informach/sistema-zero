# Objetivos por lógica e comportamento — implementação

Execução inline pela skill executing-plans, sem subagentes. A Helena aprovou o desenho na
conversa e acrescentou cobertura de TODOS os cursos: publicados, rascunhos e previstos.

**Objetivo:** aceitar nomes coerentes e soluções equivalentes, conferir os conceitos declarados
e o comportamento real, com verificação mais rápida e sem alterar projetos/progresso dos alunos.

**Arquitetura:** análise única por revisão, resolução de símbolos por escopo e papel no programa,
critérios de comportamento independentes da grafia e conceitos pedagógicos explícitos. O Admin,
os manifestos e os geradores usam o mesmo contrato; a execução continua autoritativa no servidor.
Não prometer equivalência universal de programas: provar os cenários e contratos da atividade,
com limites explícitos de análise e indisponibilidade distinguível de erro do aluno.

**Tecnologias:** Core TypeScript puro, IR/Blockly e AST JavaScript/Python, Members, Admin,
studio-runtime e execução isolada; QA e medições no GitHub/serviços remotos.

## Restrições

- Nenhum teste, build, navegador automatizado ou compilador pesado na máquina local.
- Preservar arquivos, código, IDs de aulas/partes/objetivos, conclusões, recompensas e permissões.
- Regras/gabaritos e provas da solução permanecem no servidor; cliente não atesta o próprio acerto.
- Identificador exato só quando representa contrato explícito da atividade. Renomear não altera
  literais de mensagens, assets, propriedades de APIs ou textos por substituição de strings.
- Declarações homônimas em escopos distintos não viram uma variável; uso sem declaração,
  referências incoerentes, código morto e resultado pronto sem causa não demonstram o objetivo.
- A mesma implementação cobre aulas, missões, bibliotecas, Kids/adulto e JS/Python nos ambientes
  oficialmente admitidos. Sem manter um motor antigo em paralelo ao novo.
- O inventário inclui conteúdo local ainda não integrado, apenas por leitura; não sobrescrever
  autoria de outras frentes. Publicação dos critérios usa CAS, backup e comparação de escopo.
- Medir custo inicial/repetição e fases dominantes. Preservar isolamento, reset, relógios, sementes,
  veredictos e limites em cada otimização. Metas anteriores permanecem critério, não prova obtida.

## 1. Inventário completo e testemunhas

Arquivos: `scripts/ci/audit-project-objectives.ts`, relatório em
`docs/qa/objetivos-semanticos-20261206/`; fontes em `docs/aulas-interativas`,
`docs/aulas-interativas-tecnico/qa`, `docs/desafios-do-jogo` e catálogo persistido.

- [ ] Inventariar objetivos, regra, linguagem, versão, curso/parte, status, nome fixo/bloco e
  proveniência do arquivo. Confrontar manifests/gabaritos/geradores e cadastros nos dois ambientes.
- [ ] Capturar RED no GitHub: renomear consistentemente chave/memória/aviso/atores; aceitar
  alternativa lógica correta; rejeitar uso incoerente, guarda falsa e reação independente.
- [ ] Registrar linha de base de execução por fase, com frio/quente e controles negativos.

## 2. Contrato e análise compartilhados

Arquivos: `packages/core/src/learning/section-progression.ts`, `project-structure.ts`,
`project-execution.ts`, `collection-memory.ts`, `game-causality.ts`; novo módulo de vínculos
semânticos e testes no mesmo diretório. Estúdio: `blockly/projectCheckAuthoring.ts`, `codeIdeas.ts`.

- [ ] Implementar índice por escopo e vínculos coerentes, com orçamento limitado e resultado
  explícito para análise inconclusiva. Analisar uma vez por revisão; compartilhar entre objetivos.
- [ ] Separar comportamento e conceito exigido. Conceitos não exigem o nome do gabarito; contratos
  de função/API explicitamente declarados conservam a assinatura necessária.
- [ ] Cobrir declarações/leitura/escrita, sombras de escopo, parâmetros, aliases e comentários/
  strings intactos. Não aceitar apenas variável sobrando ou blocos desconectados.
- [ ] Mesma semântica no JavaScript, Python e nos adaptadores dos projetos admitidos, sem inferir
  permissões de um programa nem executar código do aluno na análise estática.

## 3. Comportamento e desempenho do executor

Arquivos: `packages/studio/src/check/`, `packages/studio-runtime/runtime/check-objectives.mjs`,
contratos/SDK Python e `packages/members/src/infrastructure/gateways/studio-runtime-checker.ts`.

- [ ] Observar efeitos e relações causais nos cenários da atividade, resolvendo símbolos pelo
  papel declarado, não pela grafia da professora. Casos antes/depois, repetição e reinício.
- [ ] Qualificar compartilhamento de preparação/observações de passos comuns com contexto novo
  para cenários independentes. Provar isolamento e resultados iguais antes/depois da otimização.
- [ ] Manter cache por executável, regras, versão/recursos e autoridade; invalidar alterações.
  Não reutilizar aprovação de outra revisão, cenário, pessoa ou resultado incompleto.
- [ ] Feedback rápido e diagnóstico de etapa/custo; falha técnica não é reprovação pedagógica.

## 4. Autoria, conteúdo e prevenção

Arquivos: formulários de objetivos no Admin/member-shell; DTOs, schemas de autoria, geradores,
manifestos de TODOS os cursos/missões e `packages/core/src/activity-library/studio-objectives.ts`.

- [ ] Autoria apresenta comportamento, conceito e contrato explícito; nomes livres como padrão.
- [ ] Preservar metadados e checkpoints por todas as rotas de edição/importação/publicação.
- [ ] Migrar critérios rígidos dos publicados, rascunhos e previstos; registrar cada objetivo
  resolvido e cada exigência pedagógica intencional. Nenhum curso fica fora do inventário.
- [ ] Criar gate de CI/autoria para impedir nova exigência oculta de nome/bloco; conferir projeto
  inicial, gabarito, renomeação, alternativa válida e controles negativos antes de publicar.

## 5. Qualificação, integração e publicação

- [ ] RED/GREEN remoto, suites afetadas, tipos, imagem exata e matriz JS/Python/2D/3D/Pro admitida.
- [ ] Medir primeira verificação e repetição em condições equivalentes; não declarar lentidão
  resolvida só com cache nem trocar a matriz por um único projeto correto.
- [ ] Integrar nas stagings local/remota preservando outras frentes e a correção da Jornada.
- [ ] Publicar runtime antes dos consumidores/critérios compatíveis, com gates e recibos reais;
  conferir fluxos publicados, sem concluir/recompensar em nome dos alunos nos ensaios.
- [ ] Atualizar documentação e matriz completa, inclusive limites reais e continuidade.

## Incidente paralelo — Jornada do Lipe

06/12 13:22 UTC: conta adulta do Júlio200; Study Lipe409 por histórico sem classificação.
Previews factuais e snapshots revisados nos quatro domínios; quatro recibos aplicados sem
reescrever projetos ou atividade. Após: Jornada e lista de cursos200. Evidências privadas em
`D:/sz-python-staging-20261206/history-review-julio-*.json` e `julio-diagnostic.json`.
Demais sujeitos da staging ainda dependem da revisão de coorte da migração. Não atribuir o caso
a outro computador e não ativar GET que classifica silenciosamente o histórico.

## Retomada após o incidente de acesso

06/12,14:24UTC: o incidente exigiu também restaurar a permissão factual da equipe no fluxo
nativo de cursos e distinguir a Study com papel administrativo da prévia com SID regular.
Publicações manuais47658183998 e47660187073 concluídas; fonte Members final
`dbbf780bbaf02ac6b61340ae7cbad221496356c0`. O código está na staging remota e na local,
preservando as frentes de vagas por perfil, custódia e Jornada única.

Doze consultas com o papel real de equipe, nas três Study disponíveis, responderam200:
Jornada, coleção com oito cursos, detalhe do Cadê Todo Mundo e primeira aula. Um vínculo faltante
do histórico de uma aula do segundo perfil foi revisado e classificado pelo procedimento oficial;
os hashes dos três fatos existentes ficaram idênticos. Aceite visual solicitado separadamente.
Registro: `docs/qa/2026-12-06-admin-study-courses-staging.md`.

O inventário ampliado no GitHub47658461634 passou sem falhas de leitura:150 manifestos de aulas
e missões,1974 objetivos e64 fontes TypeScript indexadas por hash. As regras encontradas incluem
1018 verificações JS de comportamento,881 padrões de blocos e20 verificações Python de
comportamento, além dos conceitos/causalidade/funções. As64 fontes ainda precisam de reconciliação
e o catálogo persistido/local não integrado ainda precisa de confronto. O novo motor semântico
não está implementado: não marcar a auditoria ou a correção de acesso como entrega dos objetivos.
