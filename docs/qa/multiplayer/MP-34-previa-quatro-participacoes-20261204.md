# MP-34: quatro participações pela fábrica montada

Em 04/12/2026, a frente principal qualificou o primeiro caminho do Jogo 2D entre a fábrica registrada por um `PreviewIframe` realmente montado, o programa salvo, quatro documentos opacos, SDK, ponte e Worker reais. Este é um aceite de componente local. As MP-30 a MP-38 continuam abertas.

## Caminho conferido

A bancada monta os stores e provedores reais do Estúdio. Uma edição pendente acrescenta um marcador ao programa; a preparação só aceita o snapshot depois da drenagem e do recibo do serviço de salvamento. O adaptador de armazenamento é de teste, explicitamente. A coordenação do salvamento e a fábrica são as do produto.

O compilador real recebe o programa normalizado e o hash do WASM qualificado. O descritor de compilação é um inventário controlado de teste; não é uma liberação assinada nem uma autorização online. A preparação confere os campos que constituem a fonte contra o artefato compilado. Nenhum runtime é injetado por outra receita na bancada: cada documento vem da fábrica montada.

Cada participação tem um sinal e uma execução próprios. A ligação usa o evento nativo de carregamento, `bindLoadedMultiplayerFrame` e a porta real. O programa associa seu sprite nativo, usa os controles, acompanha sua própria câmera e registra o evento de início. Uma função global do programa continua acessível no documento clássico.

Três cenários passaram nos três navegadores:

- Movimento por teclado real. Depois de pelo menos 60 ticks em funcionamento, a sala é drenada para conferir as quatro poses nativas contra o estado confirmado pelo kernel.
- Encerramento das quatro execuções. Os quatro quadros saem e as cinco instâncias do kernel são liberadas.
- Saída de uma participação. As outras três continuam recebendo estados, a contagem de instâncias passa de cinco para quatro, o Jogador 2 ainda se move pelo teclado e o encerramento final libera o restante.

## Revisão e provas

- [Primeira rodada f2f679768](https://github.com/informach/sistema-zero/actions/runs/47434290207): cinco casos passaram e um falhou no WebKit. A interrupção aconteceu durante uma captura de página inteira de cerca de 299 ms, acima da supervisão de 100 ms. A captura agora ocorre depois da drenagem do estado. Nenhum limite ou código do simulador mudou. O movimento continua sendo testado em tempo real antes disso.
- A revisão também corrigiu o encaminhamento de uma exceção da ligação ao chamador e retirou um controlador de ciclo de vida que não possuía nenhum recurso.
- [Rodada e8b4aade6](https://github.com/informach/sistema-zero/actions/runs/47436543994): nove casos nos três navegadores, mais nove execuções no WebKit; tipos completos do Estúdio e Biome aprovados.
- A inspeção visual encontrou texto escuro no fundo escuro da bancada. A classe inexistente `text-sz-text` foi trocada pelo token oficial `text-sz-fg`. [A rodada 32bbb80bb](https://github.com/informach/sistema-zero/actions/runs/47437810586) aprovou novamente os nove casos e o Biome, com capturas legíveis.
- [Qualificação final d1c5608ea](https://github.com/informach/sistema-zero/actions/runs/47439045725): nove casos pela configuração normal do Playwright, com o playground também aberto e sem retries; Chromium, Firefox com isolamento de sites e WebKit. A nova prova está incluída nas listas normais dos três navegadores. Biome aprovado.

Os sete arquivos finais foram comparados por blob com `d1c5608ea5c8c325f79d3795fa0c1e811ebe8d26`. Em relação à árvore tipada `e8b4aade6`, a diferença é apenas a classe CSS e duas expressões regulares de seleção do Playwright. Nenhuma assinatura ou contrato tipado mudou. As capturas abaixo são da rodada de conferência visual `32bbb80bb`, com a mesma fonte da bancada, copiadas sem edição.

[Chromium](evidence/mp34-editor-four-20261204/chromium.png), [Firefox](evidence/mp34-editor-four-20261204/firefox.png), [WebKit](evidence/mp34-editor-four-20261204/webkit.png).

## Limites do aceite

Não há admissão online, servidor remoto, publicação ou catálogo liberado. A bancada não modifica código de produto, Core ou gerados. Este programa não qualifica as 31 operações, Python, outros motores, troca de projeto, reconexão, os cem recomeços ou todo o acesso a dados privados. Esses critérios continuam pendentes no plano. Os materiais deste programa estão vazios; a conservação de metadados tem sua prova anterior no [recibo do documento nativo](MP-34-documento-nativo-20261204.md).
