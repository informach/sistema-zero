# Revisão da entrega comercial — P1-05

O alvo é entregar exatamente o componente adquirido, preservando vigência,
recursos, capacidade e aceite. As propostas comercial v7 e técnica v1.5 estão
identificadas em `fontes-propostas-aceite.json`. Este recorte corrige o Members;
não encerra o checkout, as dependências de identidade nem a P1-05 inteira.

## Comando, efeitos e recibo

`PurchaseFulfillment` recebe o comando comercial completo. O serviço valida o
contrato Core e o repositório grava, em uma transação, a revisão da fonte, as
concessões, as escolhas iniciais e o recibo. A seleção posterior também é uma
única transação, incluindo todos os perfis e o recibo. Nenhuma chamada de rede é
feita sob as travas.

O hash inclui snapshot, componente, termos, aceite, aquisição, beneficiário,
geração e período. A seleção inclui a lista inteira. Mesmo identificador com
comando diferente conflita; repetição legítima devolve o recibo persistido,
inclusive após outras escolhas, revogação ou passagem do tempo. A consulta ao
histórico precede regras que poderiam devolver pendência de outra etapa.

O ledger existente ganhou `result jsonb` nullable pela migration oficial
`0201_watery_raider`. Seu resultado é validado pelo contrato público de recibo.
`resultVersion` continua sendo uma versão, nunca contador de vagas. Operações
gerais de direitos continuam funcionando sem JSON. Registro comercial anterior
sem comando/recibo comprovável exige revisão; não se inventa aceite para
converter experiências da P1-05. As vendas desta nova oferta continuam inativas.

As travas seguem operações em ordem, depois fonte e alocações. Comandos comerciais
reutilizam o escritor e os contadores de direitos existentes. Falha na última
alocação ou na gravação do recibo desfaz todos os efeitos. Disputa pela última
vaga tem um vencedor. Uma seleção pode incluir perfis já ativos; eles conservam
suas alocações e não consomem vagas novamente. Depois de uma liberação, nova
seleção cria outra alocação, preservando o registro encerrado.

## Renovação e calendário

A nova revisão contém a cobertura já financiada e o novo intervalo. Trechos com
recurso, ações e política iguais são unidos somente quando se sobrepõem ou se
tocam. Uma lacuna sem pagamento permanece lacuna; recursos e ações diferentes
não se ampliam mutuamente. A revogação geral continua terminal, inclusive por
segurança. Devolver recibo histórico não reabre acesso revogado.

Meses contratados são calculados no calendário America/Sao_Paulo. Instantes
persistidos continuam UTC; o helper UTC dos contratos legados mantém sua
semântica. O componente entregue deve ser o componente identificado e o período
deve corresponder à aquisição. Ciclo recorrente precisa de fim e continua
dependendo de confirmação financeira real; não se estima um ciclo para aprovar
um pagamento incompleto.

## Provas e limites

- Antes da correção: SQL dirigido com 6 testes passando e 5 falhando reproduziu
  nonce parcial, recibo incompleto, lote parcial e perda de cobertura vigente.
- Depois: 78 testes / 351 asserções passaram em três arquivos SQL reais de
  comércio, direitos e continuidade. Incluem os 16 cenários do comércio,
  concorrência, falhas específicas de triggers, reentrada, segurança e cobertura
  consultada pelo repositório e pelo avaliador de licenças reais.
- A revisão independente corrigiu um residual: comando concluído trocado por
  oficina não pode virar pendência. RED específico 0/1; regressão final verde.
- Core comercial/tempo: 39 testes / 173 asserções antes da entrega adicional;
  após integração dos benefícios, 18 / 56 no recorte pedido/tempo. O erro de
  tipos do novo mapeamento de benefícios foi corrigido declarando recursos
  comercializáveis, sem incluir os recursos nativos do perfil.

Evidências locais em `D:/sistema-zero-review-fase1-20261129-evidencias`, arquivos
`p105-recibos-*`. Tipos, CI completo e implantação efetiva exigem suas próprias
provas remotas. O gate de reconciliação do journal Members para produção continua
em vigor. O banco descartável testa o avanço duas vezes; isso não comprova a
cadeia instalada em produção.

Continuam abertas a autoridade real da família e dos perfis (P1-02), as demais
correções do pedido/financiamento, a revisão do crédito, bibliotecas publicadas,
oficinas e a ativação comercial. Somente a coordenação aceita a etapa completa.
