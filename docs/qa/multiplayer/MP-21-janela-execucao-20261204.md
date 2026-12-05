# MP-21: vínculo da janela de execução

Base: `9be0a79c2`. Este lote prepara o vínculo de uma janela opaca com os endpoints da ponte. Não liga o Multiplayer às prévias do produto nem conclui MP-21/22 ou MP-30–38.

## Contrato implementado

`bindLoadedMultiplayerFrame` só aceita o iframe conectado do próprio anfitrião, com `allow-scripts` e sem `allow-same-origin`. O sinal da execução é obrigatório e seu dono deve abortá-lo antes de mudar o documento. Uma troca posterior de `load` também revoga a capacidade; outra ligação no mesmo iframe retira a anterior.

O handshake usa mensagens pequenas e estritas, nonce da execução, janela emissora exata, origem e `isTrusted`. `hello`, `ready`, `offer` e `bound` não carregam credenciais. Só o `offer` entrega uma porta, uma vez. O `*` necessário à origem opaca nunca substitui a verificação de janela e nonce.

`receiveMultiplayerFrame` deve ser instalado pelo bootstrap oficial antes do programa. Ele intercepta a porta em captura, usa os objetos nativos capturados e só libera o programa depois de o endpoint ficar pronto. O aluno não recebe o `MessageEvent` com a porta. Abort, troca, erro e prazo encerram o handshake e os recursos possuídos. Origem `null` isolada não autoriza nada.

A revisão encontrou dois defeitos nesta implementação nova: procurar o construtor global `MessagePort` depois de executar código autoral permitia que um nome do programa inutilizasse o handshake; conferir apenas `source`/origem permitia que um evento sintético escolhesse uma porta local falsa. Agora o construtor é capturado antes e só eventos nativos são aceitos. Isso não representa isolamento contra toda interferência possível de JavaScript no próprio documento.

## Provas

O [runner final 47267027387](https://github.com/informach/sistema-zero/actions/runs/47267027387), árvore de diagnóstico `bb3a80a61f528aff5c9372213d5210bfa447419e`, aprovou **18 casos em 46,7s**: seis em Chromium, seis em Firefox e seis em WebKit. Cada navegador percorreu cem trocas, com uma tela por execução e zero ao final, cem encerramentos e recusa do estado enviado pela capacidade antiga.

Também conferidos:

- projeção real do próprio destinatário, produzida pelo WASM qualificado das fontes atuais;
- código autoral tentando observar a porta transferida;
- iframe irmão de origem `null` que conhece o nonce;
- origem do pai incorreta e nonce de outra execução;
- substituição de nomes globais e de `stopImmediatePropagation` pelo programa;
- `MessageEvent` sintético com origem e `source` fabricados.

As duas últimas regressões foram executadas contra a fonte anterior `75421fb48`: **duas falhas semânticas**, ambas esperavam abertura válida e recebiam recusa. A fonte corrigida foi restaurada antes da bateria verde; o script de controle confere exatamente as duas falhas esperadas. O script e o workflow de diagnóstico ficam somente na branch `qa/multiplayer-clock-20261204`; não entram na implementação e não substituem o CI obrigatório.

A rodada intermediária `47266410738` aprovou 17/18. O Firefox recusava o `WindowProxy` de outra origem no construtor do evento sintético da fixture, interrompendo-a antes de registrar os callbacks. O trace mostrou o `TypeError`. A fixture agora fabrica `source` pela propriedade que o JavaScript pode sobrescrever, mantendo `isTrusted` falso. O produto não ganhou fallback ou prazo maior para esse erro de teste.

Verificações locais: tipos completos de multiplayer-client com saída 0; tipos do escopo novo de Studio/fixtures/spec com saída 0; codec **10 testes e 78 verificações**, sem falha; `check:validation-profile` sem diferença; Biome e `git diff --check` limpos. A configuração canônica passou a incluir este spec também nas seleções de Firefox e WebKit.

Logs ignorados: `.cache/mp21-window-browser-final.log`, `mp21-window-browser-hardened.log` e `mp21-window-browser.log`. O artefato do runner final conserva os traces do controle negativo.

## Limites para a integração real

A bancada usa iframe direto, CSP sem rede para o jogo, endpoints reais e estados de kernel reais. Seu sink apenas conta intenções; não é servidor Multiplayer nem prova confirmação durável de coleta. Não mede bytes de GPU ou garante contenção de CPU do navegador.

A prévia clássica do produto tem **duas fronteiras**: app, casca canônica de outro site, iframe opaco da criança. Não basta ligar este helper ao iframe externo. A casca do Core deve transportar somente a porta e os envelopes reservados, vinculados à sequência do documento e ao nonce, preservando a validação de origem e janela em cada fronteira. A versão antiga da casca deve falhar fechada para Multiplayer, sem voltar à prévia sem autorização. SDK autoral, Python, revisão aprovada e servidor continuam pendentes.

Nada foi publicado, implantado ou escrito em banco compartilhado. O aceite integral das etapas permanece aberto.
