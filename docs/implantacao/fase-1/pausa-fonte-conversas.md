# Pausa durável da fonte antiga de recados

A P1-02 permanece em implementação. O controle de pausa está preparado sem DI
ou rota de comando; nenhum freeze operacional foi executado. A instalação das
migrations mantém o modo `legacy` e as gravações antigas liberadas. Backup,
importador, reconciliação, remoção V2 e corte completo continuam obrigatórios.

A migration gerada `0193_past_santa_claus` cria somente operações e o controle
singleton da fonte. A custom `0194_conversation_source_drain`, criada pelo CLI,
inicializa o controle `legacy/0/null` e instala a função e três triggers. Não
edita dados históricos nem índices ativos. Schema SQL/snapshots/journal gerados
não foram escritos à mão; somente o arquivo custom foi preenchido conforme o
workflow de migrations do projeto.

Cada INSERT, UPDATE, DELETE ou TRUNCATE das tabelas antigas de conversas,
mensagens e leituras staff passa por uma trigger BEFORE STATEMENT. Ela obtém uma
trava compartilhada retida até o fim da transação e confere a linha obrigatória
de controle. Isso cobre também SQL direto e efeitos de chaves estrangeiras.
Leituras comuns continuam disponíveis e não alteram watermarks.

O comando `freeze` requer conta/SID próprios e autoridade administrativa atual
para manage. O serviço captura pedido e comando antes da rede Auth. O repositório
confere também a cerca local, obtém a trava exclusiva no mesmo recurso e aguarda
escritores em andamento. Confere versão esperada, grava a operação com a prova
real e atualiza o controle para `frozen` na mesma transação. O prazo e o timeout
continuam válidos durante a espera e até o commit. Falha desfaz operação e estado.

Escritores que chegarem durante a transição aguardam e, depois, recusam a fonte
pausada. A função é VOLATILE e lê o controle com FOR SHARE. Esse rowlock é
necessário para que um snapshot REPEATABLE READ anterior não use o estado antigo:
nesse caso, a escrita falha por serialização, sem modificar a fonte. A linha
inicial é atualizada; não é apagada e recriada pela operação. Controle ausente
falha fechado, sem presumir que o legado está liberado.

A ordem atual conserva contas antes da trava global. Purga e entregas em lote
já travam suas contas antes de tocar a fonte; não devem adquirir novas contas
depois da trava global. O futuro importador seguirá essa ordem e manterá uma
trava compartilhada enquanto conferir o modo e a versão frozen e copiar o item.

O nonce exige o comando completo e o mesmo operador. Nova sessão pode repetir
a operação aceita, mantendo o recibo e o SID original no ledger. O recibo não
expõe SID e descreve o efeito histórico, sem reinterpretá-lo como estado atual
após uma transição futura. Uma FK composta liga modo/versão/operação do controle
à mesma operação, impedindo cabeças parciais.

Os escritores reais traduzem os erros específicos em indisponibilidade503.
O envio em lote relança a pausa antes de marcar destinatário como failed; sua
transação mantém pending para retomada. A purga antiga reverte inteira, inclusive
a cerca e exclusões anteriores na transação. Não há descarte de mensagens,
duplicação para dois writers ou fallback que contorne a pausa.

Esta unidade implementa somente `legacy→frozen`. Reabrir o writer antigo depois
de importar dados exige uma migração reversa explícita; ativação canônica depende
da reconciliação e dos consumidores novos, inclusive a remoção V2. Nenhuma dessas
transições deve ser inferida pela publicação das migrations ou pelo recibo de pause.

Verificação:195 testes SQL/938 asserções; nove cenários novos/51 asserções,
incluindo upgrade populado192→194 com conteúdo, origem NULL, microssegundos e
índices preservados. Remover temporariamente FOR SHARE da custom inédita fez o
teste de snapshot antigo falhar0/1; restauração confirmada com foco9/51 verde.
Serviço2/9; regressão de três serviços e journal10/32. Fixtures de reset integral
qualificadas em bancos próprios: purga1/23 e Jornada1/1. O reset restaura a linha
inicial somente na fixture, sem reparo de runtime. Snapshot192→193 adiciona duas
tabelas sem alterar existentes;193→194 conserva a estrutura gerada. Revisão
independente sem novos achados, inclusive no delta final do upgrade.

O commit anterior f0568dab7 passou tipos46630238455, SQL46630238499 e diagnóstico
SSH46630238775 no GitHub; CI global ainda pendente na conferência. Isso não
confirma implantação do produtor histórico Auth nem autoriza o gate produtivo
do journal Members. O novo commit ainda depende de suas verificações remotas.

Referências PostgreSQL16: [travas transacionais](https://www.postgresql.org/docs/16/functions-admin.html#FUNCTIONS-ADVISORY-LOCKS),
[triggers por instrução](https://www.postgresql.org/docs/16/sql-createtrigger.html)
e [visibilidade de funções](https://www.postgresql.org/docs/16/xfunc-volatility.html).
