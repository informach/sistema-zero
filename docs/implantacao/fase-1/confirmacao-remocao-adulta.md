# Confirmação e cerca Auth da remoção adulta

Este componente preparado da P1-02 registra um propósito de remoção exclusivo
da conta adulta. Ainda não está composto em serviço, rota, Gateway ou worker.
O corte dos consumidores, os recibos Members/Hub, a regularização financeira e a
finalização física são dependências seguintes. Um teste que apaga um usuário no
banco descartável não representa a execução operacional V2.

`DrizzleAdultRemovalOperationRepository.confirm` exige comando estrito com
operationId, caseId, alvo explicitamente adulto, hashes observados de captura e
escopo e justificativa. O operador deve ser o autor do caso, com sessão própria
regular e papel superadmin atuais. Não aceita prova, papel alegado, aprovação de
corte ou allowDeleted do navegador. Contas operacionais e o próprio autor são
protegidos. Não existe ligação com permissões institucionais.

O caso precisa estar draft, com payload retido e vigente. A conta deve existir,
com versão/criação/papel e fatos integrais iguais aos capturados. Nova remoção
legada, mudança nos fatos, caso cancelado, payload expurgado, TTL ou versão
máxima impedem a confirmação. O SQL integral compartilha o inventário existente;
não concatena páginas e não usa perfis a preservar como alvos de exclusão.

Locks em ordem: contas/usuários, SID próprio, nonce da operação e caso. Escritas
READ COMMITTED observam o commit anterior após espera. A janela inteira é o
mínimo entre dois segundos, expiração da SID e TTL do caso; inclui redução do
statement_timeout e guard depois do último efeito. O achado de TTL vencendo
após UPDATE foi reproduzido RED0/1 e corrigido GREEN1/4 com rollback integral.

Na mesma transação, a confirmação persiste operação imutável, marca o caso
confirmed e bloqueia o usuário adulto com version++. Não altera perfil, origem,
guarda, custódia, família financeira, consentimentos, licença, conteúdo ou
aparelho de família. O principal financeiro continua sendo relação explícita;
não promove outro guardião. O fechamento físico terá de regularizar essa FK.

O ledger é único por operação, caso e alvo. Não possui FK de usuário e sobrevive
à ausência dele; a FK curta do caso impede apagar o registro de auditoria.
Metadados copiam somente o record auditável da captura, hashes e aceitação real,
sem duplicar o snapshot pessoal completo. O payload do caso mantém o TTL720h e
pode ser expurgado sem invalidar a idempotência. O leitor valida canonização,
hashes, ator/alvo/caso, versão e tempos; corrupção retorna503. O recibo mínimo
omite justificativa, SID, aceitação e snapshot.

O nonce vincula autorUID e comando completo. Repetir operação igual devolve o
recibo antes de consultar novamente alvo/TTL; outra SID própria válida permite
retomar. Alterar autor/comando conflita. Um ACK não renova TTL, restaura payload,
reabre caso ou repete bloqueio. Caso confirmado não pode ser cancelado nem
capturado novamente por outra chave. A leitura do caso confere separadamente a
operação correspondente, sob seu rowlock ou snapshot RR readonly.

`activeAccountPredicate`, `assertAccountNotDeleting` e o guard da cascata legada
reconhecem o ledger como cerca adulta terminal. Restaurar status diretamente na
fixture não remove a cerca. A emissão com persistência de refresh agora adquire
o mesmo advisory de conta e users row SHARE, relê estado/cercas/recibo terminal
antes de qualquer INSERT e retorna false ao emissor existente quando recusada.
Isso fecha a corrida de aggregate lido antes do bloqueio: RED0/1→GREEN1/4, sem
novas famílias/tokens. SQL errors propagam; formatos, TTL e contextos de sessão
não mudam. A prova cobre emissão com refresh; emissores access-only e os demais
consumidores seguem sujeitos à qualificação integrada da etapa.

Migration0046 gerada oficialmente cria apenas adult_removal_operations e seus
índices/FK/checks e amplia somente o check de estado de adult_removal_cases.
Comparação dos snapshots confirmou uma tabela nova, uma constraint anterior
alterada e lineage correto. Auth<=0045 e Members<=0197 não foram reescritos.
Nenhum índice novo em tabela publicada. O setup de SQL ganhou30s somente para
instalar todas as migrations em banco novo; janelas do produto continuam<=2s.

Verificações: SQL246/1.267, incluindo14 novos/79; HTTP139/556 e Core12/62,
incluindo quatro novos/18. Cobrem confirmação/replay/cancelamento concorrentes,
mudança de guardaA, proteção de alvo, TTL/expurgo, nonce, sessão atual, overflow,
rollback, corrupção, timeout PostgreSQL real e retomada. No caso de UUID adulto
igual ao perfil, JWT antigoA é negado mesmo após status restaurado na fixture;
B entra com JWT real no mesmo aparelho registradoA, mantém perfil/origem e
estudo. Revisão independente encontrou o limiteTTL, corrigido e revalidado;
delta de credenciais revisado sem novo achado.

A entrega anterior acc4f863e passou as quatro lanes de tipos46684401683,
SQL46684401044, interfaces46684400778 e SSH46684400838. Review033 resolvida por
essa evidência. Esta confirmação preparada precisa dos seus próprios checks.
Em cac575502, SQL46689346978/interfaces46689346959 e tipos aprendizagem/financeiro
passaram. Tipos identidade46689347432 falharam somente no teste com spread de
account nullable: guard explícito aplicado sem cast (focoSQL1/13), review035
pendente do novo check. A fonte privada seguinte está descrita em
[fonte-proposito-remocao-adulta.md](fonte-proposito-remocao-adulta.md).
P1-02,021001, V2 operacional, consumidores, UX, corte e gate do journal Members
continuam abertos. Nenhuma confirmação real, purga ou operação em produção.
