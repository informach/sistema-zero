# Recibos de continuidade após correção de nascimento

As duas regressões de `70d9d17e62`, job SQL `150468953716`, reproduziram o
acesso pelo recibo antigo após antecipar o corte em cinco dias ou adiá-lo em
60 dias. A fonte derivada era tratada como independente e sua identidade não
distinguia os intervalos. Corrigir só a projeção de candidatos não bastava.

A leitura agora confere o vínculo nativo entre fonte derivada, recibo, início,
concessão original e alocação. Confere sujeito, recurso, política e ações,
além da revogação de segurança. A alocação financeira ainda ativa exige fatos
Auth atuais da família e uma versão que atenda ao piso observado. O intervalo
recalculado precisa coincidir com o recibo. O término da alocação encerrada
permanece histórico e não é reaberto por uma correção posterior.

O fato conhecido da origem financeira acompanha a continuidade ativa até a
decisão final. Sua janela continua limitando a operação; o corte da antiga
vaga infantil não é reaplicado como fim da concessão de consulta/edição.
O perfil não recebe nova alocação por esse motivo e nenhuma ação de início
é admitida pela continuidade. Fontes independentes mantêm a união positiva.

A identidade do recibo passa a distinguir o intervalo. As buscas de recibos
resolvidos também comparam esse intervalo. Um término corrigido pode gerar
outro recibo sem apagar o anterior, e a leitura recusa o período superado.
Renovações continuam usando suas concessões próprias; repetir o mesmo trecho
é idempotente. A fórmula de revogação e as listas de trabalhos/ações admitidos
foram centralizadas, removendo definições e conversões de tipo repetidas.

Validação local leve: 31 testes, 89 asserções, seis arquivos. Inclui recibo
sem grafo nativo, fatos ausentes/antigos, intervalo alterado, histórico terminal
e limite do fato sem recriar uma vaga. Biome e diff passaram. A qualificação
SQL e de tipos desta alteração ainda precisa concluir; não foi implantada.

O job `150471927489` de `938584b2d3` passou nos dois novos casos de recibo
posterior à correção. Encontrou uma fixture antiga que avaliava datas de 30/90
dias enquanto lia fatos financeiros com o relógio ainda parado no dia 10.
Com a origem financeira agora vinculada à janela curta do Auth, essa avaliação
deve ser recusada. A fixture passa a ler cada limite com o relógio da própria
data; as expectativas e os prazos do produto permanecem.

O CI completo de `946d3b023d`, job `150468732069`, apontou também a fila de
idade ausente do plano de junção. Ela permanece com o perfil de origem: seus
números de versão são específicos daquele perfil Auth e não podem ser
transferidos ao destino como autoridade. O teste integral do plano e da
cobertura de exclusão passou localmente em 130 testes/500 asserções.
