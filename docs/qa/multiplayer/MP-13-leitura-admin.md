# MP-13: leitura verificada dos registros administrativos

Data: 30/11/2026. Estado: **checkpoint local; MP-13 permanece aberto**. Nenhum push, deploy ou dado de produção.

`readEntitlementAdminAction` confere formato, datas, ação, sequência CAS, hash e vínculo com a matrícula congelada. O contexto esperado precisa vir da matrícula real: proprietário, produto, fonte e hash do snapshot. Recalcular um hash coerente sobre outro proprietário ou produto não permite anexar esse registro à matrícula esperada.

Essa leitura é de uma tabela privada. Um hash não autentica uma chamada HTTP arbitrária e não substitui as verificações de Gateway, token interno e papel administrativo. A função não usa o próprio registro como prova de seu vínculo nem consulta o papel atual de um ex-integrante da equipe para apagar uma decisão histórica válida.

## Formatos

- V1 conserva a codificação original `{version: 1, ...camposOriginais}`. Uma extensão sem prazo solicitado continua como história verificada com `intentKnown: false`. Não recebe uma data inferida.
- V2 conserva a codificação com `recordVersion: 2`, pedido explícito e datas ISO. A unidade produtora usa a mesma função canônica; o teste compara os hashes com as codificações anteriores independentes.
- Versões futuras, campos inesperados, datas inválidas, saltos CAS e resultados incoerentes são recusados. Não há fallback desses casos para legado.
- O resultado verificado contém somente valores normalizados e é congelado. Não modifica os objetos Date de entrada.

## Evidência

- **Oito testes de domínio passaram**, 34 asserções: compatibilidade dos dois hashes, intenção antiga desconhecida, alterações de ator/data, vínculos falsos mesmo com hash recalculado, campos/versões futuras e resultados ilimitados com pedido finito.
- **59 testes de PostgreSQL e HTTP passaram, zero falhas**, 321 asserções, oito arquivos. O cenário novo lê a linha ORM efetivamente gravada pela unidade administrativa e a confere com o snapshot da matrícula original, sem copiar o vínculo esperado da própria linha de auditoria.
- Regressão Members: **2.825 passaram, 834 pulados e zero falhas**, 21.938 asserções, 423 arquivos. Os gates pulados não foram contados como SQL executado.
- Typecheck completo do Members passou com o orçamento de memória do CI. Biome conferiu os quatro arquivos de código e testes sem alterações; `git diff --check` passou.

Recibos locais: `.cache/mp13-admin-evidence-*.log`. Não houve migração neste checkpoint.

## Sequência

O leitor prepara a interpretação da autoridade administrativa. Ainda falta aplicar a linha do tempo aos intervalos, combinar benefícios e fontes independentes e conectar a autorização à leitura financeira fresca. O evento novo no Funil continua respondendo 503, e MP-13 permanece aberto.
