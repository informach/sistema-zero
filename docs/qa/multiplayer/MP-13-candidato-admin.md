# MP-13: benefícios e candidato de fonte administrativa

Data: 30/11/2026. Checkpoint local. MP-13 permanece aberto; nenhum push ou deploy.

## Contrato e preparação

Core agora possui `HostingSourceChangeSchema`: snapshot completo de uma fonte normalizada, inclusive com zero intervalos. Identidade, versão, datas, capacidades e vínculo dos intervalos são estritos. Um intervalo de outra origem ou versão é recusado. A identidade distingue compra, assinatura, decisão manual e licença institucional, sem fabricar uma assinatura para as outras fontes.

`normalizeAdministrativeHostingSource` prepara um candidato a partir da matrícula realmente armazenada e do histórico privado completo. Confere proprietário, produto, fonte, hash do snapshot e versão/estado atuais antes de resolver os benefícios originais. A leitura pertence ao escopo com o lock do proprietário; o formato e o hash não autenticam um corpo HTTP.

A permissão positiva conserva somente os prazos pedidos, as lacunas e os cortes já verificados na linha do tempo. Usa os benefícios do snapshot congelado, ou uma decisão legada aprovada para seu hash exato. Não consulta catálogo atual, preço, nome ou SKU para atribuir capacidade. `false` explícito prevalece; ambas as capacidades falsas produzem um candidato com zero intervalos.

Todos os dados usados depois do primeiro await são copiados antes dele, inclusive o mapa legado. O vínculo administrativo usa o hash do snapshot original; o mapa de benefícios usa sua codificação versionada própria. As duas evidências não são confundidas.

## Duas revisões diferentes

O candidato conserva `authority.revision`, o CAS real da ação administrativa, e um `evidenceHash` que também inclui a decisão de benefícios. Não produz `sourceVersion` nem um evento novo: a cabeça transacional de hospedagem ainda precisa atribuir a revisão normalizada. Isso evita fingir que houve uma nova ação humana quando somente uma decisão comercial mudou.

No contrato final, `HostingSourceChange.sourceVersion` pertence à fonte normalizada de Members. As versões brutas de Payments, da auditoria e do mapa são dependências separadas. Cabe ao escritor transacional comparar essas evidências, persistir a cabeça mesmo vazia e publicar uma nova revisão somente quando os fatos mudarem. Esse escritor ainda está pendente.

## Evidência

- Domínio direcionado: 16 testes passaram, zero falhas, 65 asserções. Inclui estados ilimitados, `false`, mapa exato, mutações entre awaits, formato futuro, divergência de produto/estado, fontes independentes de dois itens do mesmo pagamento e mudança de mapa sem revisão administrativa inventada.
- Core Multiplayer e candidato administrativo: 95 testes passaram, zero falhas, 729 asserções, 13 arquivos. São 84 testes do Core e 11 do candidato.
- PostgreSQL/HTTP: 60 testes passaram, zero falhas, 334 asserções, oito arquivos. O cenário completo usa a matrícula atual lida dentro da transação, as três ações reais e os benefícios originais para produzir o candidato com os dois intervalos esperados.
- Regressão Members: 2.850 passaram, 834 pulados, zero falhas, 25.876 asserções, 425 arquivos. Os gates pulados não foram contados como SQL executado. Typechecks completos Core e Members passaram com o orçamento de memória do CI.

A revisão final reproduziu e corrigiu a aceitação de Unicode malformado na identidade de uma fonte vazia. O teste comprova recusa sem depender de intervalos ou benefícios inválidos; identidades internacionais válidas continuam preservadas. Também confirma que a API de validação retorna falha para dados inválidos, sem lançar por uma nova chamada de parser dentro do refinamento.

Depois dessa correção, Core e Multiplayer passaram novamente nos typechecks completos, incluindo o projeto separado de tipos dos testes. Os 15 cenários administrativos de PostgreSQL/HTTP passaram com 72 asserções depois da última alteração da fixture. Biome conferiu os seis arquivos próprios sem alterações e `git diff --check` passou.

Recibos: `.cache/mp13-admin-hosting-*.log`. Nenhuma migração foi criada.

## Ainda falta

Persistir a cabeça normalizada com revisão e evidência, inclusive zero; substituir a leitura por maior versão dos intervalos pela cabeça atual; compor as capturas financeiras e os controles administrativos por item antes de unir fontes independentes; conectar direitos, época e outbox na mesma transação. A preparação positiva não resolve a supressão financeira nem as concessões manuais iniciais ou licenças. O novo evento do Funil permanece em 503 até o aceite completo.
