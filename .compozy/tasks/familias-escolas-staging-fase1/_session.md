# Continuidade da revisão · 29/11/2026

Objetivo autorizado: revisar/corrigir os 19 lotes antigos e levantar as alterações necessárias para a fase 1 completa. Não executar o lote 20 antigo nem implementar toda a fase 1. Não promover produção.

## Workspace e integração

Checkout isolado: `C:/Users/tocha/projects/sistema-zero-review-fase1-20261129`, HEAD detached. Workspace original compartilhado preservado. Só staging/main existem como destinos; nenhuma branch remota/PR foi criada.

Base oficial dos lotes 18/19: `becc5f75f6099e5795555d1204afce04ca7bf6c6`, após correção 18 em `618c2ce37`. Foram preservados os commits independentes a6ac0178, 894982469 e b04a8d27b. Nosso código publicado em staging:

- `6d2df72f7c8a402e6fce930ef7a2e35dbbae12c9`: identidade, moderação, evidências, migrations e coordenação do deploy.
- `ed7b7303f774b9622e4e8a374e009c717e40fcc1`: proteção financeira, estorno e reserva do crédito da troca.
- `611cd7b3c46a84bc350ed6e1e8b701448afbdb0f`: integração de contratos revelada pelo CI.
- `dac9c0929c029b59bc2f0bd9d808ae2d648b4e4b`: DTO e fixture Admin revelados pelo CI de interfaces.

Antes de qualquer push, conferir origin/staging e SHA exato. Se outra frente avançar, integrar somente nossos caminhos em árvore Git temporária; nunca reset/stash/clean ou editar o índice/HEAD original.

## Revisão e evidências

11 achados documentados: 001/009 críticos; 002/004/005/011 altos; 003/006/007/008/010 médios. Código das onze correções integrado. Não confundir código corrigido com aprovação global/deploy. O achado 009 é herdado da main.

001/008: protocolo por fonte preparado→confirmação→ativo, tombstones e reconciliação durável; perfis arquivados e quarentena nominal legada tratados. Área passou a testar o protocolo atual; retirada já encerrada ainda finaliza Mural em retry. Auth SQL 9/45, Institutions SQL 49/452, inscrições 41, área 13, todos sem falhas.

004–007: contexto atômico de moderação, proveniência imutável, ordem única de locks e bool_and com NULL seguro. Hub 6 SQL/23 verificações e 48 regressões; Members arquivo SQL completo 7/62, sem falhas.

002/003/009/011: cancelamento de origem comprovado; slot extra por fonte; refund com CAS e UNKNOWN sem reenviar; reserva específica de crédito no mesmo Payment que o refund. Geração, destino e execução congelados; liberação só com prova; worker fecha apenas rascunho comprovadamente sem execução. Não é a razão financeira geral futura P1-07. Funnel 40/281, crédito 21/70, refund 10/33, primeira cobrança 8/54, SQL Payments 16/70, HTTP 93/337; Admin refund 2/12, todos sem falhas.

010 e ajustes de tipos: claims canônicas, readonly, fixtures reais e valores financeiros obrigatórios. O job Kids E2E da primeira integração foi verde. A compilação posterior encontrou duplicação version no Admin e fixture alargada; dac9 corrige ambas. Novos focados Admin 22/99 e 2/12 verdes. Nenhum typecheck/build local.

Logs completos: `C:/Users/tocha/projects/sistema-zero/.tmp/review-19-lotes/testes/`; seleção com hashes em `docs/familias-e-escolas/revisao-staging-fase1/evidencias.json`. Logs dos ajustes Admin em `.tmp/ci-adminfix-*.log` no checkout isolado. Não somar execuções sobrepostas como testes únicos.

## CI e infraestrutura

CI canônico 46304683598 (ed7) em acompanhamento; Kids falhou na duplicação Admin já corrigida. CI seguinte aguarda o grupo canônico; push posterior pode substituir apenas pending automaticamente. Não cancelar CI/deploy ativo. Tipos auxiliares 46305412345 (611) aprovaram identidade/aprendizagem/financeiro; interfaces ainda em fechamento naquela fotografia. Novo auxiliar 46306415376 (dac9) valida o conserto. Consultar estados reais por gh, com saída resumida. O auxiliar não substitui CI canônico.

Pesado exclusivamente GitHub. Local só focados leves, serializados; nunca bun x tsc/typecheck/build/E2E/lint global local. CI tem SQL descartável dedicado Auth/Hub/Funnel e as provas DB existentes. Deploy ordena Gateway antes Auth/Institutions; Payments antes Funnel. Não reabrir APIs S2S antigas.

Postgres exclusivo: container `sz-review-19-lotes-20261129`, porta 15479, credencial sintética review/review-local-only. Remover somente esse container ao terminar; não tocar informach-*.

Railway staging: Institutions `IDENTITY_SYNC_INTERVAL_MS=30000` criada com skipDeploys:true. Consulta READONLY contou zero plan_changes, vínculos Auth, inscrições e instituições. Não houve operação real de dinheiro nem escrita em produção. A configuração da variável não prova deploy; conferir migrações/saúde depois do CI.

## Entregáveis e próximo passo

Leitor, relatório, matriz e delta em `docs/familias-e-escolas/revisao-staging-fase1/`. As 21 tarefas P1 preservam requisitos, dependências, casos/interfaces do plano original; 89 caminhos de evidência conferidos. Inventário: 19 lotes, 889 caminhos únicos; não significa leitura integral de todos. Leitor desktop conferido; medida tablet 820 sem overflow. Isso não homologa os aplicativos.

Fontes das propostas/planos anteriores também são trabalho autorizado desta conversa, não documentos da frente antiga. Foram preservadas como fontes da rastreabilidade. Main original continua 7fe1073a8; formatação de matriz/contratos não mudou regras, valores ou conteúdo semântico. Adendo é a atualização de execução sobre staging. Não rodar verificadores integrados antigos localmente: geram PDFs/TypeScript/build e são pesados.

1. Versionar documentos por caminhos explícitos (sem pycache), gerar/verificar apenas o adendo leve e espelhar os entregáveis no workspace original sem sobrescrever fonte de aplicativos.
2. Acompanhar os tipos e o CI completo; corrigir qualquer falha real antes de concluir. Não repetir suítes locais já verdes sem mudança relevante.
3. Confirmar deploy/migrations/saúde de staging; atualizar a evidência de liberação. Não publicar produção.
4. Fechar status das issues e entregar links ao relatório/levantamento com o estado real dos gates. Nenhuma tarefa P1 é declarada implementada por esta revisão.

## Atualização de fechamento de tipos

Auxiliar 46306415376/dac9 terminou success nos quatro grupos (14 pacotes). Os 11 achados estão resolved com prova local/revisão/tipos; aprovação global/deploy continua separada. O código está congelado desde dac9; commits posteriores são documentais. Os entregáveis foram espelhados no workspace original, sem atualizar sua árvore de código. O verificador no original acusou extra-profile-slots.ts ausente porque ele ainda está em uma revisão anterior; a verificação obrigatória passou no checkout isolado correto. Isso não é defeito da correção e não autoriza sobrescrever a árvore compartilhada.


## Integração SQL do calendário

CI ed7 concluiu: falha esperada Kids/Admin anterior ao dac9, e falha nova no teste de calendário financeiro que não declarava fundingBusy:false da projeção011. Corrigida apenas expectativa exata, sem mudar implementação. SQL focal do arquivo completo passou9/0/21, log .tmp/ci-fix011-subscription-billing.log. Novo CI1fb está ativo, antecede esse ajuste de teste e poderá reproduzir a mesma falha; não cancelar. Disparar correção/acompanhar versão seguinte.

Durante a gravação, C: chegou a0bytes; somente issue011 foi truncada. A versão integral foi restaurada deHEAD e conferida; nenhuma perda de código. Log global de12MB transferido sem perda para D:/sistema-zero-review-fase1-20261129-evidencias/ci-ed7-global.log, fora doGit. Depois a unidade voltou a ter espaço. Não alterar caches globais ou trabalho de outras frentes. Banco descartável próprio foi reiniciado para a provaSQL9/0; encerrar no fechamento.


## Sintaxe do leitor documental

O CI1fb parou no lint por cor CSS inválida no leitorHTML: formatador de prosa inseriu espaço em e9af35. Corrigido na fonte; o HTML montado agora é escrito sem revisão textual sobre CSS/JS. A regra genérica de parágrafos precede a específica; Biome focado dos quatro artefatosHTML/JSON fica no verificadorleve. Regeneração/verificação passou21tarefas/89caminhos, Biome4/4limpo e navegador820semoverflow,21cartões, foco3pxrgb233/175/53. Esses são documentos, não aplicativos. NovoCI final deve incluir essa correção e o testeSQLb5. Não cancelarjobsativos.


## Consulta final de main

origin/main atualizada por leitura para f45209fca800525e6e819ce1102ead68dc14278d. Desde o plano7fe1073a8, LG07 alterou27paths; comparação direta mostra21jáequivalentes na staging, incluindo runtime/rotas/Next/testes/fontesUbuntu. Só6diferenças: registro .railway/variables.ts (produção declara STUDIO_CLASSIC_SHELL_ENABLED, staging tem as adições Institutions) e5documentos. Nenhuma implementaçãoLG07 faltante foi inventada. Não integrar main automaticamente; registrar P1-01 reconciliar registros e revalidar SHAs antes da nova implantação. Artefatosatualizacao-main.md/comparacao-main.json ligados ao leitor, matriz e relatório. Planomainoriginal intocado. Fontepreçostambémintocada. Tiposb5CI46308440807 success nos4grupos, repetindo aprovação14pacotes após expectativaSQL. Sem novas mudanças de aplicações.


## Achados finais012/013 e novo CI necessário

CI4cec46310549900 terminoufailure:12jobsparalelos e serviços/Studio passaram; scanner público5stimeoutimpediuSQL/tipos/deploy seguintes.013herdado: projectExamples privado indevidamentewalkado; fixsóvocabulario-crianca.test.ts preserva70manifestos/timeout/regex/copy. Raiz executou5/0/242839,1.92s total/156ms caso. Logsbrutos D:/sistema-zero-review-fase1-20261129-evidencias/vocabulario-013/green-root-coordenado.log.

012real: InstitutionsautodeployativonãoaguardavaCI(611publicou20:14antesAuth/Gateway). CLIwhoamirefrescoucredencialOAuthlocal; inspeçãoGraphQLoficialconfirmoutoggletrue. UMA mutação serviceInstanceAutoDeployUpdate(scopefixadostagingInstitutions,enabled:false) retornoufalse;leituraposteriorfalse; nãodisparoudeploynemprodução. Sourceagoraapenasrepo. GuardrailSourceehelperreadonlyimplementados,73/0focados. GuardaREALconsultou21togglesdetagingtodosfalse. SourceSDK3.11.0literalqualificadaInstitutions; planoREALreadonlyCLI5.62.1Node24 confirmouZEROalterações, árvorecbc97f4e...; nãoapply. Primeirocomando localfalhouporqueNode execFile nãoresolvewrapperPowerShell; corrigidoPATHsóprocessoparaCLIexe nativa, semmudançanohelperCI.

Código de012/013commitadoLOCALMENTEe885feac405ef5600c56b67f8fd9799e4d60ae90, AINDASEMpushno momentodesta nota. Docsatualizam13issuesresolved e delta21tarefas. Próximo:gerar/verificaradendofocado, commitarfontesdocumentaisporcaminho, publicarA+Bnumúnicopushstagingapósconferirorigin; acompanharNOVArodadaCIcompleta. Não executarP1 nemprodução; nãocancelarCIativo. Atualizar .tmp/ci-continuacao.json/scriptfecharQAparanovoSHA/run(scriptsantigosligados4cecrecusamfailurecorretamente). Banco próprio parado; originaÍndice/HEADpreservados. Fiscalstagingtambémfoiconsultado:online semavisos; nãoinventarblockercertificadocom basedocantiga.


## Fechamento da fixture e retorno SQL antecipado

CI63e46316735622 passou12jobsparalelos, cursoQA corrigido, Fiscal/Payments/Messaging/MembersDB ePensaAPI; falhou1/49Institutions porfixturedeadlinePGnow micros>corteJSms. Reproduzidocontrolado+500us:2/ack0semRPC(exclusãocorreta). Fixsótest:isolation.test.tsclockcompartilhadoDeadlineSQL,provaexcluifuturo/incluiinstanteexato eUMAretomada ackmesmafonteversão. Root arquivo49/0/454,14.67s; log D:/.../review001-clock-full49.log. Sem14ºachadoprodutivo; código semmudança. Workflowfamilias-escolas-sql.yml antecipaSQL6jobs isoladoscopiandocontratoscanônicos(semdeploy/semcancelar/semreduzirCI). CanonicalMembers temoptinslegadosnãohabilitados9arquivos/8vars;Hubseedforaescopo—nãoalegarcoberturaextra. NovoSHA/runprecisamseratualizadosno .tmp/ci-continuacao.json e scriptfechar-qa-final.py. Usuáriaperguntoustatus2x: explicadaANÁLISEconcluída13bugs/levantamento21tarefaspronto; faltaVALIDAÇÃOglobaldas correções,nãoiniciamosP1. Nãoabriroutrasfrentesdeproduto. Publicarfixeauxjuntosumaúnicaevento de pushapósfocados, semalterarproduçãoouworkspaceoriginal.
