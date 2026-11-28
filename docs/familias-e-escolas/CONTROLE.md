# Famílias e Escolas: controle

> Atualize este arquivo a cada tarefa concluída, e não só no fim do lote. Ele vai no mesmo commit do código.
> Detalhe de cada lote (arquivos, peças a reaproveitar, cuidados): [PLANO.md](PLANO.md), seção 6.

## Como retomar

- **Lote atual:** 3, sequência sem perda, conversas e aviso.
- **Situação:** a fazer. Lotes 0, 1 e 2 no ar na staging (`de893bf4a`, `2e04fa2bb` e `4a36ab61d`); o CI que cobre os três ainda não tinha terminado em 28/11/2026, conferir.
- **Próximo passo exato:** conferir o CI (`gh run list --branch staging`) e começar o Lote 3 pela seção dele em `PLANO.md` e pelas decisões do Lote 3 registradas abaixo.
- **Trabalho sem commit:** nenhum desta frente.
- **Última atualização:** 28/11/2026.

## Legenda

`a fazer` · `em andamento` · `revisado` (testes, Biome e code-review feitos) · `commit` · `push` · `CI verde`

## Quadro dos lotes

| Lote | Nome | Estado | Commit | CI | Ressalvas |
|---|---|---|---|---|---|
| 0 | Preparação e registro | push | `de893bf4a` | acompanhar | Só documentos; o push levou junto 18 commits de outras sessões (docs da LG05 e `palco-gravacao`, testes do pacote verdes). |
| 1 | Papéis em um lugar só | push | `2e04fa2bb` | | Typecheck de core, auth e api-gateway fica com o CI. Cerca de 90 arquivos ainda têm cópia da lista e migram quando o pacote for mexido. |
| 2 | Chaves dos pais e interruptor da IA | push | `4a36ab61d` | | Typecheck de core, members, api-gateway, member-shell e community-kids fica com o CI. |
| 3 | Sequência sem perda, conversas e aviso | a fazer | | | |
| 4 | Tempo de uso com limite (B12) | a fazer | | | |
| 5 | Habilidades no manifesto | a fazer | | | |
| 6 | Soma e habilidades da semana (B5, B6) | a fazer | | | |
| 7 | Moderação com retorno e recurso | a fazer | | | |
| 8 | Promessa nova nas páginas | a fazer | | | |
| 9 | Serviço `institutions`, isolamento e bateria | a fazer | | | |
| 10 | Vínculos, claim e cabeçalho | a fazer | | | |
| 11 | Admin, grupo Instituições (A1, A8) | a fazer | | | |
| 12 | Degrau da família e travas | a fazer | | | |
| 13 | Catálogo e compra | a fazer | | | |
| 14 | Página do código e inscrição (B1, B3, B4, E1) | a fazer | | | |
| 15 | Conta e Planos (B8, B9) | a fazer | | | |
| 16 | Cortesia e contagem (E6) | a fazer | | | |
| 17 | Mural da instituição (C4) | a fazer | | | |
| 18 | Conjuntos de aulas e motor de tarefa e plano | a fazer | | | |
| 19 | Área das instituições (D6, E2–E5, B10) | a fazer | | | |
| 20 | Recados da instituição (B11, C6, D5) | a fazer | | | |
| 21 | Computador da instituição e crachá (A4, C1) | a fazer | | | |
| 22 | Curso para educadores e visualizador (D1) | a fazer | | | |
| 23 | Site: clínicas e parceiras | a fazer | | | |
| 24 | Turmas, sala do professor e recados por turma (D2) | a fazer | | | |
| 25 | Tarefas com prazo e resultado (D3, D4, C2, C3, C5) | a fazer | | | |
| 26 | IA por ano escolar e botão do professor (A10) | a fazer | | | |
| 27 | Gestão da escola e Para escolas (A2, A6, B7) | a fazer | | | |
| 28 | Cadastro do aluno (A3, A5, B2) | a fazer | | | |
| 29 | Vagas pagas pela instituição | a fazer | | | |
| 30 | Contrato da grade e cobrança (A7) | a fazer | | | |
| 31 | Relatório da BNCC, nota e programa próprio (A9) | a fazer | | | |
| 32 | Ranking da escola (C7) | a fazer | | | |
| Final | Full review | a fazer | | | |

## Tarefas por lote

Marque `[x]` ao concluir. Toda tarefa de código inclui os testes dela. Todo lote termina com as tarefas de fechamento:

> **Fechamento de cada lote:** testes dos pacotes mexidos, um por vez · `bun run ci` · `code-review` em `high` no diff do lote · correções · telas conferidas no navegador · controle atualizado · commit por caminho · push conferindo o mesmo sha · CI acompanhado.

### Lote 0: preparação e registro
- [x] Especificação copiada para `especificacao/` (53 textos + anexo da BNCC de computação)
- [x] Fonte do Canvas e geradores copiados para `canvas/`, com os caminhos relativos ao repositório
- [x] Geradores conferidos do novo lugar (`texto.mjs` reproduz a especificação igual; `arrumar.mjs` não muda nada)
- [x] `canvas/` fora do Biome (`biome.json`)
- [x] `PLANO.md`, `REGRAS-DE-NEGOCIO.md`, `LEVANTAMENTO-DO-CODIGO.md`, `LEIA-PRIMEIRO.md`, `CONTROLE.md`, `canvas/README.md`
- [x] Memória local aponta para o controle
- [x] `bun run ci` (sem erro)
- [x] Commit (`de893bf4a`) e push

### Lote 1: papéis em um lugar só
- [x] Lista e grupos exportados de `packages/core/src/identity/index.ts` (`USER_ROLES`, `TEAM_ROLES`, `TEAM_ADMIN_ROLES`, `SUPERADMIN_ONLY`, `isUserRole`, `isTeamRole`), com teste
- [x] `packages/core/src/staff/index.ts` passa a importar dali
- [x] `packages/auth/src/domain/user/user.role.ts` reexporta do core; teste de que o enum do banco segue igual à lista
- [x] `gateway.config.ts`, `arquipelago-routes.ts` e `subscription-recovery-routes.ts` usam as constantes (153 trocas)
- [x] Teste da borda: nenhuma lista literal nos arquivos de rotas e todo papel citado existe (`tests/unit/role-lists.test.ts`)
- [x] Prova de que nenhuma rota mudou de regra: as 591 rotas resolvidas (com o Arquipélago) têm os mesmos papéis e situações antes e depois
- [x] Testes: core 3.669, auth 310 (88 de banco pulados), api-gateway 338, sem falha
- [x] `bun run ci` (sem erro)
- [x] `code-review` em `high`: 1 importante (o tipo de retorno do `staffRoles` ficou estreito e quebraria o typecheck do auth; corrigido com `string[]`) e 2 menores (comentário que dizia "lista única" cedo demais; teste ampliado para a pasta inteira e para lista guardada em variável), todos corrigidos e testados de novo
- [x] Commit (`2e04fa2bb`) e push

### Lote 2: chaves dos pais e interruptor da IA
- [x] Contrato `@sistemazero/core/parent-controls` (chaves, padrão, régua do limite, leitura do pedido), com teste
- [x] Tabela `parent_controls` no members (migration `0177` gerada; o `ALTER TYPE` repetido da 0176 foi tirado do SQL; carimbo `when` conferido acima da 0176), com todas as chaves da B12
- [x] Posse do perfil conferida em `kids_journey_earned`; o perfil-padrão das contas antigas (id = conta) também funciona
- [x] Política única `aiChatAllowed`, sem atalho por id; falha de leitura recusa
- [x] Aplicada no consumo (`scope: 'parent'`, sem gastar crédito), na pergunta nova ao Zappy (403), na reserva e no despacho de `studio-ai/usage` (403) e no `canGenerate` do Pensa
- [x] A descrição do jogo no Kids passa pela reserva de `studio-ai/usage` (403, cai no texto escrito pela criança); não precisou de mudança no BFF
- [x] A gamificação Kids traz `parentControls` e não mexe nas conquistas; as portas de IA do BFF (`readKidsCapabilities`, `isStudioZappyAllowed`) e o Estúdio do Kids (`aiChatOff`) conferem a chave: o Zappy e a descrição com ele somem, e o Pensa mostra o recado próprio (`KidsPensaAiOff`), nunca o de posto que falta
- [x] Rotas `GET|PUT /members/parents/children/:profileId/controls` (só a conta; suporte só lê) e as duas na borda (a política Kids já deixava só o responsável)
- [x] BFF `parentChildControls` (posse pela lista da conta e pedido pela régua do core) e a rota fina no Kids
- [x] Aba **Limites** na página do filho com a chave "Deixar <nome> conversar com o Zappy"
- [x] Testes: core 3.674, api-gateway 339, members 2.541, member-shell 2.941, Kids 1.764 (sem falha); SQL da 0177 provado num Postgres descartável (contêiner removido depois)
- [x] Biome sem erro nos arquivos do lote
- [x] `code-review` em `high`: 1 importante (tirar `ai` das capacidades fazia a Jornada pedir de novo um prêmio já ganho; agora as conquistas ficam e as portas conferem a chave) e 3 menores (a descrição com o Zappy continuava no Estúdio; o escopo dos pais virava "acabou por hoje" no BFF; perfil sem registro na Jornada dava 404 com "tente de novo": agora o auth decide a posse e a tela tem recado próprio), todos corrigidos e testados
- [x] Commit e push (`4a36ab61d`, montado sobre a staging remota sem tocar na árvore, porque outra sessão tinha documentos em andamento)

Arquivos do lote: `packages/core/src/parent-controls`, `packages/core/package.json`, `packages/core/tests/parent-controls.test.ts`; no members, `schema.ts`, `migrations/0177_parent_controls.sql`, `meta/0177_snapshot.json`, `meta/_journal.json`, a porta, o repositório, `application/parent-controls`, `members.routes.ts`, `studio-ai-usage.routes.ts`, `pensa.routes.ts`, `dtos.ts`, `server.ts`, `composition-root.ts`, `get-gamification.service.ts`, `mappers/views.ts`, `CLAUDE.md` e os testes (`helpers.ts`, `fakes/parent-controls-in-memory.ts`, `integration/parent-controls.test.ts`, `unit/studio-ai-usage-parent-controls.test.ts`, `db/parent-controls.repository.test.ts`); na borda, `gateway.config.ts` e dois testes; no member-shell, `clients.ts`, `lib/types.ts`, `routes/index.ts`, `CLAUDE.md` e o teste da rota; no Kids, `parent-routes.ts`, `crianca/[id]/child-client.tsx`, `_components/child-limits.tsx`, `api/parents/children/[id]/controls`, `components/kids/kids-pensa-ai-off.tsx`, `(app)/pensa/page.tsx`, `kids-journey-locked-product.tsx` (erro de digitação "suos"), `CLAUDE.md` e os testes `child-limits.test.tsx` e `parents-area.test.tsx`.

### Lote 3: sequência sem perda, conversas e aviso
- [ ] Sai a compra do protetor; moedas dos protetores guardados devolvidas
- [ ] Sequência como contador simples, sem perda
- [ ] Chave dos pais para desligar a sequência
- [ ] Lista de com quem cada filho conversa
- [ ] Aviso para a criança de que os pais acompanham

### Lote 4: tempo de uso com limite (B12)
- [ ] Tabela de eventos por perfil e dia (molde do `arquipelago-api`)
- [ ] Rota de batimento, na borda e na política Kids
- [ ] Batimento no layout Kids
- [ ] Tela B12: tempo do dia e da semana, limite
- [ ] Ao bater o limite, a área da criança avisa e fecha

### Lote 5: habilidades no manifesto
- [ ] Habilidades e códigos da BNCC em `packages/core/src/skills`
- [ ] Campo `skills` opcional na seção, no objetivo e na questão, com validador
- [ ] Import (`learning-import.service.ts`) e DTOs (`learning.dtos.ts`)
- [ ] Vista da criança sem o campo
- [ ] Cadê, Chave e Ilha do Farol reimportados sem diferença

### Lote 6: soma e habilidades da semana (B5, B6)
- [ ] Soma por criança lida das evidências
- [ ] Item novo no `GetChildrenStatsService`
- [ ] Bloco na área dos pais e no e-mail semanal
- [ ] Tela do Mapa de habilidades em Conteúdo, no Admin

### Lote 7: moderação com retorno e recurso
- [ ] Estado e resposta da denúncia no hub
- [ ] Aviso para quem denunciou
- [ ] Pedido de recurso de quem publicou
- [ ] Fila no Admin

### Lote 8: promessa nova nas páginas
- [ ] Textos do funil com "aprender a pensar criando jogos"
- [ ] Guardas de copy do funil verdes

### Lote 9: serviço `institutions`, isolamento e bateria
- [ ] Pacote no molde do `referrals` (package, Dockerfile, drizzle.config, schema, composition-root, CLAUDE.md)
- [ ] Papel sem posse, políticas de linha, ajudante de transação
- [ ] Tabelas `institutions`, `institution_codes`, `invitations`, `staff_entries`
- [ ] Módulo opcional na borda (rotas, HMAC, token)
- [ ] `.railway` (serviço, variáveis, railway.ts, production-sources) e `ci.yml`
- [ ] Bateria de isolamento em `tests/db`
- [ ] Prova de que a borda sem a variável fica igual

### Lote 10: vínculos, claim e cabeçalho
- [ ] Tabela `institution_links` no auth
- [ ] Leitura na renovação, claim, `toClaims`
- [ ] Cabeçalho em `IDENTITY_HEADERS` e no resolver
- [ ] Sessão do member-shell expõe os vínculos
- [ ] Rotas internas: gravar, encerrar, checar na hora
- [ ] Motivo no "entrar como"

### Lote 11: Admin, grupo Instituições (A1, A8)
- [ ] Grupo novo no menu do Admin
- [ ] Criar o espaço
- [ ] Convidar pessoas e aceitar o convite
- [ ] Lista de pessoas; entrar no espaço com motivo

### Lote 12: degrau da família e travas
- [ ] Resolvedor do degrau no core
- [ ] Trava do ranking geral e da liga
- [ ] Trava do Arquipélago
- [ ] Trava do Mural dos Criadores (fim da passagem livre da chave-mestra)
- [ ] Teste: nenhum tipo de matrícula de hoje perde acesso

### Lote 13: catálogo e compra
- [ ] Combo do plano pelo código e as duas ofertas (seed)
- [ ] Campo de meio de pagamento na oferta (6 meses só no Pix)
- [ ] Perfil extra que soma
- [ ] Trava por grupo de planos (funil e member-shell)
- [ ] Textos de plano para oferta de compra única

### Lote 14: página do código e inscrição (B1, B3, B4, E1)
- [ ] Página pública do código, com limite de tentativas
- [ ] Entrar ou criar conta ali
- [ ] Origem nova no mini checkout
- [ ] Venda só com código válido de instituição ativa
- [ ] Vínculo da criança gravado ao pagar

### Lote 15: Conta e Planos (B8, B9)
- [ ] Conta: de onde vem o acesso de cada filho, preço, bilhete ou código
- [ ] Tela Planos com os três degraus
- [ ] Troca de plano a pedido (nova com desconto, depois encerra a antiga)
- [ ] Perfil extra na área dos pais

### Lote 16: cortesia e contagem (E6)
- [ ] Contagem das famílias pagantes por instituição
- [ ] Cortesia a cada 20, indicada pela instituição
- [ ] Liberação pelo `grant-manual` com `sourceId` da instituição

### Lote 17: mural da instituição (C4)
- [ ] Mural como marca do espaço
- [ ] Acesso pelo vínculo, também na publicação Kids
- [ ] BFF e páginas sem o nome fixo
- [ ] Trocar de mural
- [ ] Professor e gestão tiram do ar; conta para a Jornada

### Lote 18: conjuntos de aulas e motor de tarefa e plano
- [ ] Conjuntos no Admin
- [ ] Rota interna de evidências em lote
- [ ] Motor de tarefa e plano no `institutions`
- [ ] Resultado no fim do prazo, com os três fatos

### Lote 19: área das instituições (D6, E2–E5, B10)
- [ ] Escolher a área antes do login
- [ ] Menu por vínculo na comunidade
- [ ] Coordenação, painel do profissional, plano combinado, ficha da criança
- [ ] O que a clínica vê, na área dos pais

### Lote 20: recados da instituição (B11, C6, D5)
- [ ] Conversas da instituição
- [ ] Profissional fala com a família, nunca com a criança
- [ ] Gestão abre conversas com registro
- [ ] Recados na bateria de isolamento

### Lote 21: computador da instituição e crachá (A4, C1)
- [ ] Tabelas de computador e crachá
- [ ] Limite de tentativas por computador
- [ ] Sair confirma o salvamento; saída sozinha em 10 minutos

### Lote 22: curso para educadores e visualizador (D1)
- [ ] Tipo de curso liberado pelo vínculo
- [ ] Formação de mediador libera as turmas
- [ ] Visualizador de entregas na área das instituições

### Lote 23: site, clínicas e parceiras
- [ ] Entrada Para clínicas e projetos educativos
- [ ] Página das instituições parceiras

### Lote 24: turmas, sala do professor e recados por turma (D2)
- [ ] Turmas e participantes
- [ ] Sala do professor
- [ ] Caixa por turma e recado para a turma inteira

### Lote 25: tarefas com prazo e resultado (D3, D4, C2, C3, C5)
- [ ] Tarefa para a turma
- [ ] Tarefa no Início da criança
- [ ] Resultado por aluno
- [ ] Menu curto no espaço da escola

### Lote 26: IA por ano escolar e botão do professor (A10)
- [ ] Regra por ano escolar empurrada para o members
- [ ] Botão do professor com validade
- [ ] Ensino médio decidido pela gestão

### Lote 27: gestão da escola e Para escolas (A2, A6, B7)
- [ ] Primeiros passos, computadores, crachás, pessoas
- [ ] O que a escola vê, na área dos pais
- [ ] Entrada Para escolas no site

### Lote 28: cadastro do aluno (A3, A5, B2)
- [ ] Importação da planilha
- [ ] Conta criada ou encontrada (`ensure-buyer` com consumidores permitidos)
- [ ] Rota interna de criar o perfil do aluno
- [ ] Bilhete e primeiro acesso
- [ ] Escolha do perfil que segue; conta provisória; aviso à família cliente

### Lote 29: vagas pagas pela instituição
- [ ] Rota interna de liberação com prazo no members
- [ ] Número de perfis como união e cobertura por criança
- [ ] 30 dias depois do fim; apagamento em 90 dias

### Lote 30: contrato da grade e cobrança (A7)
- [ ] Contrato e alunos ativos no dia 1º
- [ ] Lançamento mensal, Pix e número da nota

### Lote 31: relatório da BNCC, nota e programa próprio (A9)
- [ ] Relatório em arquivo
- [ ] Nota opcional da tarefa
- [ ] Programa próprio das parceiras

### Lote 32: ranking da escola (C7)
- [ ] Coorte por instituição
- [ ] Desligado por padrão; primeiros lugares e a posição da criança

### Lote final: full review
- [ ] `code-review` em `high` no diff inteiro da frente
- [ ] Revisor independente sem contexto
- [ ] Bateria de isolamento completa
- [ ] Lista do que vai para a produção e em que ordem

## Ressalvas

Abertas:
- **Lote 1:** cerca de 90 arquivos (admin 26, members 19, member-shell 15, community 8...) ainda têm a lista de papéis escrita à mão; a borda já usa o core e o teste `role-lists.test.ts` impede lista nova na borda. Cada pacote migra quando um lote mexer nele.
- **Typecheck:** não roda na máquina original; fica com o CI depois do push. Anotar aqui cada CI vermelho e o conserto.
- **Regras adotadas sem confirmação da Helena:** as nove de [REGRAS-DE-NEGOCIO.md](REGRAS-DE-NEGOCIO.md), seção 17.
- **Validação pedagógica:** a ligação de cada código da BNCC com as habilidades e as aulas é proposta; a equipe pedagógica valida antes de publicar o relatório (lote 31).

## Decisões tomadas durante a implementação

| Data | Lote | Decisão | Por quê |
|---|---|---|---|
| 28/11/2026 | 0 | `docs/familias-e-escolas/canvas` fora do Biome | São geradores e páginas do Canvas, não código do produto. |
| 28/11/2026 | 0 | Push no fim de cada lote (antes, esta frente só commitava local) | Pedido da Helena: outra sessão, em outro computador, precisa continuar. |
| 28/11/2026 | 1 | A sessão implanta e configura a staging inteira (Railway pela CLI e pelos MCPs), inclusive o serviço `institutions`; produção, nada até a Helena decidir a promoção | Decisão da Helena: "primeiro nós vamos implantar tudo em staging e só depois que tiver tudo muito bem testado é que a gente faz a promoção para produção". |
| 28/11/2026 | 1 | Os grupos se chamam `TEAM_ROLES` (equipe inteira), `TEAM_ADMIN_ROLES` (superadmin e admin) e `SUPERADMIN_ONLY` | O Admin já usa `ADMIN_ROLES` para a equipe inteira; outro nome evita confusão quando ele passar a importar do core. |
| 28/11/2026 | 1 | O enum `auth.user_role` do schema do auth continua escrito à mão, com teste de igualdade | É histórico de migration; importar do core no schema arriscaria o `drizzle-kit`. |
| 28/11/2026 | 2 (desenho) | A tabela `parent_controls` (members) nasce com todas as chaves da tela B12: conversa com o Zappy, Clube, ranking, sequência, limite por dia e aviso antes do fim. Sem linha = tudo como hoje (ligado, sem limite) | Os lotes 3 e 4 só passam a usar as colunas, sem outra migration. |
| 28/11/2026 | 2 (desenho) | A posse do perfil para os pais mudarem as chaves é conferida em `kids_journey_earned` (perfil + conta, gravado na admissão do perfil) | O members não pode confiar no id que vem do navegador; perfil ainda não admitido responde 404. |
| 28/11/2026 | 2 (desenho) | Com a conversa desligada, a leitura da gamificação Kids tira `ai` das capacidades devolvidas (sem mexer no que está gravado) e as três portas de IA recusam também no servidor | Um ponto só faz o Zappy sumir da tela e o Pensa recusar, e as portas seguram quem chamar direto. |

## O que depende da Helena

- A promoção para a produção, quando tudo estiver muito bem testado na staging. A staging é da sessão (criar o serviço `institutions`, variáveis, banco e conferências, pela CLI e pelos MCPs do Railway).
- Confirmar ou mudar as nove regras adotadas.

## Fora do código

- Gravar as aulas: posto Faísca completo (fase 1), formação de mediador (fase 2), posto Construtor e trilha Ensinar a pensar (fase 3), posto Inventor e os módulos de Mundo Digital e Cidadania Digital (fase 4).
- Três documentos para o advogado: termo de parceria (com anexo de vagas), termo do contraturno com acordo de dados, contrato da grade.
- Conversas: com a primeira clínica parceira, sobre o painel; com uma escola próxima, sobre a turma de contraturno de maio.
- Validação pedagógica dos códigos da BNCC.

## Histórico das sessões

| Data | Sessão | O que fez |
|---|---|---|
| 28/11/2026 | Proposta e plano | Canvas versão 3.0 aprovado, levantamento do código, plano aprovado, Lote 0. |
