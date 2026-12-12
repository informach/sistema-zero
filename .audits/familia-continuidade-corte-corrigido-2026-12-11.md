# Continuidade e correções do marco financeiro

As regressões de `ab058c1d63`, executadas no PostgreSQL remoto pelo job
`150454296600` do workflow `48919312711`, reproduziram dois erros: o corte
continuava no dia 40 após uma correção para o dia 10 ou para o dia 80.
O fluxo de licença corrente já consultava o Auth; a projeção de continuidade
ainda usava `family_dependent_until` da alocação ativa como autoridade.

A projeção SQL passa a receber o snapshot financeiro preparado fora da
transação. Alocações ativas exigem o mesmo perfil, família e versão pelo menos
igual ao piso observado no banco. A data atual determina o término do trecho.
Ausência ou desconhecimento não libera continuidade pela data armazenada.
Alocações encerradas mantêm seu término registrado, sem reabertura histórica.
Fontes independentes mantêm sua natureza e não passam a exigir fatos de idade.

O worker faz descoberta limitada de perfis por datas armazenadas, que apenas
selecionam o lote. A transação de descoberta termina antes do RPC Auth. Um único
snapshot atende o lote, seguido por nova leitura SQL. A reconciliação de idade
já precede a continuidade em cada ciclo. Cada candidato recebe uma autorização
nominal com a janela original e o trecho exato; a emissão reconfere o trecho
sob a trava da fonte e usa o orçamento original antes do SQL e após o commit.
Não há RPC por candidato ou durante uma transação comercial.

Provas locais leves: política de continuidade, licença financeira e início
original passaram em 22 testes/62 asserções. A autorização nominal passou em
dois testes adicionais, incluindo relógio civil congelado com prazo físico
expirado. SQL e tipos desta alteração ainda precisam da qualificação remota.

Continuação obrigatória antes de promover: alimentar os mesmos fatos nas
demonstrações adultas, avisos e coleta privada; conferir recibos já emitidos
antes de uma correção posterior do nascimento (identidade e vigência dos
direitos derivados); medir descoberta e projeção com volume e verificar
progresso dos lotes com dados desconhecidos. Esta alteração isolada não encerra
o item F08 nem a revisão integral.

O teste nativo de demonstração em `c17e912344`, job `150460719876`, falhou
nos dois casos já na abertura (403): a verificação comercial externa conhecia
a base familiar, mas a persistência nativa não recebia seus fatos financeiros.
As outras provas SQL desse job, incluindo a nova limpeza da fila de idade,
passaram. A cadeia completa continuou vermelha pelas duas regressões novas.

O leitor de dependência da demonstração agora inventaria seus perfis nativos
em uma transação de leitura fechada. Consulta apenas os perfis com alocação
financeira ativa, em lotes Auth de até 100, sob o mesmo relógio físico do
responsável. Todos os RPCs terminam antes da próxima transação, inclusive em
falha parcial. A abertura, associação de outro contexto, leitura, emissão de
chave e commit recebem o mesmo snapshot. Não há cache por conta, perfil ou aba.
O SQL de cobertura também lê os perfis em lotes, filtrados pela biblioteca.

Os prazos apresentados pela demonstração usam o período comercial, separado
do prazo de execução de dois segundos. A prova com correção para o dia 80
exige esse dia como limite de leitura/edição; a correção para o dia 10 exige
consulta até o dia 100 e edição já encerrada no dia 50. A janela física
continua limitando toda a operação. Os fluxos de avisos e GC ainda precisam
receber o leitor preparado, e os casos de recibo anterior à correção continuam
em aberto antes de qualquer promoção.

O job Members `150463358302` de `6a14559b7c` passou, incluindo abertura nativa
pela nova base familiar e os dois sentidos de correção. A rodada ainda estava
concluindo tipos na última leitura; não é prova de deploy dessa branch.

Avisos e limpeza agora preparam os fatos antes de entrar nas transações de
owner/quota/fontes. A limpeza mantém a trava que impede alterações das fontes
durante a decisão destrutiva e verifica o prazo após o commit. O relógio local
duplicado da manutenção foi substituído pelo Core. A nova prova de aviso/GC
usa a fila real de Messaging do harness e um evento de entrega declarado;
exige preservar a demonstração com Auth indisponível e após uma correção de
nascimento que invalida o prazo do aviso anterior. Esses fluxos adicionais
ainda precisam da rodada SQL remota com as suítes de aviso e objetos privados.
