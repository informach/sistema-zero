# MP-21: capacidade limitada por execução

Base: `3d9ef599a`. Este lote prepara os endpoints internos da ponte. Não ativa rede no sandbox, admissão, SDK autoral, publicação nem direitos comerciais. MP-21/22 e o aceite integral das MP-30–38 continuam abertos.

## Implementação e revisão

- Portas dedicadas com captura dos métodos nativos, nonce e sequências estritas por direção. Repetição, salto, pacote sem codec e confirmação de consumo forjada encerram a capacidade.
- A criança recebe somente `sendInput`, `sendAction`, `subscribeState` e `leave`, em objeto congelado. Nenhum token, URL, conta, autor, época ou revisão financeira pode ser escolhido por esses pedidos.
- `multiplayerActionChannel`, no Core, classifica as ações validadas. Somente controles e suas decisões/repetições usam movimento; coleta, pontuação e qualquer outro efeito exigem comando. Essa classificação não autoriza papel, turno, condições ou direitos e não dispensa o diário causal de efeitos irreversíveis.
- Limites nas duas pontas: movimento 30/s com rajada 10, comandos 5/s com rajada 5, até 32 pedidos pendentes e 16 observadores. O receptor também limita o conjunto de mensagens a 64/s com rajada 64. O relógio é do anfitrião, inclusive na simulação.
- Estado: um pacote em trânsito e uma projeção mais recente à espera, cada uma limitada pelo contrato de 2 MiB. `state-ack` confirma somente consumo da sequência. Não confirma persistência ou resultado da partida.
- A revisão encontrou perda de eventos ao substituir a projeção à espera: efeitos e resultados dos estados intermediários desapareciam. O teste com coleta e troca privada reais do kernel reprovou antes e passou depois da retenção desses eventos, com deduplicação e limite. Se o conjunto não couber, a capacidade fecha para exigir ressincronização; não descarta resultados silenciosamente.
- Cada observador recebe cópia própria do estado do destinatário. Uma exceção do programa não altera outro observador nem impede o consumo. Estado de outra vaga é recusado antes do envio.
- Fechar revoga imediatamente a capacidade, aborta operações, rejeita pedidos, remove ouvintes, limpa assinaturas e timers e ignora conclusão atrasada. Prazo de 10s para consumo, resposta e limpeza; transporte não cooperativo recebe cancelamento e diagnóstico finito. Limpeza de sala é idempotente.

## Evidência desta árvore

Um processo de testes por vez, Bun 1.3.11, kernel qualificado das fontes atuais. Não houve SQL compartilhado ou deploy.

- `bun --no-env-file test tests` em multiplayer-client: **35 passam, 0 falhas, 3.614 verificações, 3 arquivos**, 27,50s. Inclui as 12 regressões de previsão e seus RTTs reais de simulação.
- Endpoints: **13 testes**, com `MessageChannel` real, inclusive os prazos de 10s sem relógio artificial. O teste de limpeza não cooperativa percorre dois prazos e terminou em 20s.
- Codec: **10 testes**, incluindo consumo, captura sem referências externas, assinatura de ações e projeções reais do kernel.
- Core/classificação: **5 testes, 24 verificações**, sem inferir permissão.
- `bun --no-env-file run typecheck` em multiplayer-client: saída 0.
- Biome e `git diff --check`: limpos antes do commit.

Logs ignorados: `.cache/mp21-client-all.log`, `.cache/mp21-coalescing-events-red.log` e `.cache/mp21-coalescing-events-green.log`.

O primeiro teste de cancelamento parou porque o matcher assíncrono do Bun aguardava a rejeição antes de executar o fechamento que a provocaria. A instrumentação mostrou a parada antes de a asserção retornar. O teste agora registra a rejeição com `then`, fecha a porta e só então confere o erro. Não houve aumento do prazo ou alteração do produto por esse defeito de teste.

## Aceites seguintes

Faltam o vínculo com janela exata/origem/nonce, reload e iframe hostil em navegador, SDK autoral oficial, ciclo de vida das prévias, consumo pelo simulador e sessão online real. A porta é um limite de mensagens; não comprova isolamento de CPU de código arbitrário no navegador, admissão, reconexão, remoção de direitos, servidor durável ou publicação retida. Os tipos globais e CI desta alteração ainda precisam rodar.
