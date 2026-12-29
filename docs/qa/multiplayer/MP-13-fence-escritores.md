# MP-13: fence dos escritores de fontes financeiras registradas

Data: 30/11/2026. Estado: **checkpoint local; MP-13 permanece aberto**. Nenhum push, deploy ou dado de produção.

O ensaio reproduziu uma lacuna: depois de registrar a cabeça financeira, um escritor antigo ainda podia estender diretamente a matrícula pelo repositório. Proteger apenas a inbox não impedia essa gravação de contradizer a fonte atual.

## Implementação

A migração customizada oficial `0190_financial_entitlement_writer_fences` protege INSERT, UPDATE e DELETE de matrículas cuja fonte já tem cabeça financeira em Members. Consulta a identidade antiga antes da nova para impedir que trocar o tipo ou o ID da origem contorne a proteção. Identidade, snapshot comprado e versão não podem ser reescritos.

O consumidor financeiro configura sua identidade de evento somente na transação local verificada. A gestão administrativa configura o ID da ação que gravará nessa mesma transação. Um guard adiado exige o recibo financeiro aplicado e correspondente, ou a ação administrativa com a versão e o estado exatos da alteração. Um marcador isolado não confirma a gravação. Reutilizar uma ação administrativa anterior também não autoriza outra mudança.

Os contextos são locais à transação e são limpos entre os modos. Não vêm do corpo HTTP e não contêm credenciais. A concessão antiga não herda o contexto de outro escritor. A decisão comercial e a prova fresca continuam sendo responsabilidade do normalizador e da unidade financeira; esses marcadores não são uma autorização pública.

Sem o escritor apropriado, o adaptador retorna `FINANCIAL_SOURCE_UNAVAILABLE`, HTTP 503, para permitir nova tentativa. O mapeamento trata somente a constraint específica de escritor ausente e não esconde outros erros de banco.

## Expiração e exclusão

A expiração natural continua possível sem fabricar ação administrativa, somente quando um prazo já gravado efetivamente passou, a mudança reduz o acesso e preserva definição e validade. Essa exceção não permite que um aviso antigo de cancelamento corte um período ainda pago.

Excluir matrículas protegidas exige a fence real de exclusão da conta. O teste usa o serviço e o repositório de purga reais: matrícula e contrato são removidos, a cabeça financeira é mantida, e a reentrega não executa nova concessão. Nenhuma purga foi realizada fora do banco descartável.

## Evidência

- PostgreSQL e HTTP reais: **54 testes passaram, zero falhas**, 305 asserções, oito arquivos. Incluem as concessões financeiras, estorno, duas conexões, atos administrativos, projeção, política, rota HTTP e a purga real.
- Escritor antigo não estende nem troca a origem de uma matrícula protegida. A ação administrativa real consegue estender. Marcador inventado e reutilização de registro antigo causam rollback na confirmação da transação.
- A primeira versão do trigger foi corrigida durante o ensaio: um RECORD ainda não inicializado era referenciado na condição de INSERT. Os caminhos de INSERT e UPDATE/DELETE agora são explícitos, e o conjunto foi executado novamente.
- A consulta do guard lê somente os metadados da cabeça e usa o UUID real no índice, sem carregar o snapshot financeiro completo para cada item.
- Regressão Members: **2.816 passaram, 834 pulados e zero falhas**, 21.902 asserções, 422 arquivos. Gates pulados não foram contados como SQL executado.
- Typecheck completo de Members aprovado com o orçamento existente de 8 GiB. Biome conferiu os nove arquivos próprios; `git diff --check` limpo.
- Geração oficial sem diferenças, hashes preservados e journals/snapshots conferidos nos cinco proprietários. O ensaio aplica agora as 191 migrações reais de Members. A migração gerada histórica não foi editada; somente a customizada deste checkpoint recebeu SQL.

Recibos locais: `.cache/mp13-writer-*.log`.

## Integração ainda obrigatória

A proteção começa quando a fonte tem cabeça registrada. Os caminhos antigos e síncronos ainda precisam observar a fonte atual antes da primeira concessão e entrar no consumidor completo. Fontes legadas sem identificação comprovada exigem o tratamento aprovado, sem UUID ou assinatura inventados.

Ainda faltam a precedência administrativa no normalizador, os benefícios e as fontes independentes na projeção, a conferência financeira fresca na autorização e a integração operacional. O Funil mantém 503 para o evento novo. Não habilitar o fluxo ou marcar MP-13 concluído apenas com esta fence.
