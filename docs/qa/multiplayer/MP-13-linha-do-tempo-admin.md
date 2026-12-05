# MP-13: linha do tempo da intenção administrativa

Data: 30/11/2026. Checkpoint local; MP-13 continua aberto. Nenhum push, deploy ou dado de produção.

`normalizeEntitlementAdminTimeline` interpreta o histórico privado completo de uma matrícula real. O chamador precisa ler sob o lock do proprietário, conferir o vínculo contra a matrícula e buscar até o limite mais um registro. Uma consulta truncada não comprova história completa.

## Comportamento

- A extensão manual começa no instante efetivo e termina no prazo solicitado. Um resultado maior ou ilimitado da matrícula não vira uma permissão manual maior.
- Extensões sobrepostas ou adjacentes são unidas; as lacunas permanecem. Revogar ou expirar interrompe a permissão manual em T e inicia uma suspensão. Somente uma extensão explícita encerra essa suspensão, para a frente.
- O histórico mantém todas as ações, inclusive no-op e ações no mesmo instante. A ordenação usa a versão CAS efetivamente registrada; intervalos de duração zero são descartados, sem apagar a evidência.
- Um salto de versão pode ser atualização financeira ou expiração natural. Não recebe ator nem intenção inventados. Estados consecutivos na CAS precisam corresponder, e cada transição deve reproduzir a intenção registrada.
- V1 sem pedido de extensão, hash/vínculo inválido, versões conflitantes, tempo regressivo, ações futuras ou histórico acima de 4.096 ficam explicitamente não resolvidos. Não viram uma lista vazia autorizada.
- O retorno conserva o identificador real da matrícula, revisão e proveniência das ações. Não fabrica assinatura, conta ou perfil. As datas são primitivas e o resultado resolvido é congelado.

## Evidência

- Domínio: **22 testes passaram, zero falhas**, 3.928 asserções, dois arquivos. Inclui os leitores V1/V2, os limites completos e 64 sequências mistas comparadas a uma simulação independente em 59 pontos por sequência, com fronteiras semiabertas.
- PostgreSQL/HTTP: **60 testes passaram, zero falhas**, 328 asserções, oito arquivos. O cenário novo cria três ações pelo serviço real, consulta as linhas ORM sob o lock do proprietário e verifica os dois intervalos separados pela revogação.
- Regressão Members: **2.839 passaram, 834 pulados e zero falhas**, 25.832 asserções, 424 arquivos. Os gates pulados não foram contados como SQL executado.
- Typechecks completos Members e Multiplayer passaram, incluindo o projeto separado de tipos dos testes Multiplayer, com o orçamento de 8 GiB. Biome conferiu nove arquivos sem alterações; `git diff --check` passou.

O primeiro ensaio SQL recusou corretamente um vínculo incompleto na fixture: o teste acessava um getter inexistente de produto, em vez do snapshot real. A fixture foi corrigida sem relaxar a conferência de vínculo. Recibos: `.cache/mp13-admin-timeline-*.log`.

A checagem ampliada também encontrou expressões SQL e um migrador de testes originados no ORM de outro pacote, além de um literal de fonte alargado para `string`. As fixtures passaram a importar os construtores do pacote proprietário da conexão. Os exports ficam somente em `tests`, preservando os tipos nominais sem casts, mudanças de dependências ou APIs de teste no código produtivo. A repetição dos oito arquivos SQL passou com os mesmos 60 testes e 328 asserções.

## Limite deste checkpoint

Esta função interpreta intenção; não é uma autorização e não conclui a normalização financeira. Ainda é necessário compor os benefícios congelados, as fontes independentes e as capturas confirmadas, incluindo a precedência da reativação sobre períodos antigos. Fechar uma suspensão não autoriza reutilizar automaticamente uma captura paga anterior à revogação. O consumidor financeiro novo continua respondendo 503 até concluir a integração e o aceite.
