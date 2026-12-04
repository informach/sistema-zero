# Fonte local da execução e liberação do documento

Lote da MP-21/32, revisto em 04/12/2026. A sala usa o Worker e o kernel qualificado existentes; a fonte não cria admissão online nem concede direito de execução.

## Implementação

`createLocalMultiplayerExecution` fixa vaga, geração e regras antes das esperas. A confirmação inicial real fornece identidade, época e hashes; o codec confere o digest das regras. Cada execução recebe um nonce criptográfico de 128 bits. Antes do vínculo, há um único estado coalescido com orçamento canônico; depois, a HostBridge controla o consumo. Falha assíncrona revoga a capacidade. O fechamento é terminal, reentrante e aguarda a assinatura que ainda estiver abrindo.

Comandos e saída carregam geração e época da participação. O Worker reconfere esses valores antes da mutação, na sua fila serializada. Uma geração antiga e uma ocupação anterior da mesma vaga são recusadas. Os controles globais do painel continuam no anfitrião e não são oferecidos ao programa.

A revisão encontrou uma segunda falha: o descarte do sandbox enviava a mesma mensagem da saída voluntária. O fio v2 introduz `release`, controle interno de ciclo de vida que não aparece nos quatro métodos autorais. Só admite motivos locais de descarte, protocolo, transporte ou orçamento; não admite motivos administrativos. `leave` continua sendo a saída explícita. O fio v1 é recusado, sem fallback.

## Evidências

- [Qualificação da fonte e da cerca da participação](https://github.com/informach/sistema-zero/actions/runs/47307784570), SHA `fa44bde676fb1f087984192d39952940a375f4c7`: tipos completos do Estúdio e do cliente, 54 testes em sete arquivos do Estúdio, cliente com 58 testes e perfil canônico de validação, todos aprovados. O controle negativo troca só o Worker pelo da base `5a5a3212c`: três casos antigos passam e o caso novo falha porque a participação aposentada ainda era aceita.
- [Rodada do fio v2](https://github.com/informach/sistema-zero/actions/runs/47308339630), SHA `7c0aef32b8dfd13e616bca29c1bb7fff4aa0a495`: 55 testes nos sete arquivos do Estúdio aprovados, tipos completos do cliente e Estúdio aprovados e 36 casos nos três navegadores aprovados. Inclui as cem trocas nos caminhos direto e pela casca, por navegador. Dois controles negativos reproduziram a cerca ausente e o descarte interpretado como saída.
- A rodada v2 falhou somente numa expectativa antiga do cliente que ainda exigia `left` após `dispose`. Ela foi corrigida para o novo contrato, sem alterar a implementação. A suíte completa local final do cliente terminou com código 0: **60 testes, 4.902 asserções, zero falhas**, em 33,72 s. O teste novo de descarte falhou antes da correção (`left` recebido em vez de `disposed`) e passou depois.
- A fonte local final terminou com código 0: **sete testes, 36 asserções, zero falhas**, em 70,73 s. Usa Worker, kernel e MessageChannel reais. Confere privado próprio, ACK antes do resultado, reset, descarte preservando a vaga, saída explícita confirmada pelo kernel, cem efeitos antes do vínculo, aborto durante abertura e estouro do orçamento sem truncamento nem falha da outra vaga.

O teste da saída legítima respeita o contrato: `leave` enfileira a intenção e o tick seguinte confirma a remoção. Para testar nova ocupação, a fixture declara a janela de entrada `safe-checkpoint`; não se flexibilizou a política do produto para fazer o teste passar. O prazo de 100 ms por passo permanece igual.

## Limites do aceite

Aceito este lote de fonte e protocolo. A prévia efetiva ainda precisa consumir a fonte e o vínculo de janela canônico antes do código autoral. Fachada do SDK, vínculos dos motores, módulo Python, servidor, admissão, publicação, reconexão e fim do direito continuam nos seus gates. **MP-30 à MP-38 permanecem abertas.** Nenhum deploy, banco compartilhado ou catálogo foi alterado.

O CI geral anterior, no SHA `5a5a3212c`, também apontou formatação em `controller.ts` e uma falha em Ajuda Kids, fora deste lote. A formatação foi corrigida pelo Biome; a falha da Ajuda permanece para investigação. Não se declara o CI geral aprovado com base nestes testes específicos.
