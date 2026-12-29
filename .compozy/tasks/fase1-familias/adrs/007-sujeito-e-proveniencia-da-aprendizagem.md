# ADR007 — sujeito de aprendizagem e proveniência de armazenamento

Escopo P1-02, antes de ativar famílias. A separação de identidade não ativa a
decisão comercial por recurso da P1-03. Esta ADR registra a direção da integração;
somente o contrato Core e o produtor Auth estão implementados neste bloco.

## Problema comprovado

LearningOwner contém userId/accountId. Study emite pfl.accountId com o guardião
que autorizou o aparelho. LearningService usa esse accountId para consultar
acesso e encaminha o mesmo valor à persistência. Locks e algumas purgas tratam
account_id como proprietário. Outro guardião pode, assim, aparecer como criador;
remover o login histórico pode bloquear a criança preservada.

Não substituir resolveAccountId globalmente: o mesmo valor também aparece em
créditos, cobrança e auditoria. Não inferir adulto versus criança pela igualdade
dos UUIDs. Não inventar uma conta para a criança nem mudar seus IDs para driblar
uma cerca de exclusão.

## Contratos e fonte de verdade

Core publica LearningSubject discriminado: adult_account/accountId ou
learner_profile/profileId. LearningStorageIdentity acrescenta proveniência
histórica ao perfil infantil. Família, guardião, custódia e licença não compõem
a chave permanente: podem mudar sem transferir autoria.

O Auth produz o snapshot a partir do pedido original de criação e do registro
histórico preservado do perfil. Divergência entre ambos é indisponibilidade,
nunca substituição pelo delegador atual. O produtor de estudo reutiliza SID,
StudyGrant, aparelho, guarda, custódia e admissão atuais. Resposta resolvida tem
versão/janela até2s; negativa não carrega proveniência. Identidade não comprova
licença, pagamento, consentimento ou autorização parental para outra finalidade.

Separar nos consumidores sujeito/storage, VerifiedActor e contexto financeiro.
Resolver uma vez na borda Members e conservar a janela até efeitos que dependem
da conferência. Processos internos precisam do sujeito durável próprio; coorte
não é autorização. A coorte Auth não pode perder a criança pela ausência do
criador nem transformar accountUserId em elegibilidade financeira.

## Inventário antes de alterar armazenamento

Metadados de69 tabelas estão em learning-storage-schema-inventory.json, com blob
de origem. Não são uma inspeção de dados. O preflight separado de01:36UTC,
01/12/2026, leu somente contagens: produção tem0 preferências e3 criações adultas/
86 infantis; staging5 preferências e47/507 criações. Nenhum UUID compartilhado
foi observado em profiles, mas o contrato e as provas devem suportar esse caso.

| Área | Separação existente | Diretriz |
|---|---|---|
| Gamificação, avatar e quarto | userId+audience | Preservar chaves e exigir público correto em leitores, writers e purga. |
| Criações e R2 | audience; prefixo adulto próprio | Não renomear blobs por troca de responsável nem apagar prefixo infantil como parte da conta. |
| Progresso de parte/bloco | sujeito+aula/bloco | Usar público do conteúdo obrigatório para delimitar escopo adulto/infantil. |
| Jornada Kids | tabela própria por perfil | Snapshot histórico não é elegibilidade financeira nem cerca do login. |
| Preferências | userId único | Corrigir separação física; produção vazia permite substituição limpa, sem adaptador para dados de teste. Confirmar novamente antes de migrar. |
| Conversas | audience, mas contexto/UNIQUE atuais insuficientes | Corrigir a chave de contexto; não limitar a mudança ao DTO. |

Não criar outro UUID/storageId generalizado: primeiro aproveitar namespaces
reais. Se uma área demonstrar necessidade de chave física própria, registrá-la
como storageId com vínculo explícito ao sujeito; não usá-la como userId,
familyId, comprador, guardião ou JWT sub.

## Integração e remoção

Converter bordas/portas/predicados comuns de aprendizagem e os caminhos derivados
de Jornada, gamificação, ferramentas, mensagens, coorte, manutenção e Hub. O
snapshot sincroniza com a purga antiga, mas a cerca infantil é do profileId; a
cerca adulta é do accountId. Cleanup usa finalidade e alvo duráveis próprios,
sem flag genérica para ignorar exclusão. Readers também precisam desse corte.

Remoção adultaV2 não usa `OR account_id = criador` para apagar dados infantis.
Encerra credenciais e relações do adulto, preservando criança, demais guardas e
fontes. Principal financeiro e guardião são relações diferentes: a FK atual de
family_accounts impede apagar o principal sem regularizar essa relação. Não
promover automaticamente outro guardião a gestor financeiro para passar na FK.
Exclusão infantil é pedido verificado separado e deixa cerca terminal contra RPC
atrasado. Recursos adultos produtivos permanecem até seus acessos legítimos.

Provas para o fechamento: A cria/B autoriza sem mudar autoria; A removido/B
continua; namespaces com UUID igual separados; remoção adulta preserva fatos e
objetos infantis; encerramento infantil impede recriação; jobs/conversas mantêm
sujeito após troca. Login A bloqueado já foi provado no produtor; remoção física,
writers, readers, transporte/consumidor e UX ainda não estão qualificados.

## Ator atual atestado pelo Auth

O protocolo privado ainda sem consumidor composto foi completado com
verifiedActor obrigatório e readonly. O produtor atual reusa SID/delegação para
derivar actorId, sessionId, kind learner, effectiveProfileId, familyId da custódia
e authorizationVersion real. Não usa a família financeira do autorizador, nem o
criador, para preencher o ator. Core correlaciona IDs/tipo/versões; negativa não
expõe o ator. A sessão exclui impersonação e desktop, fundamentando caso de
suporte null. Não criar VerifiedActor no consumidor nem um payload alternativo
para a versão antiga deste protocolo ainda em implementação.

O ator só acompanha a janela da leitura, sem substituir decisões de guarda,
consentimento e licença. Fonte comercial, pagador e proveniência continuam
separados. Renovação na mesma requisição não pode mudar a custódia silenciosamente.
FamíliaSQL46/173 confirma B com outra família financeira; Core13/17,
transporte/requisição58/112 e SQL nativo28/111 passaram. Consumidor só depois de
confirmar o produtor com esse contrato efetivamente implantado.


## Certificados existentes e tipo do sujeito

Certificados já emitidos possuem UUID público, serial e snapshots próprios. O
preflight somente leitura de01/12/2026 encontrou18 em produção e15 em staging.
Não serão substituídos nem classificados por igualdade de IDs ou catálogo atual.
0189 adiciona subject_kind nullable com CHECK; não altera índices, conteúdo dos
certificados, validação pública ou identidade dos seus emissores. NULL registra
classificação histórica pendente. Não há backfill implícito em GET ou INSERT.

Emissão nativa grava tipo e proveniência Auth na mesma transação do certificado,
com lifecycle e prazo até o fim. Consulta própria valida o tipo gravado, sem
reinterpretar o certificado depois de alterar/excluir o curso. O índice físico
(userId,courseId) existente permanece: se o slot pertence a outro namespace, a
operação é recusada e não transfere o certificado. Cursos distintos conservam
certificados independentes mesmo quando adulto/criança compartilham UUID.

A aplicação continua responsável por identidade confirmada e elegibilidade; a
porta preparada não é uma autorização de emissão pública. Os leitores públicos
preservam os certificados não classificados. Cutover e posterior NOTNULL exigem
qualificar o histórico e retirar todos os escritores legados em cada ambiente.
Nenhum apply de produção ou classificação operacional ocorreu neste recorte.

## Visão atual do progresso de curso

O leitor nativo de estudo usa as aulas publicadas em módulos ativos para o
numerador, denominador e últimas atividades. Qualifica namespace/proveniência
por bindings imutáveis em lote; não infere posse pelo catálogo nem cria bindings
em GET. As onze fontes para detectar fatos não classificados e seis fontes de
proveniência são compartilhadas com o caminho individual.

Mover uma aula entre cursos altera a composição da visão atual, conservando a
conclusão daquele aprendiz. O courseId histórico da conclusão não é atualizado.
Uma mudança de público não permite ao adulto de mesmo UUID herdar o histórico
infantil. Retirar conteúdo da grade não apaga seus fatos e os relatórios
históricos continuam separados por finalidade. O leitor não fornece licença,
não reatribui pagador e não paga recompensas. Preparado sem DI: SQL107/516 e
review independente limpo; integração e021001 permanecem pendentes.
