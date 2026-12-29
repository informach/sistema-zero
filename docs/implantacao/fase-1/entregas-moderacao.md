# Prêmios e recados das decisões de moderação

Unidade da P1-02 ligada à P1-14, preparada na worktree de integração. Não constitui
aceite da etapa inteira ou autorização de produção. As denúncias usam o canal
protegido do Atendimento; o texto de uma denúncia não entra nesta fila.

## Comportamento

A decisão atual de admin/superadmin grava conteúdo, auditoria, recibo e eventos
na mesma transação Hub. Cada evento identifica a criança, sua geração Auth UTC6,
origem histórica, conteúdo e decisão. O responsável que entrou e o pagador não
substituem a autoria. Não se guarda SID, JWT ou autorização de estudo no job.

O worker solicita ao Members a aplicação de uma intenção aceita. O Members
relê o ledger privado do Hub e o estado factual atual do perfil no Auth antes
dos locks. Prêmio ou recado e recibo mínimo entram na mesma transação. O prêmio
usa a mesma régua de XP/badges; o recado reutiliza as primitivas de conversa,
em `mural_publication` no escopo do perfil.

- Resposta perdida: retry devolve o recibo aceito, sem novo prêmio ou recado e
  sem depender da disponibilidade atual de Auth/Hub.
- Perfil encerrado ou geração substituída: recibo terminal
  `ignored_subject_ended`, sem recriar o perfil ou transferir o efeito.
- Admissão incompleta da mesma geração ativa: indisponível/retry, sem ACK terminal.
- Dependência indisponível, dado divergente ou prazo vencido: nenhum novo efeito.
- Registro inválido na fila: o backoff persiste antes da qualificação; fica
  pendente, gera falha operacional e não impede alcançar os registros seguintes.
  Não existe confirmação automática de sucesso para esvaziar a fila.

O observer do relógio e o prazo original atravessam lookup do recibo, RPCs e SQL.
O Hub conserva o mesmo observer entre a transação de retry e a leitura do
propósito; a separação não renova o prazo. Não há HTTP sob lock.

## Contratos privados e configuração

`POST /hub/internal/moderation-deliveries/purpose` recebe o pedido estrito
`hub_moderation_delivery_v1` e só aceita o consumidor Members com o token
interno Hub. `POST /members/internal/hub-moderation-deliveries/apply` só aceita
o consumidor Hub com o token interno Members. Headers de identidade de usuário
e Bearer são recusados. As respostas são `private, no-store`; redirects HTTP
são recusados, preservando a credencial no destino configurado.

Configuração Members: `HUB_BASE_URL`, novo `HUB_INTERNAL_TOKEN` (referência ao
`INTERNAL_API_TOKEN` do Hub), `AUTH_BASE_URL` e `AUTH_INTERNAL_TOKEN`.
Configuração Hub: `MEMBERS_BASE_URL` e `MEMBERS_INTERNAL_TOKEN` existentes.
Ainda não foi configurada a nova variável em ambiente por esta unidade. Ela
deve ser criada na staging na implantação do conjunto, sem imprimir seu valor.

Members `0224_wide_madripoor`, gerada oficialmente: uma tabela nova de recibos
mínimos; nenhuma tabela existente alterada. A retenção distingue esses recibos
infantis da conta adulta, inclusive quando os UUIDs coincidem. Não apagar os
recibos para repetir uma entrega ou resolver uma pendência de fila.

## Provas e limites

- Auth, Members e Hub reais: `p1-02-hub-moderation-delivery.test.ts`, 1 cenário e
  14 verificações. A é removido fisicamente; B é revogado antes da aprovação;
  duas requisições creditam um prêmio a P/origem A; replay funciona com Auth fora.
- SQL Hub: exclusividade, integridade, ACK perdido e registro inválido antes de
  outro válido. RED/GREEN do bloqueio de fila em `.tmp/hub-moderation-poison-*`.
- SQL Members: prêmio único, namespace adulto/perfil igual, geração trocada,
  recado único e rollback quando o recibo falha. Fontes dessa bateria são
  fixtures declaradas; não substituem o probe real acima.
- Relógio: RED/GREEN entre RPCs e no lookup inicial, com observer compartilhado;
  arquivos `.tmp/hub-moderation-*-clock-*`.
- O executor de probes reserva a porta em processo próprio e aguarda sua saída.
  Isso impede a herança do listener pelo Members no Windows. O teste real de
  reserva/rebind mantém o processo filho vivo durante a troca de proprietário.

Os gates remotos incluem esses cenários explicitamente. Tipos, SQL e CI do
conjunto integrado ainda precisam passar no SHA de entrega. O namespace de
conversas precisa estar classificado e ativo; este worker não faz essa mudança.
Conteúdo legado sem classificação não recebe prêmio ou recado por UUID. Os
demais gates da P1-02 (incluindo ferramentas/R2/recuperação) continuam próprios.
