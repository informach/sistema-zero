# MP-13: projeção na transação do recibo financeiro

Data: 30/11/2026. Estado: **checkpoint local; MP-13 permanece aberto**. Nenhum push, deploy ou dado de produção.

`projectStudioHosting` recebe a transação real de Members. Atualiza a projeção, a época de direitos e a outbox sem abrir conexão ou transação independente. O repositório existente mantém sua API e chama essa mesma operação em uma transação própria quando usado isoladamente. A extração preserva o cálculo, os locks, a fence de exclusão e a versão da política.

O consumidor financeiro recebe `scope.hosting.project(binding)`. Essa operação usa a mesma transação e o relógio confiável da inbox, confere a conta do vínculo e recusa tentar projetar outra conta. O callback pode aplicar a concessão preparada e projetar direitos antes de concluir seu recibo. Falha posterior reverte o conjunto; não deixa acesso concedido com época ou recibo ausentes.

## Evidência

- PostgreSQL e HTTP reais em ambiente descartável: **40 testes passaram, zero falhas**, 240 asserções, seis arquivos. Incluem a política anterior de hospedagem, sua rota privada e os testes de contrato/concessão/inbox.
- Falha após concessão e projeção: matrículas, cabeça financeira, recibo, projeção e outbox são revertidos juntos. A nova tentativa conserva época inicial e apenas um evento.
- Falha na inserção real da outbox por trigger controlada: a transação não deixa recibo ou projeção parcial. Retirar a falha permite aplicar normalmente.
- Reprojetar fatos inalterados não avança a época nem duplica eventos. Os ensaios anteriores de concorrência, instante T, T mais doze meses, exclusão e política futura continuam passando.
- Outra conta é recusada antes de adquirir seus locks ou persistir sua projeção; as matrículas preparadas na tentativa também são revertidas.
- Regressão Members: **2.816 passaram, 834 pulados e zero falhas**, 21.902 asserções, 422 arquivos. Os gates pulados não foram contados como SQL executado.
- Typecheck completo de Members aprovado com o orçamento existente de 8 GiB. Biome conferiu os cinco arquivos próprios sem alterações e `git diff --check` está limpo. A revisão do diff sem espaços confirmou a extração do cálculo existente e a manutenção de sua semântica.

Os intervalos usados nos testes de composição são fatos normalizados controlados. O cenário financeiro usa os repositórios reais de Payments e Members, mas a autoridade dos intervalos manuais continua sendo uma fixture. Isso prova atomicidade da composição, não a integração financeira completa nem a autoridade de uma licença escolar.

Recibos locais: `.cache/mp13-projection-*.log`. Não houve migração neste checkpoint.

## Trabalho restante

O cálculo ainda precisa consumir as cabeças financeiras atuais e seus benefícios, inclusive quando não há intervalos, e preservar a precedência das intervenções administrativas e fontes independentes. A conta não pode depender apenas de um fan-out para perfis já conhecidos. A observação precisa ser renovada antes da autorização, fora dos locks, respeitando o limite de quinze segundos.

O encaixe transacional não protege sozinho os caminhos antigos e síncronos de concessão. O Funil mantém 503 para o evento novo até o consumidor completo estar pronto. MP-11 e MP-13 continuam abertos.
