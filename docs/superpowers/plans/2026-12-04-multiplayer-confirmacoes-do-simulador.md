# Confirmações completas do simulador para a ponte

> Executar nesta sessão com `executing-plans`, revisão por lote e continuidade no plano integral. Não delegar nem substituir serviços online por implementações temporárias.

**Objetivo:** ligar a sala local real à ponte de execução preservando identidade, privado próprio e todos os efeitos/resultados confirmados.

**Arquitetura:** o kernel e a previsão existentes continuam como autoridades da simulação local. A vista resumida do painel continua destinada à interface. O controlador conserva separadamente as confirmações completas que chegaram pela rede simulada. Cada resposta do Worker transporta um lote coalescido e limitado por destinatário; o anfitrião encaminha somente o destinatário da execução. O avanço continua limitado a um tick por chamada supervisionada, com resposta antes do próximo.

**Tecnologias:** TypeScript, Worker real, MessageChannel, parsers gerados do Core, protocolo binário existente e testes Bun/Chromium.

**Especificação:** MP-21/22/32, contrato §5/7 e os planos da ponte e da vista autoral de 04/12/2026.

## Problema confirmado na leitura

`PlayerViewState.confirmed` atualmente conserva somente `{publicState,privateState}`. `effects` e `outcomes` da vista são listas de exibição, cortadas em 50 itens. Esses valores não podem virar um `ConfirmedSnapshot` por reconstrução, nem alimentar o SDK como se fossem completos. `Seat.latest` já contém o pacote real completo criado por `createRecipientSnapshot`; a alteração deve preservar essa origem.

## Restrições

- Não reconstruir identidade/hash nem copiar efeitos de outra vaga. Nenhuma seed, checkpoint ou frame autoritativo sai do Worker.
- Manter os quatro verbos da capacidade da criança. O canal interno do simulador não é uma capacidade online nem licença de execução.
- Usar uma única implementação do coalescimento para o canal e para o simulador. Poses podem ser substituídas; efeitos e outcomes confirmados não podem desaparecer.
- Identidades diferentes, evento conflitante, regressão de relógio e excesso de bytes ou itens são recusados. Fechar ou exigir ressincronização, sem truncamento silencioso.
- O limite do pacote continua 2 MiB; o schema conserva os limites canônicos de efeitos e outcomes. Uma resposta por tick limita a fila; não publicar eventos ilimitados fora do RPC supervisionado.
- Reset troca a geração local e revoga as execuções antigas antes de encaminhar o estado novo. Dispose, fim de participação e erro do Worker encerram assinaturas e capacidades.
- Manter 100 ms por passo. Não ampliar prazo para esconder custo de serialização.
- A interface Kids continua avisando que é teste local. Não ativar publicação online ou catálogo.

## 1. Coalescimento canônico

**Criar:** `packages/multiplayer-client/src/bridge/confirmed.ts` e `tests/confirmed-coalescing.test.ts`.
**Modificar:** `bridge/endpoint.ts`, `protocol.ts` e `index.ts` para compartilhar a regra existente.

- [x] Escrever testes com confirmações reais, perda de poses, efeito antigo, conflito, destinatário diferente, geração diferente e estouro do orçamento. Demonstrar que os inputs não mudam.
- [x] Extrair a união por identidade de efeito/outcome para `coalesceConfirmedSnapshots(previous,next)`. Preservar a ordem anterior, o snapshot mais novo e o limite final de bytes/itens, usando os parsers canônicos.
- [x] Substituir o coalescimento duplicado do endpoint. Manter validação semântica/identidade pelo codec antes e depois da união.
- [x] Rodar o cliente completo, tipos e revisão. Nenhum verbo novo aparece no objeto autoral.

## 2. Confirmações do controlador e do Worker

**Modificar:** `simulator/controller.ts`, `types.ts`, `roomProtocol.ts`, `room.worker.ts`, `roomClient.ts` e testes correspondentes.

- [x] Guardar por participação somente confirmações realmente aceitas por `createPredictionSession`. Manter metadados e eventos originais; o painel conserva seu resumo independente.
- [x] Expor ao anfitrião uma drenagem limitada dos pacotes por destinatário. Reset/saída/descarte limpam os lotes; participar novamente exige a época nova.
- [x] Acrescentar o lote à resposta RPC do Worker. Publicar uma vez por resposta, sem stream paralelo ilimitado. Conferir esquema, geração e destinatário no lado da página antes de chamar assinaturas da execução.
- [x] Testar mais de 50 efeitos reais num avanço, múltiplos pacotes recebidos na mesma etapa, atraso/perda, quatro privados distintos e reset com resposta antiga atrasada. Usar Worker e kernel reais nos casos positivos.
- [x] Rodar regressões MP-32, orçamento de tamanho, tipos e revisão.

Evidência: [controlador](../../qa/multiplayer/MP-32-confirmacoes-do-controlador-20261204.md), [Worker](../../qa/multiplayer/MP-32-confirmacoes-do-worker-20261204.md) e [recepção na página](../../qa/multiplayer/MP-32-confirmacoes-da-pagina-20261204.md). Este lote não conclui a MP-32 integral.

## 3. Ligação da execução

**Criar:** módulo de integração junto de `multiplayer/bridge/window.ts`; modificar a preparação da prévia conforme o contrato da MP-21.

- [ ] Capturar geração, regras, participação e nonce por execução antes do carregamento. Vincular à casca canônica pelo handshake já qualificado.
- [ ] Encaminhar inputs/ações pela `LocalRoomClient`, com a vaga fixada pelo anfitrião e confirmação distinguida de encaminhamento. Erro assíncrono revoga a capacidade.
- [ ] Repassar somente as confirmações completas da própria vaga ao HostBridge. Revogar antes de mudar o projeto, resetar a sala ou substituir o documento.
- [ ] Conferir em navegador os frames reais, privado próprio, efeito único, pausa/recomeço, limite de fila e 100 trocas de execução. Manter os três navegadores como gate e consolidar as evidências.
- [ ] Atualizar MP-21/32/33 apenas pelos itens comprovados. A implementação online e o módulo Python continuam dependências reais, sem aceite fictício.

### Contrato da participação local por execução

O próximo componente é `createLocalMultiplayerExecution`, em `bridge/localExecution.ts`. Ele liga o `LocalRoomClient` real à `HostBridge` já qualificada. Sua superfície é só do anfitrião: contexto público capturado, regras capturadas, sinal, sink, vínculo único, fechamento e aviso de revogação. Não é uma sessão online nem um SDK substituto.

- Vaga e geração local são fixadas antes da primeira espera. A confirmação inicial real fornece simulação, processo, época e hashes; o codec confere o hash das regras. O nonce vem de 16 bytes criptográficos novos, sem usar UUID com bits fixos.
- Até o handshake terminar, manter um único pacote coalescido por execução, com o mesmo teto canônico. Excesso encerra a execução; não truncar efeitos. Após o vínculo, a HostBridge existente controla confirmação e contrapressão.
- O sink aceita só ação/valores, fixa a vaga e verifica os sinais antes de encaminhar. Uma resposta de ação confirma encaminhamento; aceite ou recusa vem do kernel no estado confirmado.
- `close` revoga primeiro, depois aguarda limpeza. O encerramento da ponte não aguarda a si mesmo. Reset, saída da participação, erro do Worker, cancelamento ou troca do documento encerram a fonte antiga, inclusive enquanto a abertura está pendente.
- Saída, controle e ação da execução carregam `{generation,seatEpoch}` e são conferidos novamente dentro do Worker antes de qualquer mutação. Checar a vista da página não basta durante um reset pendente. Os controles globais do painel não são expostos ao sandbox.
- Só `leave` explícito remove a participação da sala local. Descartar a apresentação preserva a sala e as outras telas, permitindo reconstrução pela próxima execução; não transfere a vaga, época ou código para ela.
- O vínculo de janela continua exclusivamente no módulo canônico `window.ts`. O componente da prévia deve revogar a fonte anterior antes de mudar o documento e exigir a casca/nonce/seq atuais, sem fallback permissivo para Multiplayer.

Provar primeiro com Worker, kernel e MessageChannel reais: privado próprio, efeitos preservados antes do vínculo, ação encaminhada sem vitória inventada, troca de geração, aborto durante a abertura, vínculo único e limpeza. Depois usar o mesmo componente na prévia e qualificar o handshake nos três navegadores. Os testes da fonte não substituem esse último aceite.

Estado em 04/12: a fonte local e a cerca dentro do Worker foram implementadas e revisadas. O fio v2 separa a liberação do documento da saída voluntária. [Evidência do lote](../../qa/multiplayer/MP-21-fonte-local-execucao-20261204.md). As caixas da seção 3 continuam abertas porque também exigem o uso efetivo na prévia, ainda pendente.
