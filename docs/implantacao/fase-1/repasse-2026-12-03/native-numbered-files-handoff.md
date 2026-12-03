# Arquivos numerados privados — handoff congelado

Contrato e fontes: `native-numbered-files-manifest.json`. São três arquivos novos e o hunk mínimo de R2 UGC.

A captura da reserva evita outro RPC. `expected` precisa ser calculado pelo BFF com o comando normalizado e limites catalogados; não pode vir do eco privado. A captura de lookup aceita somente estado `pending`, por alvo/operação exatos; ACK `committed` usa o fluxo de confirmação/recibo do transporte.

A prova de bytes usa o ticket aceito (600s) e não a fonte Auth antiga. Depois de verificar, Root precisa chamar confirmação com nova fonte atual, janela própria <=2s e a mesma intenção. `verified` não é `committed`. Erros/cancelamentos não apagam arquivos nem alteram índices.

O presign UGC segue o padrão Admin B4: SHA256 HEX dos bytes gzip vira Base64; `x-amz-checksum-sha256` permanece em cabeçalho assinado/unhoistable. No bucket UGC, o CORS precisa aceitar esse header e `if-none-match` em PUT. Não é a configuração dos buckets privados Admin/P111. O cliente repassa os headers retornados. Nenhuma configuração foi alterada.

Provas: 18/88 (codecs reais + storage double + SDK SigV4 real, sem rede/env); regressão Studio/Palette/Download 15/109. RED de cancelamento tardio 0/1, corrigido no helper e suite final verde. Não são provas Auth/R2/CORS/browser reais.
