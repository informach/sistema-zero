# MP-13: definição dos períodos de acesso

Preparação do armazenamento da projeção, em 01/12/2026. O domínio captura definições pequenas e imutáveis de períodos: cobertura resolvida, inclusive zero, ou revisão sem intervalos positivos. A definição não contém conta, contrato comercial ou benefício de hospedagem e não é uma autorização isolada. Seu hash canônico tem namespace/versão próprios e um valor fixo de referência para impedir mudança silenciosa de serialização.

O formato exige datas válidas, ordem, fim posterior ao início e ausência de sobreposição. Conserva lacunas, períodos adjacentes e o último fim ilimitado sem inventar tempo de cobertura. Aceita no máximo as 4.096 capturas do orçamento financeiro atual e um corpo canônico de até 512 KiB. O teste no teto mede o corpo completo; o excesso é recusado antes de percorrer os itens. Objetos retornados ficam congelados em profundidade para manter corpo, dados e hash correspondentes.

Revisão: 121 testes de domínio passaram, zero falhas, 5.490 verificações em dez arquivos; tipos completos de Members e Biome passaram. Casos novos conferem canonicalização de fuso, hash fixo, isolamento e imutabilidade, zero versus revisão, versão desconhecida, campos de autoridade extras, ordem/sobreposição/datas e teto de quantidade/bytes. A checagem de tipos exigiu preservar os literais de versão/status na entrada de um teste, sem mudar o contrato ou usar um cast para omitir validação.

Nenhuma migration ou leitura de permissão foi adicionada neste checkpoint. Persistência, selagem, vínculos e integração continuam no item 3 do plano; MP-13 segue aberto e nenhum ambiente foi publicado.
