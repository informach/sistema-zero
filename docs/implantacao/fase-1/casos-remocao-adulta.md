# Casos de remoção adulta: captura, leitura e cancelamento

Este componente da P1-02 registra a análise administrativa. Um caso `draft` ou
`cancelled` não autoriza remover uma conta. A execução V2, a confirmação, as
purgas nos outros serviços e o corte dos consumidores continuam pendentes.

O Auth compõe o serviço e as três rotas privadas
`/auth/internal/adult-removal-cases/{capture,read,cancel}`. Exigem token interno
configurado e recusam Bearer e cabeçalhos de identidade do navegador; respostas
usam `private, no-store`. Cada operação confere no banco uma sessão regular
própria de superadmin, papel/status/senha/remoção/revogação e validade atuais.
Uma aceitação administrativa registrada pelo servidor dura no máximo dois
segundos e respeita a expiração da sessão; não é prova enviada pelo navegador.

A captura exige UUID, alvo explicitamente adulto, versão, criação em UTC com
seis casas e justificativa. Recusa o próprio operador, admin/superadmin, conta
ausente, versão/criação divergentes e remoção legada preparada ou concluída.
O inventário integral é uma única instrução SQL: conta, perfis a preservar por
origem ou histórico de guarda, guardas do adulto, famílias financeiras inclusive
fechadas, memberships e vínculos explicitamente de conta. Não há teto de200 nem
concatenação de páginas de instantes diferentes. Perfis e contas com UUID igual
continuam distintos; a seleção de preservação nunca vira predicado de purga.

As escritas usam READ COMMITTED, locks de contas/usuários em ordem, SID próprio
e caso/nonce. Isso permite observar o commit anterior depois da espera. O
snapshot completo mantém consistência por ser uma consulta única e a autoridade
fica bloqueada até o fim. A leitura usa REPEATABLE READ readonly. Prazo e timeout
SQL são conferidos até depois do efeito; vencimento desfaz a transação.

Nonce combina UUID, autor e comando completo. Reenvio idêntico devolve o recibo
histórico, inclusive depois de cancelamento, expiração, expurgo ou ausência do
alvo; não consulta novamente o alvo, renova prazo ou recria identidade. Uma nova
sessão própria válida do mesmo autor pode retomar; outro autor/comando conflita.
Somente o autor cancela com hash de escopo e justificativa. Cancelamento igual
repete o recibo; conteúdo diferente conflita e nenhum caso é reaberto.

O snapshot fica retido por720 horas absolutas. Metadados, contagens, hashes e
aceitação ficam separados do payload para conservar idempotência. A manutenção
interna `purgeExpired` seleciona até200 registros com `FOR UPDATE SKIP LOCKED`,
apaga apenas payload expirado e registra operação/motivo/data. Não foi exposta
rota de expurgo nem criado cron. O recibo distingue retained/expired/purged e
omite SID, prova, justificativa e snapshot. Constraints rejeitam JSON null,
motivo SQL NULL e retenção incompatível. O leitor verifica hashes, correlações,
contagens e precisão temporal; corrupção retorna indisponibilidade503.

Migration oficial Auth0045 cria somente `adult_removal_cases` com seus índices
e constraints. O snapshot0044→0045 confirmou uma tabela nova, nenhuma tabela
anterior alterada e encadeamento correto. Nenhum FK de identidade; nenhum DDL
anterior publicado foi reescrito. O SQL de projeção compartilhado preserva o
preflight paginado e seus hashes v1. Não há alteração em usuário, guarda,
família, sessão, custódia, licença, perfis ou finalidade de execução.

Provas: concorrência idêntica RED23505→GREEN1/3; SQL novo14/89 e regressão Auth
232/1.188, HTTP139/556 e Core8/44. Cobrem201 perfis, microssegundos, UUID igual,
nenhuma mutação lateral, nonce/autor, sessão especial/revogada, proteção de alvo,
legado, cancelamento, retomada com nova SID, TTL/expurgo sem ressurreição, timeout
PostgreSQL real, rollback após INSERT, corrupção e SKIP LOCKED com rowlock real.
Revisão independente inicial e delta sem achados; não qualificam execução V2.

O check de tipos do preflight publicado em fde59f23 falhou no teste HTTP
(run46673751480): resposta JSON unknown e union de headers com undefined. Ambos
foram corrigidos por validação Core e anotação explícita, sem casts; qualificação
estática foi confirmada nas quatro lanes46684401683/acc4f863e. Também passaram
SQL46684401044/interfaces46684400778/SSH46684400838. Review033 resolvida.
SQL46673751442 e interfaces46673751268 passaram na entrega anterior.
O CI global e334/run46669436899 falhou em quatro jobs ao instalar navegadores por
falha de rede/apt; não houve deploy desse run. Logs foram preservados, sem
cancelar runs nem dispensar o gate. Esta entrega exige seus próprios checks.

Confirmação/cerca Auth preparada depois deste bloco está descrita em
[confirmacao-remocao-adulta.md](confirmacao-remocao-adulta.md), sem composição
operacional. P1-02,021001, UX, consumidores, execução V2, corte conjunto e gate
do journal Members continuam abertos. Nenhuma operação em produção foi feita.
