# Contrato mínimo — dois relatos históricos sem namespace comprovado

Proposta para revisão Root, anterior a qualquer DDL/importação. Não é funcionalidade implementada nem autorização de acesso a conteúdo remoto. O hold da fila comum permanece.

## Base factual disponível

Inventários agregados feitos pelo Root, somente leitura, em `.tmp/hub-reports-production-inventory.json` e `.tmp/hub-reports-staging-inventory.json`: produção tem2registros, ambos `resolved`, criados em julho/2026; staging tem0. Não há bindings qualificados disponíveis. A tabela de produção não tem coluna `outcome`; portanto não se pode exportar/inventar esse campo. Textos, alvos, identidades e motivos da decisão não foram consultados nesta análise. `resolved` prova apenas estado histórico, não ausência de risco nem resolução do conflito de acesso atual.

## Escolha de modelo

Criar uma importação de **registro histórico protegido para revisão**, não um novo relato em nome de alguém. O intake atual não é reutilizável sem contrato aditivo: `ProtectedRequester` aceita adulto com e-mail ou criança com perfil; o CHECK `tickets_requester_check` exige esses fatos. Não preencher campos fictícios nem usar o operador importador como denunciante.

Modelo proposto: novo `requesterKind = historical_unclassified`, permitido exclusivamente quando origem for a importação histórica autenticada e o caso for `purpose=safety`, `protection=protected`, `subjectKind=security_case`. `requesterAccountId`, `requesterProfileId`, `requesterEmail`, `requesterName` e portal ficam nulos. O UUID novo de `security_case` identifica o próprio caso, nunca uma pessoa. Não ampliar `ProtectedRequester` do intake público nem aceitar esse modo no body do navegador. O estado novo não representa criança ou adulto.

O ticket é apenas a casca operacional humana do mesmo canal protegido, título fixo “Revisão protegida de registro histórico”, sem motivo/nome/target no título. O estado operacional inicial é `conflict_review_required`; não é novo atendimento do denunciante nem reabertura do estado histórico. Não há mensagem inbound/outbound, SLA de nova solicitação, lastInboundAt, notificações, e-mail, portal, IA, respostas automáticas ou incremento de avisos/contagens de criança/responsável. Texto original fica em evidência privada própria, fora de `ticket_messages`, busca geral, resumo, auditoria comum e logs. Mesmo uma nota humana posterior continua privada e não habilita canal de resposta ao solicitante.

## Comando interno, evidência e recibo

Contrato ilustrativo, a ser convertido em schema/DDL somente após aprovação:

```ts
type HistoricalReportSourceRef = {
  system: 'hub'; dataset: 'reports';
  // Identidade estável do banco lógico de origem, configurada pelo operador de implantação.
  // Impede colisão entre staging/produção/restauração; não contém DSN ou segredo.
  instanceId: string;
  reportId: string;
};
type ImportHistoricalReport = {
  operationId: string;
  source: HistoricalReportSourceRef;
  schema: 'hub_reports_pre_outcome_v1';
  sourceSha256: string;
  // Payload privado validado do exportador factual, não prova declarada pelo navegador.
  evidence: {
    reportId: string; targetType: 'thread' | 'comment'; targetId: string; spaceId: string;
    reporterId: string; reporterAccountId: string | null;
    reporterDisplayName: string | null; spaceAudience: 'adult' | 'kids' | null;
    reason: string; status: 'resolved';
    resolvedBy: string | null; resolvedAt: string | null; createdAt: string;
    namespace: 'unclassified';
    // Não existe outcome na fonte. Não preencher handled/kept/removed por inferência.
  };
};
type HistoricalReportImportReceipt = {
  source: HistoricalReportSourceRef; sourceSha256: string;
  evidenceSha256: string; receiptSha256: string;
  caseId: string; importedAt: string;
  destination: 'protected_conflict_review';
};
```

Datas exportadas em UTC com6casas, sem perder precisão; serialização canônica versionada distingue coluna ausente de null. Hash inclui todos os campos efetivamente preservados, incluindo status e decisão anterior. Importador rejeita divergência reportId/ref, schema incompatível, hash diferente, data malformada ou payload extra, sem imprimir payload. `reporterId`, `resolvedBy` e demais referências preservam a chave original **sem atribuir namespace**; nome/e-mail/UUID não são prova. `resolvedAt=null` permanece null se esse for o fato: não substitui por now. Não se presume corpo/revisão do conteúdo denunciado; eventual observação atual deve ser outra evidência com proveniência/data próprias.

Unicidade durável `(instanceId, system, dataset, reportId)`; repetição com o mesmo digest devolve o mesmo recibo/caso, inclusive após resposta perdida. Digest diferente conflita e exige revisão: não sobrescreve a evidência. A operação também fica vinculada ao digest e à origem; reutilização divergente conflita. Dentro da mesma transação Helpdesk: caso, evidência imutável, gate inicial de conflitos, auditoria privada e recibo. Nenhum ACK antes desse commit. O recibo mínimo não contém texto, nome ou identificadores de pessoas; a referência é ao registro de origem.

## ACL com envolvidos desconhecidos

Papel atual Admin/SuperAdmin é requisito necessário, não prova de isenção. Toda pessoa comum, Staff, responsável, criança, suporte delegado e IA fica fora. Enquanto `conflict_review_required`, o caso também é negado por padrão a Admin/SuperAdmin: não aparece na fila protegida genérica, detalhe, pesquisa, contagens por caso, notas, anexos, ferramentas ou exportação. O ator não pode se conceder acesso, atribuir o caso a si ou usar bypass de SuperAdmin.

A governança de segurança deve designar revisores atuais e independentes mediante autorização explícita por caso/purpose, registrada separadamente. A aprovação de acesso exige avaliação de impedimento e autorizador independente do leitor; não concluir que alguém é isento porque seu UUID não coincide com campos sem namespace. Se não houver pessoa independente qualificada, o caso permanece selado e aparece somente como pendência administrativa mínima para a autoridade de governança designada; não se concede leitura por timeout, papel mais alto ou inexistência de acusado tipado. Precisamos aprovar essa autoridade antes da implementação: ela não pode ser o próprio solicitante do acesso.

O primeiro acesso qualificado permite examinar apenas a evidência privada da revisão; sua autorização tem propósito, caso, versão e janela atuais. A decisão de conflito é própria: known/unknown envolvidos, fatos utilizados, revisores habilitados e impedimentos. Um resultado ainda desconhecido não remove o gate nem produz exclusões por comparação de UUID entre namespaces. Identidade adulta factual permite adicionar exclusão central; identificação infantil não exclui adulto homônimo por UUID. Exclusões automáticas e humanas existentes continuam valendo. O operador de importação não ganha leitura do texto por importar.

Todas as consultas precisam compor o gate de revisão com ACL central e exclusões atuais antes de qualquer projeção; não basta filtrar na interface. Leituras/escritas/replays administrativos revalidam autorização original até o efeito/retorno. Auditoria privada registra operador real, propósito, caso e decisão de acesso; nunca denomina o importador denunciante. Conclusão da revisão não altera a decisão de julho nem avisa o solicitante histórico.

## Protocolo operacional até destinação conferida

1. Root aprova schema privado, governança dos revisores e retenção; reserva DDL oficial. Nenhuma rotina pública aceita importação.
2. Exportador interno autorizado lê somente esses registros sob transação read-only e gera manifesto privado canônico, sem textos nos logs. Quantidade2é observação inicial, não premissa que autoriza ignorar divergência posterior.
3. Importar cada origem independentemente; transação destino produz recibo estável. Em erro/timeout, consultar exatamente a chave/digest e retomar, sem duplicar. Falha de um item não confirma o lote.
4. Conferir todos os digests/recibos contra nova leitura consistente da origem e total do manifesto. Alteração concorrente da origem aborta sua conferência; não anotar sucesso sobre snapshot diferente. Zero em staging é controle válido, não requer caso fictício.
5. Registrar destinação protegida explícita de cada origem. Não apagar/redigir original automaticamente; retenção/anonimização é decisão separada aprovada, inclusive cópias e legal hold. Um caso selado com evidência/ACL/recibo conferidos já tem destino protegido, mas sua revisão de impedimentos continua pendente e visível à governança apropriada.
6. Antes do corte, conferir que nenhum leitor comum ou Study recupera original/contagem e que os2casos têm destino verificado. O hold das rotas antigas permanece mesmo após importação; usuários autorizados usam exclusivamente o canal protegido com autorização por caso. Não remover o hold por existir recibo não conferido.

## Mudanças mínimas a implementar depois da aprovação

Helpdesk: enum/constraint do solicitante histórico, evidência+recibo de importação e gate/mandatos por caso; porta e serviço internos exclusivos, ACL central em todas as consultas/ações; projeção administrativa protegida mínima para revisão, sem reutilizar corpo de intake público. Hub: exportador factual autenticado e leitura de conferência, sem voltar a expor `/admin/reports`. Gateway/BFF: somente rotas protegidas explícitas, telemetria protegida e nenhum corpo sensível em logs. Não exige mudar a política do intake infantil/adulto atual.

Provas necessárias: duas origens resolved sem bindings produzem dois casos/recibos e nenhuma identidade; retry/timeout não duplica; digest divergente conflita; falha de ACL/receipt reverte tudo; acusado potencial/Admin não lê nem por busca/contagem/IA/export; concessão própria negada; revisão independente habilitada com prazo/versão e exclusões revalidados; childUUID=adultUUID não classifica/exclui por inferência; zero tickets/mensagens/outbox de e-mail/notificações/IA além da casca operacional prevista; decisão histórica imutável; corte falha com um recibo faltante ou origem alterada.
