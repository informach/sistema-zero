# F08 — sinalização durável de mudanças de nascimento (em andamento)

Não implantado. Esta etapa implementa somente o produtor Auth; consumidor Members
e agendamento prioritário permanecem no desenho fila-dob. Não fecha F08.

O gravador real persistProfileDetails insere/coalesce a dica na mesma transação
quando ageVersion muda em custódia family_account. O registro contém UUID/versão,
instante e lease operacional; não contém nascimento, nome ou permissão. A maior
versão invalida a lease anterior. Não há envio HTTP dentro da transação.

Endpoints privados e estritos de claim/ACK exigem o token interno e consumer=members,
recusam cabeçalhos de identidade de navegador e retornam private,no-store. Claims
concorrentes usam SKIP LOCKED e nonce com lease5min; ACK compara perfil, versão,
nonce e prazo. O contador2s civil/monotônico limita transporte/SQL/COMMIT; a lease
de trabalho nunca é autorização financeira. Perda de claim recupera pelo prazo;
ACK antigo não pode apagar revisão nova. Perfis excluídos não apagam dicas por FK.

Migrations: Auth0072_family_dependency_changes gerada oficialmente, não aplicada.
SQL SHA256:0ac009dc194930c24f6fef2ada6eb415a597072e5f34b489591e33694ea7e6ef;
when1797031931602, prevId confere0071, sem placeholdersDDL. Auth0071 continua com
hashc9bdc2... da regeneração qualificada; Members0327 mantém hash0ae988... .

Protocolos Core:2 testes11 asserções passaram localmente. Novos SQL usam perfil,
gravador DOB, transação, roteamento privado e banco Auth reais: atomicidade/rollback,
coalescência, claims concorrentes, ACK velho, recuperação e timeout físico com
pg_sleep. Ainda não executados na nuvem. Não apresentar esses testes como prova
do consumidor Members ou do evento completo até a reconciliação.

Os dois gravadores DOB institucionais identificados operam apenas perfis
institutional_provisional com familyIdNULL; não são dependentes financeiros.
Revisar esse limite e todos os demais caminhos de alteração antes de concluir.
Continuar com a persistência Members antesACK, consumo com CAS e prioridade sem
perder revisões novas. Medir o plano de consulta com volume representativo na nuvem.
