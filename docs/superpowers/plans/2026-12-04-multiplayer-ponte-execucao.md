# MP-21: canal limitado por execução

Este lote implementa o canal de capacidades do plano 03. Não cria servidor alternativo, admissão ou módulo `sz` provisório. A sessão online e sua autorização continuam sendo dependências reais. O canal também será consumido pelo simulador local, sem licença ou rede remota.

## Contrato

- Canal dedicado por execução. O host conserva credenciais e transporte; o sandbox recebe número da vaga, identidade da simulação e uma capacidade limitada.
- Pacotes binários com cabeçalho fixo: versão, tipo, nonce de 128 bits, sequência e comprimento. Conferir tamanho e tipo antes de decodificar/copiar o corpo. Sem JSON arbitrário anterior ao limite e sem URL escolhida pelo jogo.
- Os únicos pedidos do sandbox são `sendInput`, `sendAction` e `leave`. Pedidos contêm ação e valores limitados. O host atribui metadados de rede; o jogo não escolhe conta, perfil, época, operação ou revisão financeira.
- Estados usam `ConfirmedSnapshot` do Core, com as identidades da simulação, processo, hashes e própria vaga/época conferidos. Nunca aceitar `KernelStepResult` ou o conjunto de privados. Efeitos e resultados de comando só podem ser públicos ou da própria vaga.
- Sequências monotônicas por direção, sem reutilização no limite inteiro. Mensagens antigas, de outra execução, malformadas ou com campos extras encerram a capacidade.
- O fio v2 separa a saída voluntária (`leave`) da liberação interna do documento (`release`). Este controle não aparece na capacidade autoral e aceita somente descarte, protocolo, transporte ou orçamento. Não aceita motivo administrativo nem prolonga a participação ou um direito. O fio v1 é recusado para impedir que um executor antigo volte a tratar recomeço como saída da sala.
- Filas e assinaturas têm limites fixos. Ações assíncronas recebem cancelamento; respostas tardias não podem sair depois do fechamento. Encerramento é terminal e libera portas, ouvintes, timers e pedidos pendentes.
- O handshake da janela exige o `contentWindow` exato, nonce e origem esperada; origem opaca `null` nunca basta. Troca/reload aborta a execução anterior.
- A prévia clássica real tem duas fronteiras: app → casca canônica de outro site → iframe opaco. O vínculo direto não substitui o relay restrito e versionado da casca. Vincular a porta à sequência do documento e ao nonce; recusar casca antiga sem suporte, sem fallback que autorize execução. Credenciais continuam no app.

## Ordem e provas

1. Codec de pacotes e validação semântica do destinatário, com testes negativos e limites.
2. Endpoints host/sandbox sobre `MessagePort` real, com cancelamento, ações, estado e encerramento idempotente.
3. Handshake e vínculo da janela na prévia real; testes de iframe hostil, mensagens velhas e reload.
4. SDK autoral e ciclo de vida dos motores, sem alterar CSP para permitir rede ao jogo.
5. Conectar o simulador e, depois da autoridade real, a sessão online. Rodar os aceites restantes da MP-21/22/32 antes de marcar etapas completas.

Cada item requer revisão e evidência antes do seguinte. Os testes de pacotes não substituem as provas no navegador ou com o servidor.

Estado: itens 1 e 2 implementados e revisados. No item 3, vínculo direto e relay da casca canônica conferidos nos três navegadores: 36 casos na rodada ampliada, incluindo cem trocas em cada caminho por navegador, recusa de casca antiga, iframe hostil e navegação interna. Provas em `docs/qa/multiplayer/MP-21-codec-execucao-20261204.md`, `MP-21-portas-execucao-20261204.md`, `MP-21-janela-execucao-20261204.md` e `MP-21-casca-execucao-20261204.md`. O controle de fluxo retém efeitos e resultados confirmados ao coalescer poses. Integração no componente de prévia real, SDK, tipos globais desta alteração e integrações seguintes continuam pendentes; MP-21 não está concluída.
