# MP-30: composição protegida da sessão Turtle no Frame

Estado: componente revisado, qualificado e incorporado em `797c3bd3e`. MP-30 a MP-38 permanecem abertas. Não há liberação de runtime, merge em staging/main, banco compartilhado ou deploy.

## Contrato implementado

O Frame conserva a ponte externa da sala, a apresentação, o adaptador comum e o renderizador real. A preparação de um Worker recebe duas portas internas distintas, depois do boot: uma para o SDK e outra para referências nativas. A ponte externa não entra no Worker nem no Python. A preparação pode ser retirada uma única vez, aguarda confirmação efetiva do transporte e falha fechada após cancelamento. O dono do Worker conserva sua confirmação independente do SDK e do ACK do renderizador.

A apresentação é um JSON transitório validado por esquema fechado e pelas definições reais das regras. A aparência explicita papéis, campos projetados, paleta e orçamento de desenho. Os controles identificam a ação e o formato reais; não é escolhido implicitamente o primeiro movimento. Campos ausentes, escopo errado, ações inventadas, teclas reservadas, propriedades extras, versões futuras e getters são recusados. Esses dados não concedem participação e não são gravados no projeto.

Um jogo pode não desenhar linhas e não possuir campo de cor. Nesse caso o orçamento zero é explícito e a cor vem da vaga, junto do número do jogador. O HUD da bancada não é injetado no jogo autoral. O padrão anterior da bancada continua igual.

Encerrar o Python solta controles e câmera, revoga as portas internas e impede ações pendentes. A apresentação externa continua recebendo o estado da sala. O renderizador oferece um aviso oficial antes de abrir, limpar ou fechar a origem. Uma aparência já adotada conserva somente seu modelo imutável, dentro do mesmo orçamento, até a entidade/geração/camada acabar. Referências antigas não podem editar o modelo nem tomar posse da tela nova.

## Achados e correções

1. Uma nova tela apagava o modelo nativo apesar de a entidade confirmada continuar na sala. O teste composto reproduziu a perda. O aviso anterior à troca de origem permite revogar a execução e conservar a apresentação. O teste passou depois da correção.
2. A primeira versão dessa conservação notificava uma pintura mesmo sem modelos nativos. As regressões reais do agendamento Turtle reprovaram, assim como um teste mínimo de origem vazia. A notificação voltou a depender de alteração efetiva; a execução individual conserva seus quadros e timers.
3. A fixture do novo leitor precisava conservar os literais de versão e eixo para a comparação tipada. Não houve coerção do dado recebido nem mudança no esquema de produção.

## Evidências verificadas

- `47531462220`, fonte `c5659bde1b3f32c06cfe690eb926778cb878c8a7`: grupo nativo e build/regressões do runtime aprovados. O grupo soma 177 casos Bun e 82 regressões do cliente, sem falha. Inclui wrappers CPython e uma composição com quatro testes internos de portas nativas, SDK, kernel qualificado e renderizador com canvas de gravação. Os cinco checks oficiais não pediram regeneração. O workflow permaneceu com falha no job de tipos por causa dos literais da fixture, corrigidos e conferidos na rodada seguinte.
- O build exato do sandbox de produção e a distribuição Python de 129 arquivos foram construídos sem publicação. Hash da distribuição: `5a96d5d7e0876e60708253b9178ba80296dd132d4d71481454d85459cf72be32`. As 33 missões existentes e quatro casos de saúde mantiveram os resultados esperados com Pyodide e sandbox sem rede. Isso comprova preservação individual, não Multiplayer em Pyodide.
- `47531671570`, fonte `442a8366e595943e2d2dd37d08115988c8b12047`: tipos completos Estúdio/cliente e Biome global, 22.696 arquivos, aprovados. O workflow terminou com falha no passo adicional do leitor porque a configuração de QA omitiu o CPython fixado. Essa falha não foi ocultada. A repetição só desse passo, `47532155774`, fonte `060f9303e8e9852b76b169504570997795910d76`, passou com o toolchain correto, sete casos e 46 asserções. Não foi repetida a compilação de tipos já aprovada.
- A fonte da rodada nativa e a dos tipos diferem em um único teste, na anotação dos literais. Os doze blobs do candidato foram comparados exatamente antes do aceite. O workflow inicial `47530995792` conserva a falha de agendamento que motivou a correção; não foi reclassificado como aprovado.

## Limites e próxima integração

Os quatro testes internos compõem um Frame e um dono Worker com portas nativas reais e estado confirmado do kernel. O canvas de gravação comprova chamadas e posse de recursos, não pixels. A transferência física entre processos do navegador, quatro instâncias de Pyodide e o fluxo salvo do editor ainda não foram demonstrados por este componente.

Ainda faltam conectar o supervisor, o Worker e a inicialização do Frame aos pontos privados; serializar eventos ociosos com console/missões; ligar o pedido admitido do editor; qualificar a composição real nos navegadores; integrar os demais motores e aprovar a distribuição. O ciclo de vida precisa enviar a revogação ao Worker antes da resposta gráfica correspondente, na mesma fila de mensagens. Nenhum metadado substitui essa capacidade ou abre um segundo complemento por flag.
