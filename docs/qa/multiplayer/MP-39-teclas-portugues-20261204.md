# Turtle: teclas em português sem encerrar a sessão

## Causa e correção

A revisão recebida da MP-40 apontou que “ç” encerrava a execução Turtle. Reproduzi o problema no renderizador real: ele entregava a tecla à camada da partida, que enviava uma mensagem que `readPythonFrameMessage` recusava. O protocolo admite nomes ASCII limitados; o próprio remetente estava descumprindo esse contrato.

A pressão agora passa por `readTurtlePresentationKey`, o mesmo validador canônico do destinatário. Teclas não admitidas pelo canal continuam no programa Python local. Não ampliei o protocolo para texto livre. A soltura continua usando a tecla física que havia sido pressionada; uma mudança para “á”, Shift ou Ctrl na soltura não deixa a tecla presa.

## Provas

- **Controle negativo local:** o novo teste, sem a correção, gerou seis mensagens inválidas para “ç”, “é” e um emoji e reprovou. Depois da correção, a mesma prova passa e confere que o programa local ainda recebe esses caracteres.
- **Unidade/fronteira:** 20 testes e 120 asserções aprovados, zero falhas: renderizador, apresentação e leitor real de mensagens. Rodados localmente e novamente no CI, um processo por arquivo.
- **Tipos completos do Estúdio:** aprovados no CI.
- **Chromium com Pyodide real:** cinco casos aprovados em 1,5 minuto. O caso novo injeta eventos DOM de teclado no quadro isolado e depois exige que um Space nativo produza uma ação confirmada no kernel, com as quatro sessões ainda rodando e sem erro. Essa barreira impede um falso positivo por consultar “running” antes de a mensagem inválida chegar ao pai.
- **Regressões nativas:** desenho individual e compartilhado, parar/reexecutar/erro, acessibilidade dos dois temas e cem ciclos continuam aprovados. Os ciclos rodaram depois da correção.
- **Geração:** as seis conferências canônicas selecionadas para o Python/runtime passaram sem alteração manual de artefatos.

**Árvore de QA:** `449cee148ff1a02a0f6754712706dbd025bc8224`.
**Run:** [47327426749](https://github.com/informach/sistema-zero/actions/runs/47327426749), concluído com sucesso.

Os recibos das regressões de [pixels](MP-39-teclas-portugues-pixels-20261204.json) e [ciclos](MP-39-teclas-portugues-ciclos-20261204.json) vieram do artefato desse run, sem fabricar ou editar as medidas. Eles registram os casos de regressão correspondentes; a prova específica de teclado está no spec e no log do caso novo.

A validação foi feita na distribuição montada pelo servidor de provas, sem publicar o runtime Python. A correção ainda precisa entrar na futura distribuição oficial. Não houve deploy nem banco. A MP-39 e a entrega da MP-40 continuam com seus demais gates abertos; este aceite é só da correção e suas regressões.
