# MP-30: métodos capturados do canal nativo

Componente revisado e qualificado. Não instala o SDK Python nem encerra as MP-30 a MP-38.

O solicitante da porta nativa conserva os métodos da fila privada, o getter de tamanho, o getter e os listeners do sinal de cancelamento, a construção/rejeição de promessas e os temporizadores capturados antes do programa. Alterações posteriores dos protótipos ou do objeto global não recebem a fila nem substituem o comportamento de cancelamento. A captura usa a utilidade comum do cliente, agora também exportada pelo subpath de bridge; nenhuma função nova foi acrescentada ao namespace da criança.

A prova com MessagePorts reais instala os hooks depois da preparação do canal. O detector tem controle positivo com duas capturas. Na fonte anterior, observou dois acessos à fila privada, seis leituras do sinal, uma remoção de listener, duas chamadas de temporizador e uma construção de promessa pelos hooks. Na fonte corrigida, todos esses contadores são zero; o pedido e a resposta continuam chegando normalmente. A prova falha contra a fonte anterior e passa na nova.

Os seis casos do processo isolado passaram, com 27 asserções: resposta limitada, ordem, cancelamento, 32 pedidos pendentes, repetição/execução antiga, prazo de dez segundos e a prova de protótipos. O processo usa MessagePort e MessageChannel do mesmo realm, sem fallback no código de produção.

A qualificação [47516741226](https://github.com/informach/sistema-zero/actions/runs/47516741226), fonte `9ba6690c36c17da891436e3954da9d01b5eed5d1`, passou os 49 casos do grupo Python/SDK, tipos completos do cliente e do Estúdio, cinco conferências de arquivos gerados/perfil e Biome. Os quatro blobs foram comparados com a fonte congelada antes do commit. Os arquivos gerados anteriores continuam iguais, sem regeneração.

A prova é de transporte e regressões de componentes; não é uma execução Pyodide com Multiplayer instalado. O dono do Worker, o controlador e a transferência real da capacidade ainda precisam ser compostos. Não houve deploy ou banco compartilhado.
