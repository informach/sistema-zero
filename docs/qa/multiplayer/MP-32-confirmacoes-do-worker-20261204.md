# MP-32: confirmações completas pelo Worker

O Worker entrega os pacotes completos realmente aceitos pelo controlador, em canal interno por destinatário. Cada resposta RPC carrega no máximo um lote por vaga. Não existe stream paralelo ilimitado nem reconstrução a partir dos 50 eventos da interface.

- Um canal físico por vaga; geração local e id da assinatura impedem uma execução antiga de fechar a nova.
- Coalescimento canônico compartilhado com a ponte, preservando efeitos e outcomes. Orçamento e semântica são conferidos pelo mesmo código do cliente.
- Reset, saída, descarte e falha encerram o canal. Nenhuma seed, checkpoint ou estado autoritativo é transportado.
- O contrato externo continua supervisionando cada tick em 100 ms. O teste direto de três ticks é somente uma prova de coalescimento do RPC, não amplia esse prazo no cliente.

Três testes novos falharam antes da implementação e passaram depois. Cobrem 75 efeitos reais, quatro destinatários e privados, substituição de canal, ids inválidos, reset, observação antiga recusada, fechamento antigo atrasado e dispose: 61 asserções na rodada final.

[Qualificação 47298232274](https://github.com/informach/sistema-zero/actions/runs/47298232274), SHA `ea3e99b5158f1324316fdfde4625b6f3d6cbda89`: 76 testes do simulador em oito arquivos, tipos completos do Estúdio e do cliente e perfil oficial de validação passam. Os três arquivos desta alteração foram comparados com os do SHA qualificado.

Ainda falta o recebimento validado na página e a ligação com a execução real da prévia. Isto não conclui a MP-32 nem a MP-21.
