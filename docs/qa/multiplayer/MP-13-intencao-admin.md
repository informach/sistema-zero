# MP-13: prazo solicitado e validade resultante

Data: 30/11/2026. Estado: **checkpoint local; MP-13 permanece aberto**. Nenhum push, deploy ou dado de produção.

Uma extensão pode pedir uma data menor que a validade já existente. O serviço preserva a maior validade, mas a intenção humana não pode ser reconstruída a partir desse resultado. A normalização posterior precisa conhecer os dois valores para não inventar uma concessão maior.

## Registro versionado

Os registros novos usam `recordVersion: 2` e conservam `requestedExpiresAt`, além do estado resultante já registrado. A unidade copia a data antes do primeiro `await`, assim como a identidade e a ação. O hash V2 usa os campos do registro com `recordVersion` e datas ISO canônicas. Registros V1 mantêm seu hash original, calculado sobre `{version: 1, ...camposOriginais}`, sem os campos novos.

A migração gerada `0191` acrescenta o discriminador, com valor 1 para o formato anterior, e a data solicitada anulável. Não copia a validade resultante para preencher o histórico. A customizada `0192` exige V2 nos registros novos, prazo futuro explícito para extensão e ausência desse prazo nas outras ações. Um registro antigo de extensão sem a solicitação permanece com intenção incompleta; o futuro normalizador deve tratar isso explicitamente.

## Correção encontrada na revisão

O teste HTTP reproduziu que “Estender” convertia um acesso ativo ilimitado em um acesso com vencimento. A gestão administrativa agora preserva o acesso ativo sem vencimento. A reativação explícita de uma matrícula revogada ou expirada continua usando a data pedida. O comportamento financeiro de `EntitlementAggregate.extendTo`, usado pelos ciclos de assinatura, não foi alterado.

## Evidência

- **58 testes de banco e HTTP passaram, zero falhas**, 318 asserções, oito arquivos. Incluem treze cenários administrativos, os contratos financeiros, as fences, a projeção e a política de hospedagem.
- O pedido de 01/04/2027 fica separado da validade preexistente de 01/05/2027. O registro conserva exatamente ambos os valores.
- Alterar data e ator no objeto original durante a espera não modifica o pedido nem a matrícula persistidos.
- SQL não aceita novos registros com formato antigo ou extensão sem prazo solicitado. O erro desfaz a alteração da matrícula feita na mesma transação.
- O acesso ilimitado permanece ilimitado, com a data solicitada ainda registrada. A reativação de acesso revogado continua funcionando.
- Regressão direcionada do Admin e da concessão: **50 passaram**, 164 asserções. Regressão ampliada de Members: **2.817 passaram, 834 pulados e zero falhas**, 21.904 asserções, 422 arquivos. Os pulados não foram contados como SQL executado.
- Geração oficial sem diferenças, hashes preservados e journals/snapshots conferidos nos cinco proprietários. O ensaio aplica agora as 193 migrações reais de Members; nenhuma migração histórica foi reescrita.
- Typecheck completo de Members aprovado com o orçamento existente de 8 GiB. Biome conferiu os oito arquivos próprios e `git diff --check` está limpo.

Recibos locais: `.cache/mp13-admin-intent-*.log` e `.cache/mp13-admin-unlimited-red.log`.

## Sequência

As intenções registradas ainda precisam ser interpretadas junto dos benefícios, capturas financeiras e fontes independentes. Elas não habilitam o recurso por si só. O consumidor novo do Funil continua respondendo 503 e MP-13 permanece aberto.
