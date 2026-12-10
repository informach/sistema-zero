# Recusas preservadas entre pontes: composição Python da MP-30

O caminho Frame/Worker precisa encaminhar uma ação por duas pontes reais. A revisão encontrou que o anfitrião sempre respondia `forwarded: true` quando a promessa do destino resolvia, mesmo quando esse destino retornava `false`. Uma recusa de encaminhamento virava confirmação de envio.

A interface passa a admitir o booleano da ponte seguinte. `false` continua falso; os consumidores diretos antigos que devolvem `Promise<void>` conservam o contrato de encaminhamento. Um retorno fora dessas formas encerra o protocolo. Essa resposta continua sem afirmar que a ação venceu, marcou ponto ou foi aceita pelo kernel.

## Provas e revisão

- Dois testes com `MessageChannel` real reprovam no código anterior, recebendo `true` onde esperam `false`. Um atravessa duas pontes e comprova também que uma tentativa posterior permitida funciona, sem revogar a sessão.
- A suíte completa do endpoint passa localmente: 16 testes, 122 asserções e nenhuma falha.
- [Qualificação `47503560425`](https://github.com/informach/sistema-zero/actions/runs/47503560425), fonte `bbc9cb43d685f507b77fbe384db1f0e3c97bda5c`: todos os arquivos de regressão do cliente, backend autoral Python com CPython real, tipos completos do cliente e Estúdio, Biome global e kernel qualificado aprovado. As fronteiras externas dos testes permanecem explícitas.
- Os dois blobs foram comparados com a árvore qualificada antes da incorporação. O comentário específico do Biome explica por que `void` permanece no retorno: substituir por `undefined` quebraria os consumidores existentes sem melhorar a semântica.

O ajuste prepara a composição; não instala uma ponte Python, não abre a segunda extensão e não substitui a autoridade da sala. Não houve merge em staging, deploy ou alteração de banco compartilhado. As MP-30 a MP-38 continuam abertas.
