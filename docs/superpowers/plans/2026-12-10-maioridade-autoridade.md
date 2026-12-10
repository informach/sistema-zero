# Maioridade: encerramento da gestão infantil

**Decisão aprovada em 10/12/2026:** filhos permanecem no pacote e nos extras com os mesmos preços até 24 anos completos; saem ao fazer 25. Autonomia e consentimento do titular aos 18. O titular confirma contato próprio, os pais confirmam o vínculo do perfil e ele escolhe as permissões parentais revogáveis. Fluxo normal automático; equipe apenas nas exceções. A experiência Kids pode permanecer na faixa Realizador até a mudança para o Família aos 25. Não aplicar a cerca sem a continuidade própria nem inventar consentimentos anteriores.

**Objetivo:** encerrar a autoridade automática dos responsáveis no aniversário de 18 anos sem apagar ou transferir autoria; continuar o benefício familiar até os 25 mediante identidade própria e delegação opcional do titular.

**Arquitetura:** a idade civil de São Paulo limita a autoridade no Auth. Um predicado SQL compartilhado exclui maiores de idade; prazos factuais terminam na meia-noite do aniversário. Cadastro, autoria e histórico permanecem preservados. Não confundir acesso do aprendiz com gestão dos responsáveis.

**Tecnologias:** TypeScript, Bun, Drizzle/PostgreSQL. Fonte: proposta Família, página 15; o guia pedagógico substitui Jornada por faixas e não substitui a regra de guarda.

## Restrições

- Nenhuma cobrança, criação de conta ou transferência de autoria automática.
- Data ausente no legado não inventa nascimento nem confirmação de identidade.
- Não desativar leitores factuais nem contornar as verificações de sessão e guarda.
- Testes pesados e PostgreSQL descartável somente no GitHub.

## Entrega 1: limite factual de autoridade

- [ ] Criar `domain/profile/guardian-age.ts`: `guardianAgeDeadline(birthDate)` retorna o instante do aniversário de 18 anos em São Paulo ou `Infinity` quando a data legada não existe. Reutilizar `adultBirthday` e `saoPauloMidnight`.
- [ ] Criar `drizzle/guardian-age-state.ts`: `guardianMinorPredicate(now)` aplica `birth_date IS NULL OR birth_date > (diaCivil - interval '18 years')::date`. Campo sem função para conservar possibilidade de uso de índice.
- [ ] Aplicar o predicado e limitar os prazos nos leitores de autorização, diretório e cadastro parental, roster do Mural e contexto de consentimentos. Não aplicar a leitores históricos próprios do aprendiz.
- [ ] Bloquear edição e arquivamento pelo antigo dono no caminho legado depois da maioridade, lendo a data sob lock; preservar edição própria do aprendiz onde já permitida.
- [ ] Provar o limite em São Paulo, 29/02, instante anterior e exato da expiração, ponte legada e guarda canônica. SQL deve conferir que o perfil permanece ativo, com o mesmo criador e registros.
- [ ] Retirar a mensagem que promete continuidade da gestão infantil. Mostrar o procedimento assistido sem promessa de transferência ou cobrança.
- [ ] Rodar testes focais e CI remoto; registrar evidências na auditoria.

## Entrega 2: continuidade automática e exceções assistidas

Não encerrar F08 somente com a cerca etária. A continuidade exige consentimento do titular autenticado, confirmação complementar do vínculo pelos pais, decisão auditável e direito familiar compatível até os 25. O código de uso único prova posse do contato, não identidade civil isoladamente. Divergências e recuperação vão à equipe. A autoria infantil mantém seu identificador; o titular pode retirar permissões sem depender do pagador.

## Implementação isolada e critérios de integração

Worktree `sistema-zero-review-continuity-20261210`, branch `qa/familia-continuidade-20261210`. A preparação não está composta no Auth nem publicada. Não integrar uma mudança que só corte a guarda sem disponibilizar o acesso próprio.

- [x] Política única: autonomia aos 18 e saída financeira aos 25; calendário real, 29/02 e início de dia com meia-noite suprimida pelo horário de verão. Sete testes focais passaram, incluindo contratos.
- [x] Contratos estritos: convite nominal, código próprio, confirmação expressa, permissões opcionais e retirada por versão. Não delegar `manage_consents`, exclusão ou titularidade.
- [x] Preparar persistência de convite, titular e delegações, sem alterar `profiles.account_user_id`. Migration Auth `0061_absurd_celestials` gerada pelo comando oficial, sem backfill nem aceite inferido.
- [x] Preparar comando transacional com sessão própria atual, locks de conta/perfil, código de contato de uso único, tentativas confirmadas e auditoria. Confirmação do vínculo pelos pais é um fato de finalidade específica, não autorização para atividade privada adulta.
- [ ] Qualificar SQL real: titular nominal, errado/ausente, OTP, replay, retirada e janela vencida; nenhum resultado pulado vale como prova.
- [ ] Compor serviço/rotas no Auth e Gateway, incluindo observação própria, diretório mínimo de continuidade e retirada de convite. Dados privados não entram no diretório parental depois dos 18.
- [ ] Aplicar limite etário/delegação a TODOS os leitores e escritores parentais, canônicos e legados. Limitar prazos factuais ao aniversário/retirada. Um titular já confirmado não volta à guarda automática por correção posterior do nascimento.
- [ ] Criar fonte factual de estudo próprio e emissão pelo próprio titular. Não fabricar `GuardianAuthorizationDecision` para quem é titular; compartilhar só a persistência mecânica de código/aparelho. Revogar delegação dos pais não revoga o estudo próprio.
- [ ] Cortar o benefício familiar aos 25 por fonte/alocação, preservando outros direitos e edição/exportação 30/90. Não usar a mudança de interface como controle financeiro.
- [ ] Implementar telas de confirmação, contato e permissões; estudo próprio 18–24; Família aos 25 com acesso ao histórico do mesmo perfil. Nenhuma duplicação de conta, projeto ou autoria automática.
- [ ] Tratar remoção e recuperação do titular: inventário próprio, revogação, exportação e purga dos dados ligados; excluir o antigo responsável não exclui a continuidade adulta. Não deixar nova FK bloquear a remoção sem tratamento.
- [ ] Tratar exceções pela equipe com prova atual e decisão auditável; recusa/ausência dos pais não é veto à autonomia do titular.
- [ ] Executar CI remoto, SQL e E2E; integrar com a revisão geral; implantar pelo fluxo oficial e conferir os fluxos e limites em staging.

## Evidências intermediárias

- A preparação `57d627d185` passou no job Auth do workflow SQL `48536839600` e no workflow de tipos `48536845854`. A prova inclui emissão/resgate/ativação do estudo próprio e manutenção da autoria quando a família financeira fecha.
- A etapa seguinte aplica limites etários e delegações nas leituras parentais e no estudo legado. A identidade privada não entra em `organize_activities`, mesmo com delegação adulta. A sessão regular do titular pode resolver o mesmo histórico, sem se passar por sessão infantil.
- Dez testes focais de política, contratos e projeção parental passaram (37 asserções). Os casos SQL novos ainda precisam executar remotamente: limite exato dos 18, retirada, 25, identidade privada, correção do nascimento e conversão do legado. Esta etapa continua isolada, sem rotas públicas ou deploy.
