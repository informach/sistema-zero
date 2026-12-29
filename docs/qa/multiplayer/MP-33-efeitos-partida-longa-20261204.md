# MP-33 a MP-38: efeitos em partidas longas

Estado: correção implementada, revisada e qualificada no escopo local. Isso não conclui as tarefas globais nem a autoridade online.

## Defeito reproduzido

A base comum dos adaptadores guardava os últimos 1.024 IDs apresentados. Depois de excluir um ID antigo desse conjunto, uma repetição daquele efeito voltava a ser apresentada. Isso podia repetir um aviso ou sobrescrever a apresentação do placar, embora o estado autoritativo do kernel permanecesse correto.

O teste novo usa o runtime real do Jogo 2D, a sala local e o kernel qualificado. Uma regra de tick produz pontuação durante 1.050 passos. Reenviar um efeito inicial com o estado confirmado atual fez o código anterior apresentar 1.086 efeitos, em vez dos 1.085 esperados. A mesma prova passa após a correção. O teste também recusa um efeito privado de outra época e confirma que o tick legítimo seguinte continua funcionando.

## Correção

Os IDs canônicos já incluem um serial monotônico por canal. A previsão usava essa propriedade; agora o planejador `planConfirmedEffects` é compartilhado entre a previsão e a base de apresentação. Há dois cursores: público e privado da própria vaga/época. Um efeito antigo não volta a ser novo quando a partida cresce. O custo persistente não aumenta com a duração da execução.

O lote é ordenado e validado antes da apresentação, com limite de quantidade, conferência de tick, destinatário, época, serial e duplicatas conflitantes. O planejamento não altera o cursor recebido. Na apresentação, cada serial só avança após a chamada correspondente ter sucesso. Um erro de protocolo vira `PresentationError` com causa preservada, sem ser atribuído ao código da criança. A troca de época renova o cursor privado; uma participação nova precisa continuar passando pelo vínculo autorizado do host.

O harness inclui agora os arquivos do planejador e de seu erro no hash das fontes do adaptador. Alterar essa dependência também altera a evidência; mover a lógica para outra biblioteca não pode escondê-la do inventário.

## Conferências locais

- Cliente completo: 38 testes, 3.632 asserções, zero falhas. Inclui previsão com solver real, portas reais, atraso, perda, reordenação e efeitos reenviados.
- Tipos completos do cliente: zero erros.
- Onze arquivos afetados de regressão: 91 testes, 417.695 asserções, zero falhas. Cobrem o Jogo 2D, Avançado, Jogo 3D, Avançado 3D, Mundo 3D, base comum, capacidade e orçamento inicial.
- O perfil de validação foi regenerado e conferido pelo gerador oficial. Biome sem erros nos arquivos alterados.

As regressões foram executadas em processos sequenciais. O teste do orçamento inicial consumiu memória suficiente para deixar menos de 1 GiB livre antes de terminar; não repetir esse build local nem iniciar navegador, banco ou tipos globais nessa condição. Os ensaios seguintes usam runners independentes. Nenhum aplicativo da pessoa foi fechado.

## Pendências de aceite

A [qualificação remota 47278070202](https://github.com/informach/sistema-zero/actions/runs/47278070202), em `c7408cfd2e99ec4017ccd7d0ab02bc9c4340b6c8`, passou: tipos completos do Estúdio e do cliente, 38 testes do cliente, cinco adaptadores nos três modos e prova longa com o kernel real. O [recibo do harness](MP-33-efeitos-partida-longa-harness-20261204.json) registra 15 combinações e 1.462 checagens aprovadas. Todos os hashes de estado e apresentação coincidem com o recibo anterior da MP-38; mudam as fontes dos adaptadores, conforme esperado. Os nove arquivos qualificados foram comparados aos bytes locais normalizados em LF antes da importação do recibo: nenhuma diferença.

O planejador não é deduplicação durável de comandos, concessão de prêmio ou autorização de sala. Servidor, journal e recuperação, SDK, prévias reais, direitos e publicação continuam sujeitos às etapas próprias. O kernel e seu hash não foram alterados neste lote.
