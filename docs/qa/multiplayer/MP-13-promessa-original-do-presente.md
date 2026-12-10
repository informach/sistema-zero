# MP-13: promessa original do presente

## Achado e correção

Referrals já grava política, data e anúncio no resgate. A entrega encaminhava a política e a data, mas omitia o anúncio; Members adotava o anúncio corrente do catálogo. Os testes reproduziram tanto a perda dos sete dias anunciados quanto a introdução de anúncio onde originalmente não havia.

O contrato privado agora encaminha `advertisedAccessDays` quando há política capturada. `null` preserva a ausência de anúncio; ausência do campo conserva a compatibilidade do protocolo anterior, sem qualificá-lo retrospectivamente como prova histórica. Members exige política e data originais quando o campo existe. Um número precisa ser inteiro positivo, abaixo do prazo real em dias. A combinação inválida é recusada antes da resolução do catálogo; os testes usam uma oferta válida para não confundir essa recusa com oferta inexistente.

A promessa segue para o snapshot original, coberto pelo hash da concessão independente e pela mesma transação de matrículas, janelas e marcador. Não muda a duração real nem concede hospedagem. A repetição da mesma entrega mantém os originais mesmo depois de alteração do catálogo. Protocolos anteriores continuam cobertos pelos testes existentes.

## Evidência local

- Testes que reproduzem o defeito: `.cache/mp13-gift-promise-referrals-red.log` e `.cache/mp13-gift-promise-members-red.log`.
- Referrals completo: **284 passaram, 70 SQL pulados, nenhuma falha, 1.736 asserções**, `.cache/mp13-gift-promise-referrals-full.log`. A persistência de Referrals não mudou; os testes SQL pulados não são apresentados como executados.
- Members completo: **3.086 passaram, 874 SQL pulados, nenhuma falha, 27.391 asserções**, `.cache/mp13-gift-promise-members-full.log`.
- HTTP/HMAC e PostgreSQL reais pelo runner descartável: **34 passaram, nenhuma falha, 213 asserções**, `.cache/mp13-gift-promise-native-sql-reviewed.log`. Inclui prazo anunciado presente/nulo, oferta alterada, original retido, visitante independente, negativas sem matrícula/original/marcador e as regressões nativas concorrentes existentes.
- Tipos completos de Members, Referrals e grafo de testes Multiplayer passaram; logs `.cache/mp13-gift-promise-{members,referrals,test}-types.log`.
- Biome e diff sem erros. Biome informa um aviso anterior de optional chaining em outra condição do serviço de resgate; a condição não foi alterada neste lote.

O primeiro ensaio SQL falhou em duas expectativas de status da fixture: a validação do DTO responde 400, conforme o handler real, em vez de 422. Corrigidas as expectativas, as duas negativas passaram sem efeitos persistidos. Nenhuma regra produtiva foi afrouxada.

## Limites e implantação futura

Publicar o reader de Members antes do produtor de Referrals. Não houve push, merge, deploy nem acesso a bancos remotos. Não há migration nem variável nova.

Esta correção conserva uma promessa comercial efetivamente capturada; não reconstrói o manifesto completo de benefícios de resgates anteriores. Fonte antiga sem contrato completo continua exigindo recuperação explícita. MP-13 e seu consumidor financeiro público permanecem abertos/fechados, respectivamente, conforme os planos principais.
