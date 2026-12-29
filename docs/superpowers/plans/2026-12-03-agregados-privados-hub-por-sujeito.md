# Agregados privados Hub por sujeito — Implementation Plan

> **For agentic workers:** execução inline nesta frente, por unidades e checkpoints coordenados com Root. Sem delegação adicional, stage, commit, push, migração, ambiente ou deploy.

**Goal:** substituir relatórios privados por UUID por consultas de sujeito explícito, com autoridade atual do operador/responsável e bindings históricos, preservando adulto e criança de UUID igual.

**Architecture:** contrato privado compartilhado discrimina inspeção administrativa e acompanhamento parental. Members resolve a autorização inicial no servidor e conserva sua janela; Hub revalida as fontes atuais, correlaciona o mesmo alvo/versão e lê em UOW readonly RR. A origem histórica A é obtida da fonte factual, nunca do autorizador B ou do pagador C. As projeções públicas não contêm provas/SID.

**Tech Stack:** TypeScript, Zod4, Elysia, Drizzle/PostgreSQL, Bun, Next/React nos consumidores existentes.

**Spec:** `docs/implantacao/fase-1/corte-escritores-remocao.md`; `docs/familias-e-escolas/proposta-tecnica/02-identidade-acessos.md` e `05-integracao-operacao.md`; `2026-12-02-diretorio-parental-canonico.md`; `2026-12-02-historico-administrativo-por-sujeito.md`; desenho aprovado por Root em 03/12.

## Restrições globais

- Sem DDL: Members222/223 pertencem à outra frente. Hub0031/0032 permanecem intactas.
- Root possui cinco escritores publicação/reservas, R2, purga/retention, outbox moderação e ReportService. Não editar essas regiões. Composição compartilhada somente por região anunciada.
- `scope` não é licença. Leitura do responsável exige `read_progress` atual, sem Study inventado. Histórico administrativo mantém `TEAM_ADMIN_ROLES`; uso de ferramentas tem finalidade própria `team_tool_usage`, com `TEAM_ROLES` atuais, limitada a contagens/metadados. Não usar sessão do aprendiz para inspecionar outro sujeito.
- Janelas derivadas no servidor, limitadas ao início original e aos recibos Auth; recaptura nunca renova. Relógio regressivo ou deadline vencido fecha a operação. SQL/RPC usam orçamento restante.
- Nenhuma classificação por UUID, audiência atual, papel atual do autor, creatorAccountId financeiro ou vínculo de compra. Bindings geral/0031 e bindings nativos Members são autoridade histórica dos fatos.
- Conteúdo institucional não é agregado ao espaço SZ por inferência. Sem autoridade institucional atual F2, omitir a fronteira institucional explicitamente.
- Ausência comprovada permite zero; legado ambíguo exige estado pendente, fonte indisponível não vira zero. Falha de uma seção externa não autoriza ler outra criança.
- Os endpoints agregados privados antigos não ficam como fallback produtivo. Endpoint público singular `/showcase-by-author`, play-check e publicação ficam fora desta unidade.
- Job semanal não possui propósito durável atual de guarda/destinatário. Retirar chamada crua e representar jogos indisponíveis; **não declarar job aceito/concluído**. Root assume o gate comercial de entrega durável posteriormente.

## Unidade1 — contrato privado e autoridade de relatório Hub

**Create:** `core/src/hub-subject-report/index.ts`, teste correspondente e export de subpath; `hub/src/domain/ports/subject-report-repository.port.ts`; `hub/src/application/reports/subject-report.service.ts`; gateway privado de autoridade parental; `hub/src/interfaces/http/routes/subject-report.routes.ts`.

**Interfaces:** request estrito com `operationId`, discriminante `purpose: admin_inspection | team_tool_usage | guardian_read_progress`, ator original e sujeito explícito. Janela original é capturada por Members autorizado, não preenchida pela query/browser. Admin/equipe transportam ator regular próprio verificado e a autoridade original; `team_tool_usage` só admite atividade, nunca títulos/jogos. Parental transporta ator parental e a decisão read_progress original. Hub exige as mesmas coordenadas/versão, consulta Auth atual e lifecycle factual do alvo e estreita o prazo original. Response estrita ecoa operação/purpose/subject, entrega dados, estado de classificação e `checkedAt/validUntil` privados. Não devolver frame/SID para UI.

- [ ] Escrever testes de contrato e HTTP: UUID adulto/perfil igual não colapsa; body extra/bare authorIds/versão divergente são recusados; alvo extra na resposta é corrupção; caller não pode renovar budget; redirect307 não envia token/SID ao segundo host.
- [ ] Reutilizar a fonte atual Hub publicada para operador administrativo; parental usa o produtor existente guardian-authorization read_progress, sem producer Auth novo.
- [ ] Conservar latch/checkpoint original e comparar a decisão parental/lifecycle ao escopo inicial; 404/403 factual é diferente de503 fonte corrompida/indisponível.

## Unidade2 — leitura Hub qualificada e retirada do agregado cru

**Modify:** `hub/src/infrastructure/persistence/drizzle/general-subject-activity.reader.ts`, `interfaces/http/routes/internal.routes.ts`, DTOs e regiões bareaggregate do port/repo apenas para retirar acesso produtivo.
**Create:** `hub/src/infrastructure/persistence/drizzle/subject-report.reader.ts`; testes SQL próprios, sem migration.

**Interfaces:** `activity(authority, subjects)` usa `readGeneralActivityForSubjects` com TX/budget/assertCurrent. `showcase(authority, subject, {from,to,after,limit})` devolve posts visíveis ligados ao mesmo sujeito e fronteira SZ, com cursor estável (createdAt,id), lookahead e legacyState. Binding geral e0031 divergentes recusam leitura.

- [ ] RED SQL: adultoA/perfilP=A e origemA removida/autorizadorB; post antigo sem binding não é adotado; instituição não entra em agregado SZ; post oculto não conta; paginação igual-timestamp sem repetir/perder item.
- [ ] UOW readonly RR, timeout original antes de cada query, verificação final dentro/depois da TX, sanitização de erros sem SQL/corpo.
- [ ] Jogos retornam título/playId/createdAt, nunca origem A/B/C ou frame. Ausência de licença atual de criação não apaga histórico autorizado.
- [ ] Retirar handlers produtivos `/activity-by-authors` e `/showcase-by-authors` e métodos bare consumidos por Members; negativo de contrato antigo comprova inexistência de fallback. Preservar singular público e cinco writers Root.

## Unidade3 — consumidor administrativo coeso por sujeito

**Create:** Members `domain/ports/admin-subject-tool-usage-reader.port.ts`, `infrastructure/persistence/drizzle/admin-subject-tool-usage.reader.ts`, gateway `hub-subject-report-http.gateway.ts`.
**Modify:** `application/tool-usage/get-member-tool-usage.service.ts`, port Hub/gateway antigos (só métodos privados agregados), rota Admin usage, DTOs e região de composição. Admin `lib/{tool-usage,member-tool-usage-bff}.ts`, BFF `api/members/[userId]/tool-usage/route.ts`, server/members função usage e região usage da ficha.

**Interfaces:** operação recebe `AdminLearningInspectionRequest` explícito por sujeito; reusa captura OwnRegular+target lifecycle existente. Leitor local recebe o frame canônico e usa bindings nativos de Pensa/criações/lessonSubjects; não usa `Set([accountId,...profileIds])`. Resultado é indexado por namespace+ID, com pendência onde fatos V1 não puderem ser atribuídos. Respostas tardias de outro sujeito não entram no painel.

- [ ] Coordenar nomes do novo reader e exports com identidade antes de edição; não alterar graph/facade/migrations deles.
- [ ] RED SQL: adulto/perfil mesmo UUID, criança deA removido vista por admin atual; legado não classificado não vira contador zero; binding divergente recusa; prazo vence sob lock. Reutilizar primitivas de contagem/binding disponíveis em vez de copiar runtime.
- [ ] BFF/UI mantêm seletor de sujeito existente e apresentação dos cartões; autorização vem do servidor, não de escolha da UI. ACK tardio usa chave qualificada e estados indisponível/pendente.
- [x] Teste real Auth+Members+Hub prova B sem compra, A fisicamente removido, acesso parental revogado e staff rebaixado; papel staff não libera certificados/avaliações. Compra de C não é autoridade para ler histórico; esta unidade não cria cobrança nem prova motor financeiro. Testes de doubles são apenas protocolo.

## Unidade4 — consumidor parental nativo e job legado

**Modify:** `application/guardians/get-guardian-dashboard.service.ts` ou serviço parental de jogos próprio, `guardian-progress.routes.ts`, DTO/projeção parental estritos, BFF/cliente de acompanhamento; `application/children-stats/get-children-stats.service.ts` e teste parent-report para remover consumo privado cru.

**Interfaces:** jogos do perfil são consultados após `authorizeGuardianAction(...,read_progress)` no mesmo prazo; a fonte factual do alvo correlaciona identidade durável Members e Hub. Resultado `available | classification_pending | unavailable` separa lista vazia real de pendência/erro.

- [ ] Criar teste parentalB sem compra eA removido, revogação/read_progress expirado, conta pagadora sem guarda, filhoP=A, nenhum Study criado.
- [ ] Exibir jogos no caminho parental nativo; não fazer GetChildrenStats executar como creator histórico.
- [ ] Remover consumo agregado cru de GetChildrenStats, inclusive no job. Teste do job exige games indisponível e ausência de RPC por bareIDs. Preservar demais gates existentes sem alegar que envio semanal foi qualificado.
- [ ] Registrar gate de propósito durável de entrega/guarda/destinatário do job para Root, sem implementação nova Auth ou SID fictício.

## Verificação e handoff

- [ ] Testes Core/HTTP/BFF/UI focais em processos individuais; sem build/typecheck/global/browser pesado.
- [ ] SQL somente após liberação da frente222/223 e janela Root, em bancoGUID disposable; guardar RED/GREEN e teardown.
- [ ] Probe real Auth+Members+Hub com fontes reais publicadas; seed financeiro histórico declarado não significa pagamento criado.
- [ ] Biome apenas arquivos próprios; compartilhados por região e revisão Root. Não publicar arquivos inteiros com WIP de outra frente.
- [ ] Manifesto final enumera endpoint→autoridade→leitor→consumidor, quais métodos bare foram retirados e o gate comercial do job que permanece aberto.

## Checkpoint entregue para revisão

- Implementação das quatro unidades presente no checkout, sem nova DDL. Regiões de composição integram o conjunto; nenhuma ativação/deploy executada por esta frente.
- SQL Hub fresco: 6 casos/15 asserts. SQL Members fresco: 6/15, incluindo revisão histórica real e expiração sob bloqueio SQL. Probe Auth/Members/Hub reais: 1/18. Casos/metadados sintéticos não são evidência de publicação/R2 em produção.
- Overview acompanha namespace+ID, mostra seis cartões históricos sem exigir compra C/B e não troca o nome do adulto pelo da criança de UUID igual. Teste de página real cobre ACK tardio e B sem compra. Nota de uso não concede editor ou licença.
- Jogos parentais nativos têm paginação e estados distintos. UI testa revogação limpando páginas e ACK tardio após troca de perfil. WeekCard e e-mail legados explicitam jogos indisponíveis, sem declarar zero/sem novidades por falha.
- Origem parental `legacy_private` qualificada com a ponte OwnParent já existente no Auth, sem vínculo falso ou nova política. Probe Auth/Members/Hub real2/26 verde (`.tmp/p102-hub-subject-report-legacy-private-real.log`) preserva B/A removido e acrescenta privado V1: OwnParent lê jogo, estranho e creator removido recebem404. A inspeção retirou a hipótese anterior de lacuna de produtor. Não foi consultada coorte operacional; sua cardinalidade real permanece desconhecida.
- Gate aberto: job semanal ainda depende de propósito durável de destinatário/guarda a cargo de Root. A remoção do RPC cru não conclui esse job.
- Gate aberto: Pensa/U3 e fontes canônicas de criações ainda preparadas não viram histórico atribuído por existência. Pendência é exibida quando há fatos sem qualificação.
- Manifesto e evidências: `.tmp/p102-hub-subject-report-manifest.md`. Revisão/integração por Root e aceite da fase permanecem separados deste checkpoint.
