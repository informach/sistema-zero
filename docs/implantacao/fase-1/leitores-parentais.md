# P1-02 — leitores e sessões de perfil

Este bloco prepara o Auth. O diretório e a experiência parental ainda precisam integração; não confundir a prova do produtor com o fechamento da etapa.

## Sessão genérica anterior ao Kids

GetOwnProfileService, SelectProfileService e RefreshService usam canUseLegacySession para o ramo sem contexto Kids. A ponte exige perfil ativo/pronto, custódia NULL, nenhuma relação de guardião no histórico e conta atual utilizável, sem intenção de remoção. belongsTo continua sendo dado de propriedade; não substitui guarda canônica.

Depois da migração, a sessão genérica não pode manter ou recuperar autoridade por ser do comprador. O estudo usa o grant e a sessão Kids atuais, inclusive com acompanhante que não paga. Recusar uma sessão anterior não apaga o perfil, seus projetos, o vínculo financeiro nem o acesso do guardião que continua autorizado.

A área atual dos pais já usa Study e kids.parent; a seleção antiga é recusada para sessões Kids. Este bloco não modifica listReadonly/GETprofiles nem o layout parental. A nova gestão canônica e seu diretório precisam ser integrados antes da ativação das famílias. A autorização global dos recursos pelo consumidor de AccessIdentity e os demais leitores/edições/arquivamento continuam abertos; a verificação criptográfica isolada não constitui autorização de conteúdo.

## Diretório privado do responsável

FamilyRepository.listGuardedProfiles recebe VerifiedActor completo. Não aceita somente um userId financeiro. readForParent usa transação readonly/repeatable-read, revalida o SID parental e a conta e verifica o menor prazo entre dois segundos, SID, guardas e provas até o retorno. Inclui também a linha de paginação para não devolver cursor baseado em autoridade já vencida.

Uma expiração faz a leitura inteira falhar com FAMILY_AUTHORITY_UNAVAILABLE/503, sem nomes ou cursor parcial. SID já revogado gera401. Os prazos internos são removidos antes de validar GuardedProfilePageSchema. Perfil em recuperação permanece visível para responsável atual regularizar; isso não permite estudo durante a recuperação.

## Provas e trabalho restante

RED0/3 e GREEN3/15 demonstram os três caminhos genéricos após retirada da guarda; a criança e o acesso do outro responsável ficam preservados. RED0/1 e GREEN6/11 demonstram SID retirado e expiração durante o diretório. Regressão SQL completa140/614, HTTP73/306 e unit7/22. Reviews-007 registra as correções e a revisão independente. Tipos e SQL remotos deste novo bloco ainda precisam qualificação.

Os [comandos parentais](comandos-parentais.md) agora levam SID e autenticação atuais até o efeito transacional, com rollback se a autoridade vencer durante o SQL. O diretório administrativo de famílias também passou a usar VerifiedActor e a janela de leitura atual. Integrar BFF, diretórios, capacidades e telas, mantendo a identidade visual dos pais, continua pendente. Admissão por fontes, aferição, remoção adulta V2 e revisão final continuam na P1-02.
