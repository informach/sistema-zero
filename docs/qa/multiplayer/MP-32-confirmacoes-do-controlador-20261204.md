# Confirmações completas do controlador local

Em 04/12/2026 foi acrescentada a assinatura interna `PlayerView.subscribeConfirmations(listener,onClose)`. Ela entrega o `ConfirmedSnapshot` real aceito pela previsão, com metadados originais, efeitos e outcomes completos. O resumo do painel conserva seu limite de 50 itens e não é usado para reconstruir pacotes.

Essa assinatura pertence ao anfitrião do simulador. A capacidade autoral continua com quatro verbos; nenhum endpoint de rede, licença ou publicação é criado aqui.

## Revisão e correções

Cada observador recebe uma cópia. Há no máximo 16 assinaturas por participação; remover é idempotente. Uma falha fecha somente aquela assinatura e comunica o motivo. Saída confirmada, reset, descarte e falha encerram seus observadores.

A revisão encontrou três janelas relevantes, reproduzidas antes das correções:

- Um callback de encerramento podia obter uma visão da geração nova sobre uma participação antiga ainda aguardando limpeza. Todas as participações agora são aposentadas antes dos callbacks do reset; a tentativa é recusada.
- Um callback podia resetar a sala e depois lançar erro, produzindo dois encerramentos. A falha agora só encerra quem ainda está registrado.
- O estouro da fila confiável podia descartar confirmações enquanto a assinatura continuava viva. Ela agora fecha com `runtime-budget`. Uma execução nova aguarda uma confirmação atual, sem reutilizar a janela de perda. Falha irreversível da previsão também encerra as assinaturas.

## Evidências

[Execução 47293625839](https://github.com/informach/sistema-zero/actions/runs/47293625839), SHA `b5ca8b090b9624f5a18aed2264aa01c09f302b1c`, concluída com sucesso:

- Typecheck completo do Estúdio, com o orçamento de memória do CI canônico.
- 73 testes em sete arquivos, um processo por arquivo: oito novos, controlador 18, revisão 9, paridade 6, cliente/Worker 16, transporte 10 e painel 6.
- Kernel WASM qualificado e Worker real nos casos correspondentes; perfil oficial conferido.
- Os três arquivos de implementação/teste foram comparados byte a byte com a árvore qualificada, normalizando somente CRLF/LF.

Os oito testes novos também passam localmente em 43 asserções, incluindo 75 efeitos reais em três passos, cópias isoladas, limite/remoção, saída, reset, descarte durante entrega, encerramento único e rede ruim com fila estourada. Tipos do escopo, Biome e diff estão limpos. As regressões locais anteriores passaram um arquivo por processo; a qualificação remota acima repete o conjunto inteiro com a fonte final.

## Limites

Isto aceita a entrega completa no controlador. Os pacotes ainda precisam atravessar o RPC do Worker e chegar à prévia pela ponte real. A assinatura interna não está sendo apresentada como uma integração pronta do editor ou um serviço online. MP-21/32 e MP-30 à MP-38 continuam abertas conforme a matriz.
