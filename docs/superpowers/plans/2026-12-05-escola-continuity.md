# Continuidade da Escola — Implementation Plan

> **Diretriz mais recente de Helena (05/12):** encerrar apenas o lote técnico em andamento,
> documentar a passagem, integrar o lote validado na staging **local** e parar. A execução
> integral de S01/S02/S03 passa para outra frente. Sem push da staging ou deploy.
> Estado atual e ponto de retomada: [passagem de trabalho](../../plans/2026-12-05-escola-continuity-handoff.md).

> Execução nesta sessão com a skill executing-plans, em lotes verificáveis; não delegar nem
> interromper para nova aprovação do desenho já aprovado pela direção.

**Goal:** fechar os limites de herança de assinatura, aprendizagem sem conta e mural contido.
**Architecture:** custódia no Auth, fontes/alocações no Members, autoridade escolar atual no
Institutions e conteúdo/aprovação no Hub; o perfil é estável entre escola e família.
**Tech Stack:** Bun 1.3.11, TypeScript, Elysia, Drizzle/Postgres, Next.js/member-shell; GitHub CI.
**Spec:** `docs/plans/2026-12-05-escola-continuity-design.md`.

## Restrições globais

Atualização da direção: finalizar as pendências e integrar tudo na staging local. Esta sessão
assume os ajustes necessários dos gravadores por perfil para o percurso escolar, sem aguardar
outra frente, preservando a implementação existente. Ainda sem autorização de produção.
Base local atualizada com A2/A3 (`4cb4ba97b`), incorporada na candidata sem conflitos.

- Sem produção, cobranças, mensagens ou leitura de dados de clientes.
- Preservar worktrees e lotes locais não aceitos. Candidata remota de teste não concede aceite.
- Tudo que for teste, build, Postgres, geração pesada ou navegador roda no GitHub.
- Reutilizar as portas existentes e a borda única, com concessões do perfil e autoridade atual.
- Não retirar recusa de segurança antes de existir o produtor e a prova correspondente.
- Migrations somente pelos geradores oficiais, com ordem e compatibilidade conferidas.

## Lote S01 — vaga por perfil e transição comercial

Arquivos a inspecionar/alterar: Auth `schema.ts`, `school-access.repository.ts`,
`learner-storage.repository.ts`, produtores de origem comercial e admissão; Core contratos de
identidade/aprendizagem; Members `access-rights`, `CheckAccessService`,
`LearnerLegacyRecordedAccessService`, leitores das ferramentas e acesso em lote; Família
gestão de vagas existente. Não tocar na A2 da Escola.

- [x] Localizar o limite, seus produtores e os consumidores V1+sombra.
- [x] Isolar a implementação da frente Escola em andamento.
- [x] Fixar a proveniência persistida do modelo comercial e a projeção atual pelo Auth.
- [x] Escrever e executar no GitHub a regressão: resgatar perfil com plano cheio não concede o
  master da conta; licença da escola continua somente nos recursos/contextos concedidos.
- [ ] Integrar a mesma política nos leitores de curso, ferramenta, mural e capacidades; preservar
  avulsos e fontes históricas sem assumir que legado foi migrado.
- [x] Completar escolha de vaga para perfil já existente, usando reserva/autoridade nativas;
  conferir corrida pela última vaga e repetição do mesmo pedido.
- [ ] Qualificar SQL/HTTP reais, tipos, regressões e registrar o SHA antes de integrar o lote.

Casos mínimos no teste de regressão:

```ts
// Fonte familiar de capacidade 1: A está alocado; B veio da escola e foi assumido.
expect(await access(B, { kind: 'free_tool', tool: 'studio' })).toEqual('denied')
expect(await access(A, { kind: 'free_tool', tool: 'studio' })).toEqual('allowed')
// Encerrar a escola não revoga uma fonte familiar independente nem apaga trabalho.
```

## Lote S02 — fatos e trabalhos do aluno no tablet

Detalhamento da expansão: `docs/plans/2026-12-05-escola-storage-expansion.md`.

Arquivos: Core `learning-identity`; Auth produtor da sessão escolar; Members
`school-student.service.ts`, `school-student-lessons.repository.ts`, contratos/gravadores
canônicos de aprendizagem, criações e migrações; Gateway política escolar e rotas; member-shell
e Kids player escolar.

- [ ] Contrato discriminado de identidade e proveniência institucional sem conta fictícia.
- [ ] Gerar expansão dos fatos, preservando chaves por sujeito e exigência de conta no adulto.

Expansão em execução: os fatos nativos passam a aceitar a ausência real da conta criadora,
com vínculo institucional ancorado no registro canônico. O vínculo da aula inclui o tipo do
sujeito na chave, e leitura/escrita/comparações de SQL distinguem NULL de conta concreta.
Opiniões e Minha lista mantêm origem, com FK institucional condicional; não classificar legado
por GET nem reescrever origem quando a família assume. Artefato gerado e nova prova SQL pendentes.
- [ ] Reutilizar tentativas/partes/rascunhos/entregas e critérios reais no contexto escolar.
- [ ] Ligar os consumidores/BFF e manter isolamento por sessão, perfil, escola e revisão.
- [ ] Provar criar → salvar → reabrir → responder → concluir → assumir → continuar no MESMO id.
- [ ] Provar revogação, troca de aluno no tablet, repetição e regressões de família/adulto.

## Lote S03 — mural escolar e aprovação por revisão

Arquivos: Core contrato privado de autoridade; Auth sessão escolar/equipe; Institutions fonte
atual de matrícula/turma/função; Hub `access-resolution.service.ts`, `institution-wall.service.ts`,
publicação, leitura/anexos e esquema de revisão/aprovação; Gateway e BFFs correspondentes.

- [ ] Implementar fonte privada atual com lease curto e recusa em indisponibilidade.
- [ ] Usar a mesma autoridade nas leituras e escritas, respeitando segmento/alcance docente.
- [ ] Submeter versão do jogo para aprovação; conferir revisão/hash na decisão e na publicação.
- [ ] Nova versão não herda aprovação; remoção de vínculo vale também em links/anexos.
- [ ] Provar HTTP/SQL com escolas A/B, professor removido, revisão concorrente e fontes fora.

## Entrega do lote técnico encerrado (escopo da passagem em 05/12)

- [x] Atualizar README, guias dos pacotes e relatório de QA por lote, sem declarar só o esqueleto
  como funcionalidade pronta.
- [x] Rever composição atual com outras frentes, integrar somente o lote técnico qualificado.
- [x] Registrar CI, SQL, navegador, migrations e diferença entre código integrado e deploy observado.

## Evidências e pendências da candidata (05/12/2026)

- Base isolada: `391dce6e0`; worktree Escola A2 preservada. Nada integrado ou implantado ainda.
- `bef53229f`: [rodada 47509354216](https://github.com/informach/sistema-zero/actions/runs/47509354216),
  verde nos sete pacotes de tipos e no navegador. 62 testes verdes: Core 3; Members 7+4+2+4;
  BFF 12; SQL Members 6; SQL/HTTP Auth 24. Uma testemunha separada executa o caso antes da
  correção e exige sua falha. Os frames dos testes Members são sintéticos e identificados;
  o teste de resgate Auth usa produtor, banco e HTTP reais.
- Navegador remoto: 390, 768 e 1280 px, sem extravasamento; atribuir, repetir resposta perdida,
  cancelar/confirmar liberação e indisponibilidade. Transporte controlado, sem alegar aceite de
  cliente real. Captura de 390 px inspecionada visualmente.
- `fd056a2bf`: revalidação positiva do curso no efeito do baú, com teste SQL acrescentado;
  aguarda rodada própria. Não altera critérios de conclusão nem dá XP no tablet escolar.
- UI e BFF de vagas completos na candidata, com comprovante e autoria persistidos na mesma
  transação; sem nova tabela de capacidade, cobrança, exclusão do perfil ou roubo de vaga.
- Ainda NÃO encerrar S01: completar integração do acesso positivo com o Hub (não trocar sua
  recusa por herança da conta), validar consumidores antigos/avulsos e qualificar a composição.
- S02/S03 continuam pendentes. O bloqueio do tablet e do mural permanece enquanto não existir
  fluxo completo qualificado. O serviço de criações canônicas preparado na base não é prova de
  que seus escritores já estejam ligados à aplicação.
- Antes da integração remota: resolver a divergência de migrations da base Escola com o
  staging remoto (ambas possuem uma 0254 diferente); não renomear SQL/journal publicado nem
  enviar a staging local inteira. Consolidar pelo gerador oficial e provar expansão/upgrade.
- `266da2040`: [rodada 47511082722](https://github.com/informach/sistema-zero/actions/runs/47511082722)
  inteiramente verde, incluindo consumidores legados, sete pacotes de tipos, navegador e seis
  suítes SQL adicionais. A suíte de armazenamento executou 295 testes. Auth atestou a sessão
  real do crachá e preservou a origem institucional após o resgate; os testes do consumidor
  Members usam transporte controlado e verificam correlação e prazo sem renovar a autoridade.
- Expansão S02 em andamento: `0263_school_profile_provenance` gerada oficialmente no
  [runner 47511598377](https://github.com/informach/sistema-zero/actions/runs/47511598377), base
  `68d641fa6`. SQL limitado ao registro canônico, journal anterior intacto e snapshot ligado à
  0262; sem DML ou transformação de donos. Copiada literalmente para `c43059bab` após revisão.
  O teste SQL da origem passou na rodada 47511900879, incluindo upgrade com criador legado,
  identidade institucional repetível e recusa de origem incompleta/divergente. A rodada completa
  ainda deve ser conferida após o ajuste de tipagem do leitor de conversa da equipe.
- A expansão não abre conversas ou editores escolares. Leitores que ainda exigem conta
  recusam a origem nova com indisponibilidade explícita, sem substituir conta. Esse limite
  temporário deve sair no corte completo dos consumidores S02, antes da abertura do player.
- `eaa3991e6`: [rodada 47512347880](https://github.com/informach/sistema-zero/actions/runs/47512347880)
  totalmente verde após a conferência histórica do armazenamento. A expansão `06d6b5bb4`
  passou nas suítes SQL (incluindo a nova identidade), navegador e contratos; tipos sinalizaram
  consumidores ainda ligados a conta obrigatória. Não é candidata de integração enquanto esses
  consumidores, o percurso escolar completo e a continuidade do resgate não forem qualificados.
- S02: identidade escolar nominal ligada ao contexto canônico sem VerifiedActor parental
  fictício; produtores familiares em adaptação para preservar a mesma proveniência no resgate.
  Expansão de gerações/intents em duas fases; ver o detalhamento. Ainda sem abertura do player.
- `83fcffa5f`: [rodada 47516210740](https://github.com/informach/sistema-zero/actions/runs/47516210740)
  verde nos contratos, navegador, regressões legadas e nas sete suítes SQL. A expansão oficial
  0264/0265 aplicou em banco descartável; os cinco testes da origem passaram, incluindo escrita
  institucional sem conta, FK efetiva com NULL e geração mantida. Tipos ainda pendentes nos
  consumidores da origem ampliada. Artefato corrigido da 0265: runner 47516003096, por CLI oficial;
  journal completo até 0264 e cadeia de snapshots conferidos antes da cópia literal.
- Staging remoto consultado novamente: `e41845948`; seus avanços estão preservados. Ainda é
  necessário consolidar a divergência de migrations da base Escola antes da integração.
- `89f072027`: rodada 47517222519 verde nas dez suítes SQL, contratos, navegador e regressões
  legadas. Tipos de Core e consumidores ainda exigem ajustes; não é aceite de integração.
- S01/Hub: projeção positiva por id real do espaço e por ação, sem transformar uma concessão em
  master da conta. O guard de publicação dos Criadores deixou de consultar a conta diretamente.
  Acrescentadas provas de chave de comunidade repetida, leitura sem publicação e transferência
  da vaga em PostgreSQL real. Aguardam qualificação da próxima rodada.
- S02: o gravador canônico preparado ainda exige a promoção global da fonte de criações e não
  está ligado ao runtime. Essa dependência foi explicitada à direção para alinhar a frente
  responsável; não alterar controles globais nem declarar a aula escolar completa por causa
  das provas isoladas de armazenamento. S03 permanece contido.
- `05b4bdcb6`: rodada 47518859791 com contratos (incluindo Hub), navegador, regressões legadas
  e as 11 suítes PostgreSQL verdes. A prova nova de transferência de vaga e espaço real passou.
  Core, API Gateway e Família passaram em tipos; os demais consumidores ainda precisam dos
  ajustes da identidade institucional e não estão liberados para integração.
- `6c23fc662`: rodada 47519634759 concluída. Contratos, navegador, regressões legadas e todas
  as 11 suítes SQL verdes, incluindo a 0266 e o novo ciclo de manutenção institucional.
  Tipos: Core, API Gateway e Família verdes; Auth, Members, Hub e member-shell vermelhos.
  A origem e os arquivos novos estão qualificados isoladamente, mas ainda faltam consumidores
  de fatos de aula, Jornada, galeria, conversas e publicação que aceitem a ausência real de
  conta criadora. Não usar casts, conta do responsável ou ids fictícios para fechar esses erros.
- Coordenação resolvida pela direção: esta sessão conclui os gravadores necessários e a
  integração local, preservando A2/A3. Não há mais espera por outra frente para esse corte.
  S02 e S03 exigem percurso completo; escritores preparados continuam insuficientes para aceite.
- `92b09b2e4`: enviada a prova adicional de finanças V1/Pensa/coorte e corrigida a tipagem da
  fila de objetos do Estúdio para usar a entrada real do adaptador, sem forçar origem escolar
  para a forma legada. Rodada 47520199174 em andamento no momento deste registro.
  Próxima ação após alinhar a frente: escolher e executar o corte único dos gravadores, concluir
  os consumidores pendentes e então qualificar S02/S03 completos. A candidata não foi integrada
  à staging local/remota nem implantada; nenhum dado de cliente foi alterado.

## Retomada e evidência após a ordem de integração local

- A staging local está limpa em `4cb4ba97b`, com A2/A3. Foi incorporada na candidata por
  `07007b3a5`; não houve sobrescrita ou envio dessa staging ao remoto.
- `e9551765a`: a [rodada 47531359069](https://github.com/informach/sistema-zero/actions/runs/47531359069)
  passou nas **12 suítes PostgreSQL**, nos contratos, regressões legadas e no navegador de vagas.
  Inclui a admissão escolar real no banco: geração imutável, cinco recibos de domínio e Jornada
  sem conta criadora, idempotente. O transporte Auth e a vaga nessa prova são fixtures declaradas;
  não é aceite HTTP/browser do percurso completo. A rodada falhou em tipos de consumidores;
  portanto não é candidata liberada para merge.
- `0267`/`0268`: expansão oficial dos fatos de aula e das conquistas; original institucional
  conserva matrícula e nascimento. Adulto continua exigindo conta. O binding da aula distingue
  tipos; outra classificação do mesmo UUID não significa uma aula vazia. Duas identidades
  coexistem somente com seus bindings explícitos.
- `0269` e `0270`: geradas oficialmente no GitHub e copiadas literalmente, primeiro a nova chave
  dos recibos e depois a nulabilidade. Avatar/quarto preservam origem; atualização da casa não
  reescreve a conta histórica. O teste de origem e a prova de admissão passaram em banco real.
- Nova expansão de certificados, conversas e tentativas da família foi gerada em 47531965858,
  base `3c8425ccd`; aguardam revisão/cópia e qualificação dos consumidores. Nenhum certificado
  de cliente ou dado de ambiente foi alterado.
- Lacuna confirmada no caminho do tablet: o BFF ainda recusa `kids.kind=school`, não há a
  superfície escolar do aluno no Kids e o Gateway só abre as três rotas E6 anteriores. Concluir
  sessão/entrada, composição, BFF e player compartilhado, sem fingir que basta retirar o aviso.
- Próximos cortes obrigatórios: finalizar leitores/gravações da origem nula e admissão após o
  resgate; ligar os arquivos canônicos a cada efeito com fonte única e barrar o escritor V1
  para o perfil institucional; percurso JS/Python e tablet; fonte atual do mural e aprovação
  por revisão, incluindo filtros de turma em todas as leituras e arquivos.
- A candidata continua isolada e sem implantação. Integração local somente após tipos, SQL,
  contratos e percursos reais correspondentes. Processos pesados seguem exclusivamente no GitHub.


## Andamento após preservação da A4 (05/12)

- Integração permanece **pendente**. A staging local avançou para `5700a4a6f7` (A4 da professora);
  esse avanço foi preservado na candidata por `62dda75603`, sem conflitos. A branch `staging`
  não recebeu a candidata, não foi enviada e nenhum ambiente foi implantado.
- `c00de8b972`: a rodada [47535576052](https://github.com/informach/sistema-zero/actions/runs/47535576052)
  passou nos contratos, regressões legadas, navegador, suítes Members/PostgreSQL, nas duas suítes
  Hub/PostgreSQL e na regressão Institutions (incluindo RLS real). Os tipos ainda reprovaram
  consumidores/fixtures da publicação; é evidência da base, não aceite da candidata posterior.
- `0271` foi copiada literalmente e qualificada; não continua aguardando geração. `0272`
  (recibos da moderação) veio do gerador oficial 47535576034, base `c00de8b972`. `0273`
  (recibo durável do marco de publicação) veio de 47536455070, base `b3ddbd6468`.
- Hub `0033` veio do gerador 47534937213, base `d665a5eede`; `0034` veio de 47536455124,
  base `b3ddbd6468`. Todas foram revistas, com base, prefixo do journal, relógio e cadeia
  dos snapshots conferidos, e copiadas byte a byte. Nenhum SQL/snapshot/journal foi editado.
- A origem institucional passa a constar dos bindings e de autoria/reação/leitura/moderação do
  Hub. A correlação exige nascimento e matrícula/escola de origem; NULL igual não basta.
  A prova SQL da origem após o resgate passou em `c00de8b972`. Isto não abre o mural escolar.
- O marco `course_showcased` está sendo ligado ao fato durável emitido pelo Hub na mesma TX da
  publicação. A entrega nova carrega origem/geração/hash, confere lifecycle atual no Auth e
  usa recibo e premiação na mesma TX Members. A notificação não fabrica Study nem conta. As
  provas de replay, conflito e rollback estão no GitHub; aguardam a rodada com 0273/0034.
- Acesso aos arquivos escolares em preparação: ator específico do crachá e fonte Auth nominal,
  sem ampliar o ator de conta geral. Toda operação escolar exige a aula real, a vaga e o gate
  de seção atuais, inclusive leitura do arquivo. O escritor canônico ainda precisa ser ligado ao
  BFF e ao cliente; esta preparação NÃO encerra S02.
- Restantes obrigatórios: cerca física contra o escritor V1 para perfil institucional; byte proof,
  assinatura e transporte dos arquivos; sessão/entrada escolar e player JS/Python completos;
  admissão familiar que conserva a origem e os mesmos trabalhos; fonte atual de turma/equipe e
  aprovação por revisão do mural; prova real dos caminhos e regressões antes do merge local.
- Processos pesados continuam exclusivamente nos workflows GitHub. Nesta máquina: leitura,
  edição, Git e formatação estática restrita. Sem banco, testes, build ou renderização locais.


## Encerramento do lote e passagem (05/12)

A direção substituiu a instrução de prosseguir até fechar todos os três limites pela de encerrar
este lote, documentar e integrar na staging local. Não abrir novas frentes após o fechamento.
A referência atual é [2026-12-05-escola-continuity-handoff.md](../../plans/2026-12-05-escola-continuity-handoff.md).

O lote inclui origem institucional, expansão do armazenamento, fatos duráveis de publicação,
cerca física dos seis gravadores V1 e fronteiras/projeção nativas da aula. `0274` e o scaffold
custom `0275` vieram do gerador oficial 47538007035, base `1694b3d0c1`; apenas o SQL custom de
0275 foi preenchido, mantendo journal/snapshots oficiais intactos. As provas novas cobrem
concorrência em snapshot antigo, namespace adulto, impossibilidade de remover o marcador,
publicação/replay/rollback, projeção escolar SQL e revogação da vaga.

O fluxo E6 atualmente exposto foi preservado: a admissão e os arquivos novos ainda não possuem
BFF/player completos. As novas rotas experimentais que substituíam o E6 foram retiradas do lote.
O dispatcher nativo está composto, mas a borda mantém os caminhos escolares novos fechados.
Isso não conclui S02 nem abre o mural do S03. S01 ainda exige conferir todos os consumidores.
A passagem registra esses limites e a sequência da próxima frente sem nova decisão de produto.

Resultado final do CI e SHA do merge: ver seção de fechamento da passagem, atualizada após aceite.


### Fechamento local confirmado

- Código `da635fcd7d` aprovado em **31/31** jobs da rodada
  [47540763550](https://github.com/informach/sistema-zero/actions/runs/47540763550).
- Candidata local `23a6dc09bc`: evidência/documentação e nove reparos de comentários após o
  código testado; nenhuma linha executável diferente. Artefatos oficiais de schema reconferidos.
- Merge na staging **local**: `ea81b0d0ae`, sem conflitos, preservando a base/A4 `5700a4a6f7`.
  Árvore idêntica à candidata. A documentação de encerramento foi registrada depois desse merge.
- Nenhum push da staging, deploy, migration de ambiente ou alteração de dados de clientes.
- Trabalho encerrado por solicitação de Helena. S01/S02/S03 conservam as pendências discriminadas
  na passagem; não retirar as contenções nem anunciar tablet/mural como concluídos.
