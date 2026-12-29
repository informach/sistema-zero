# Entrega para revisão — intake protegido Hub / P1-14

Código congelado, nenhuma publicação pelo apoio. Manifesto: `.tmp/protected-hub-intake-manifest.json`
SHA256: `3d6ddc38d7d22d67d9b679108a79600bdba99880acf16beb930218d84e2125b0`. São 70 arquivos; 21 novos/exclusivos, demais compartilhados por
hunk ou gerados oficialmente. Cópias conferidas em `.tmp/protected-hub-intake-frozen/`.
Não atribuir nem publicar automaticamente todo o WIP contido nos arquivos compartilhados.

## Comportamento entregue

Hub não tem chamada produtiva a `createReport`: o backend anterior recusa503. Gateway/BFF/UI
encaminham tópico/comentário para o intake protegido Helpdesk. Somente ator/alvo entram na
fonte Hub privada (HMAC helpdesk, sem JWT); Auth atual e acesso ao conteúdo são revalidados.
Evidência/revisão/namespace reais, jamais classificação por UUID ou audiência. Nenhum relato,
reporter ou motivo é criado em `hub.reports`.

Uma TX Helpdesk grava caso safety/protected/human/IA-skipped, mensagem, intenção namespaced,
evidência inicial e afastamento automático do autor adulto comprovado. Criança é recibo apenas,
sem conta dona/e-mail/listagem/resposta. Não existe operador de sistema inventado. Exclusões
humanas continuam separadas; ACL central consulta ambas em fila/detalhe/stats/rotas/IA. Sem
fonte, erro503 e nenhuma gravação parcial. Replay conserva primeiro caso antes de depender
novamente do alvo; divergência conflita. SID/prova/lease não são duráveis nem entram no hash.

Política de telemetria é declarativa por rota. Helpdesk inteiro e fontes/relatos sensíveis
não registram principal/IP/UA/URL/params/headers/texto/erro cru/auditoria comum. Preservam
rota/método/status/latência e requestId opaco servidor. Proxy/stages/finalizers/erro Elysia e
filtro final do SDK seguem a política; o SDK real foi exercido sem rede. Wildcards Hub de
administração geral foram restaurados: só reports têm rotas próprias privadas. Seus buckets
anteriores permanecem com bucketId; boot recusa grupo com regra ou identidade divergente.
Padrão sem bucketId conserva exatamente Route.id. Autorização e quotas funcionais preservadas.

## Provas qualificadas locais

- 4DB Auth+Hub+Members reais e Helpdesk SQL: **3/56**,14,54s. A fisicamente removido,
  StudyB atual, origem C distinta, tópico+comentário, autor adulto/admin afastado desde commit,
  sessão revogada503, nenhuma denúncia comum. Transporte da borda é dublê explícito que verifica
  HMAC; identidade/autoridade/fatos são produtores e bancos reais. Log
  `.tmp/protected-hub-four-db-typed-final.log`.
- Helpdesk fresh0022 + regressões protegidas existentes: **18/123**,3,69s; namespace adulto/perfil
  igual, replay/corrida, primeira ACL, rollback após inserções, exclusão humana, IA e destinatários.
  Fonte externa nessa bateria é dublê declarado. `.tmp/protected-hub-helpdesk-sql-typed-final.log`.
- Gateway dirigido **160/1369**,12 arquivos,2,47s, configuração real e boot inclusive.
  `.tmp/protected-intake-gateway-qualified-final.log`.
- BFF **5/22**,Kids **9/39**,cliente fonte **3/16**. Biome **21 arquivos exclusivos limpos**.
  Os arquivos compartilhados preservam bytes de outros trabalhos; integração pode formatá-los.
- REDs originais preservados: relato comum0/1; telemetria Logger1/5; circuito aberto0/1
  (500 indevido, corrigido503). CI tipos6 motivou logger local sem ASI ambígua, name real do
  AuditEmitter, construtor Request estreitado e consulta Helpdesk pelo seu próprio ORM/helper.
  Nenhum cast, supressão, preload especial ou alinhamento arbitrário de versões foi usado.

## Publicação conjunta e pré-condições

1. Aplicar **Helpdesk0022 oficial antes do novo binário Helpdesk**: a ACL agora referencia a tabela.
   Nenhum DDL Hub/Core/Members desta unidade; snapshots anteriores não foram editados.
2. Publicar juntos contrato workspace, fonte Hub, Helpdesk, Gateway (rota+telemetria), BFF e UI.
   O pacote portátil é dependência declarada; Dockerfiles Hub/Helpdesk copiam workspace completo
   e usam instalação oficial congelada. Lockfile/pins de tipos são da coordenação.
3. Gateway precisa HELPDESK_INTERNAL_TOKEN e HUB_INTERNAL_TOKEN já coerentes com seus serviços;
   Helpdesk usa GATEWAY_URL/HELPDESK_HMAC_SECRET existentes. Ausência recusa503, sem fallback.
   Nenhuma variável/ambiente remoto foi alterado por este apoio.
4. Root já integrou comandos Auth para incluir probe4DB. A única linha SQL rápida Helpdesk
   recebeu o novo arquivo; ci.yml já o inclui pelo glob drizzle-*. Gates remotos continuam
   obrigatórios. Sem commit/push/typecheck/build/suíte global locais.

## Pendências explicitamente fora do aceite

- **Histórico hub.reports ainda exige inventário e ACL/canal próprios antes do corte.** Não
  reclassificar por UUID/audiência nem promover fila antiga como canal protegido. A proteção de
  telemetria não resolve acesso Staff ao histórico; Root assumiu esse levantamento/review.
- Última execução dos dois fixtures institucionais teve **20 falhas anteriores à denúncia**,
  no publishFree/setup de vitrine; 26 demais casos passaram. Log
  `.tmp/protected-hub-legacy-regression.log`. Não foi alterada política/showcase para mascará-las.
  Root está investigando essa frente; não alego que esses testes estejam verdes agora.
- Testes de configuração Gateway que antes falharam por id Pinta duplicado/expectativa antiga
  de download passaram no final160 após os ajustes da coordenação.
- Tipos remotos posteriores e review Root ainda pendentes; diagnóstico6 não é aceite de CI.
  Unidade não encerra P1-14, P1-02 nem autoriza corte/deploy/vendas.

Nenhum SQL/teste/processo deste apoio permanece ativo.

Adendo tipos7: ErrorEvent.type preservado conforme SDK; restauração usa Scope.setClient com cliente anterior ou undefined. Focal SDK/telemetria12/81 verde; sem typecheck local. Manifesto/frozen atualizados somente para os dois arquivos SDK.
