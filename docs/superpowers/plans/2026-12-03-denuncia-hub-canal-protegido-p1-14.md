# Denúncia do Hub no canal protegido — P1-14

**Objetivo:** nenhuma denúncia nova de conteúdo, contato ou abuso pode gravar relato/identidade na fila comum do Hub. Reutilizar o caso protegido do Helpdesk; não criar outro motor de atendimento.

**Requisitos aprovados pela coordenação:** proteção obrigatória, atendimento humano, IA desligada, criança recebe somente recibo e não tem conta dona/e-mail/listagem, acusado não recebe relato nem notificação. Autor adulto comprovado do alvo fica afastado na mesma transação que abre o caso; perfil com UUID igual não é convertido em conta adulta. Exclusão humana permanece separada da origem automática. Falha é explícita, sem ticket parcial e sem fallback comum.

## Desenho

1. BFF envia `operationId`, alvo tipado e motivo para intake protegido do Helpdesk. Destino público anterior precisa encaminhar ao mesmo intake ou recusar claramente; nunca continua chamando gravação de `hub.reports`.
2. Helpdesk resolve o solicitante pela identidade confiável do Gateway, distinguindo conta/perfil. Fora da transação, pede ao Hub somente a evidência mínima do alvo, sem motivo do relato.
3. Fonte privada Hub exige caller Helpdesk, resolve ator atual e acesso/visibilidade factual do alvo. Produz echo, namespace dos autores, espaço/canal/owner, revisão/hash e recorte mínimo, com a janela original limitada. Não escreve denúncia, não expõe projeto privado e não faz HTTP sob SQL.
4. Uma tabela nova no Helpdesk registra `(requester_kind, requester_id, operation_id)`, hash do comando estável, referência ao caso, evidência inicial e conflitos automáticos. Reserva Helpdesk0022, gerador oficial. Nenhum DDL Hub ou Core compartilhado.
5. Na mesma TX entram o ticket safety/protected/human/IA-skipped, a mensagem, a evidência, o comando e os conflitos iniciais. Replays exatos retornam o recibo aceito antes de depender novamente do alvo; comando divergente conflita. Janela/prova de transporte não entra no hash durável.
6. ACL central combina afastamentos humanos e automáticos em lista, detalhe, contagens e todas as rotas de ticket. Evidência fica restrita ao caso protegido. Não inventar operador/UUID de sistema para preencher `createdBy` humano.

## Limites

- Workers/purga/R2, HubDDL, Core compartilhado da coordenação, feedback e appeals ficam fora da reserva.
- Fonte indisponível ou expirada não vira alvo verificado; não encaminhar à moderação comum. O relato protegido genérico existente permanece disponível sem fabricar acesso ao conteúdo.
- Namespace legado não provado não pode criar identidade adulta por igualdade de UUID. A política de conflito deve manter o caso protegido, sem presumir titularidade infantil pela conta criadora.
- Sem stage/commit/push/ambientes. SQL somente em janela serial, bancos GUID descartáveis. Gates remotos e aceite final da coordenação continuam obrigatórios.

## Passos e arquivos

- [x] RED: caminho atual entrega relato à moderação comum; novo aceite exige zero denúncia comum e caso protegido.
- [x] Fonte Hub: `application/moderation/report.service.ts`, região de reports em rotas/DTO/DI, novo contrato/reader/rota privados próprios. Preservar feedback/appeals.
- [x] Intake Helpdesk: serviço/porta/repositório/rota próprios, tabela/migration0022, extração mínima das factories protegidas existentes, ACL central de conflitos.
- [x] Gateway e BFF report/DTO/client/UI: intenção estável, identidade no servidor, recibo mínimo e erro explícito.
- [x] SQL real Hub+Helpdesk+Auth: remetente infantil, adulto acusado, UUID coincidente, replay/resposta perdida, fonte vencida/indisponível, rollback e visibilidade/IA/notificações.
- [x] Testes dirigidos, Biome, manifesto e handoff para revisão antes de publicação.

## Ampliação aprovada — telemetria do Gateway

O access log padrão expõe principal, IP, agente e caminho. A política nova será declarada por
rota, sem olhar o corpo: todo o Helpdesk (rotas compartilhadas com privacy/safety incluídas) e
a fonte privada Hub ficam protegidos. Logs conservam somente rota/método/status/latência e um
requestId opaco gerado no servidor; não usam IDs externos escolhidos pelo cliente, prova, texto,
identidade, headers, parâmetros ou erro cru. A mesma política cobre logs de stages, proxy,
finalizers, erros inesperados e impede auditoria comum. Autorização, chaves de rate limit e
a evidência privada do chamado permanecem funcionais. Outras rotas preservam seus contratos.
RED/controle devem exercer Logger real, pipeline, respostas 200/401/404/503 e erro de transporte.

### Restrições da telemetria e conservação operacional

- Helpdesk inteiro é protegido porque seus endpoints misturam suporte/privacy/safety. Os
  endpoints de retorno pessoal Hub também contêm relatos históricos e recebem a mesma política.
- O wildcard administrativo Hub conserva a telemetria anterior: administração de espaços/canais
  não possui operador na linha de domínio e não pode perder seu trace por conveniência. As duas
  rotas de reports são explícitas, com os mesmos papéis/limites/transforms. `rateLimit.bucketId`
  conserva os buckets anteriores; boot rejeita regras/identidades incompatíveis no mesmo bucket.
- Logs do proxy usam o logger já qualificado do contexto. Erro Elysia fora do pipeline reconsulta
  somente metadados de roteamento. O filtro final do SDK remove request/user/breadcrumbs/causas
  que integrações possam anexar; eventos comuns continuam com seu diagnóstico original.
- O namespace e ACL do histórico em `hub.reports` ainda exigem inventário independente antes do
  corte. Política de logs não transforma fila histórica em canal protegido nem aceita a P1-14.

## Evidências e entrega à revisão

- RED Hub: relato aparecia na fila comum (0/1); agora o backend anterior recusa e não grava.
- SQL Helpdesk fresh0022: 18 testes/123 verificações, incluindo os canais existentes. A fonte
  externa nesta bateria é dublê explícito; não representa autoridade Auth real.
- Probe4DB: Auth/Hub/Members reais e Helpdesk PostgreSQL real, 3/56. Cobre B atual após A
  fisicamente removido, licença de C preservada, tópicos/comentários, autoria adulta comprovada,
  afastamento inicial e sessão revogada. Só o transporte da borda é dublê que verifica HMAC;
  nenhuma autoridade/identidade é simulada. Helpers mantêm consultas no ORM de seu serviço.
- Telemetria: RED Logger real 1/5; circuito aberto reproduzido 500, corrigido para 503. O SDK
  NodeClient real usa transporte em memória, sem rede: evento pré-filtro contém canários de
  dados privados e o envelope final não os contém. Política de evento comum permanece.
- Gateway dirigido final: 160/1369, incluindo configuração real e grupos de quota. BFF5/22,
  Kids9/39 e fonte HTTP3/16. Não foram executados typecheck/build ou suíte global locais.
- Manifesto e hashes: `.tmp/protected-hub-intake-manifest.json`; handoff detalhado ao lado.
  Arquivos compartilhados têm ownership por hunk; não atribuir todo o WIP às alterações desta
  unidade. Lockfile/dependências e executor Windows pertencem à coordenação.
- Permanecem gates remotos, revisão da coordenação e inventário/ACL do histórico antigo.
  Os fixtures institucionais que falham antes da denúncia são investigação separada da
  coordenação; não foram mascarados por retorno positivo ou alteração de política.
