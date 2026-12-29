# Fonte privada do propósito confirmado de remoção adulta

O Auth expõe `POST /auth/internal/adult-removal-purpose` com DI real e leitura
somente do ledger de confirmação. Não confirma pedidos, bloqueia usuários ou
executa purgas por essa rota. A confirmação continua preparada sem composição
operacional; a P1-02 e o protocolo V2 completo permanecem abertos.

O pedido contém apenas purpose literal, operationId e alvo discriminado
adult_account. Recusa ator, SID, papel, prova, allowDeleted, accepted e lista de
perfis. Exige token interno configurado, rejeita Bearer e x-auth e usa no-store.
Não há rota Gateway ou interface de navegador para esse protocolo.

A consulta RR readonly seleciona a tupla operação/alvo e usa o validador do
registro real: comando, requesthash, capturehash, purposehash, ator, versão,
tempos e correlações da aceitação persistida. Só então projeta o recibo mínimo,
capturehash/scopehash e versão adulta cercada. Não transporta SID, justificativas,
aceitação administrativa completa, nomes, IDs de crianças, guardas, família ou
snapshot pessoal. Um caso draft não vira propósito confirmado.

Operação ausente ou pertencente a outro alvo retorna confirmation null. Corrupção,
timeout ou falha da dependência retornam indisponibilidade503, nunca ausência.
O hash canônico vincula request e fatos. A janela começa antes da transação e
vence no máximo dois segundos depois desse início; checkedAt registra o instante
de projeção, sem renovar validUntil após consultas. Há timeout SQL e guard final.

A confirmação é histórica e durável. O leitor não reutiliza a SID antiga nem
exige que o operador ou o alvo ainda tenham login. A confirmação permanece
verificável após ausência das contas e expurgo do payload do caso; nenhuma data
de aprovação ou retenção é renovada. A fonte não materializa conta, perfil,
operação, cadastro ou licença durante leitura.

Members tem port, capture de fatos e gateway preparados, sem DI. O transporte
envia apenas o pedido e token privado, aborta no prazo, valida schema/request/
hash/janela/clock, congela os metadados e falha fechado. Ausência factual continua
null. O consumidor futuro precisa do próprio trabalho durável vinculado à
operação/purposehash e da política explícita de namespace adulto; não pode usar
o fato para apagar um perfil de mesmo UUID, adotar outra operação ou conceder
direitos comerciais. Não há worker ou purga ativados por este componente.

Antes da composição do consumidor, confirmar o produtor realmente implantado.
Leitura Railway durante esta unidade ainda mostra Auth d560c24, deployment
97526526-0a96-4d5f-b99e-3bbadbccbf6f SUCCESS, de01/12/2026 12:56UTC. Esse SHA não
contém esta fonte nem a confirmação0046. Não houve deploy manual ou bypass do
CI. Componente preparado em código não comprova endpoint disponível no ambiente.

Provas locais: seis novos SQL/39, regressão Auth252/1.306; HTTP140/563 inclui
registro no servidor e teste positivo com confirmação/repositório reais. Core e
gateway novos8/42; regressão de cinco arquivos20/104. Casos incluem tuple/alvo
trocados, draft, ausência, corrupção, clock/projeção, timeout PostgreSQL real,
contas fisicamente removidas somente na fixture e payload expurgado. Metadados
e hashes originais permanecem, sem efeitos de leitura. Review independente limpo;
Biome18 arquivos/diff. Nenhum DDL, migration ou schema de persistência mudou.

O check de tipos cac575502/run46689347432 apontou apenas a expectativa de teste
que espalhava before.account nullable (TS2769). Guard explícito before/after
account presente mantém a asserção completa, sem cast/non-null assertion. Foco
SQL1/13 verde; review035 aguarda confirmação estática do novoSHA. SQL46689346978
e interfaces46689346959 passaram; aprendizagem e financeiro também, interfaces
de tipos ainda em execução na consulta. A nova entrega exige seus próprios checks.

P1-02,021001, purgas Members/Hub, fechamento físico Auth, acesso público/UX,
consumidores e corte conjunto continuam abertos, assim como o gate do journal
Members. Nenhuma operação em produção, confirmação real ou remoção de cliente.
