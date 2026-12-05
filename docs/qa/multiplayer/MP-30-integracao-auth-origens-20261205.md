# Auth P1-02: origens nas fixtures da integração Multiplayer

Estado: correção de fixtures qualificada; não encerra nenhuma MP.

O CI canônico 47474445831, na fonte 343f97f7bc9735712715b95dc893880bff44828b, encontrou dez falhas em cenários positivos de Auth/P1-02. As fixtures gravavam matrículas pagas diretamente ou concessões manuais sem a origem exigida pelos leitores atuais. A produção recusou corretamente esses dados. Nenhum guard de acesso foi afrouxado.

As compras agora passam pelo escritor financeiro real, com oferta original controlada, contratos, auditoria, origem e projeção. Concessões manuais passam pelo escritor independente; a revogação passa pela ação de Admin com sua unidade de trabalho. O responsável financeiro, o perfil e os responsáveis distintos dos cenários foram preservados. O caso finito do Hub usa uma compra original de um dia com o mesmo instante final verificado.

As fronteiras de Catálogo e pagamento são controladas nas fixtures. Isto não comprova pagamento Efí nem autenticação HTTP do Admin. Auth, Members e Hub dos cenários continuam reais, com PostgreSQL 16 descartável do runner, sem banco compartilhado.

## Verificação

- [Tipos completos de Auth e Members e formatação global](https://github.com/informach/sistema-zero/actions/runs/47485064195): sucesso do job de tipos. O SQL dessa primeira tentativa recusou o nome do banco antes de executar testes. O guard foi preservado.
- [Aceite SQL final](https://github.com/informach/sistema-zero/actions/runs/47485548205), fonte `7bdbb8dec9b88ea5af58f3199e98831018fc649c`: 22 arquivos isolados, 41 testes, 495 asserções, 0 falhas e 0 omissões.
- Os sete blobs alterados foram comparados byte a byte com a fonte qualificada antes do commit.

A suíte canônica anterior continua registrada como reprovada/cancelada. Esta qualificação não a transforma em verde. A integração completa ainda exige uma execução nova.
