# MP-21/22: SDK preparado antes do código autoral

## Escopo e resultado

Lote da frente principal sobre `8463562f8`, conforme o [plano de preparação](../../superpowers/plans/2026-12-04-multiplayer-preparacao-sincrona.md). A preparação síncrona valida as regras e a projeção da própria participação antes de devolver a API. O bootstrap pode publicar essa API antes do próximo script clássico da criança, registrar eventos e esperar a ponte real sem transformar os scripts do projeto.

O executor conserva `ready`, início e descarte. Antes da conexão, pedidos retornam falso e não ficam guardados para reenvio. Início só ocorre por ação explícita do executor depois da conexão real. Cancelar durante a espera rejeita `ready` imediatamente e libera também a ponte que chegue depois. As fábricas assíncronas existentes continuam recusando um cancelamento ocorrido antes de devolver o objeto.

**Isso não conclui as MP-30 à MP-38.** A prova de bootstrap usa um quadro opaco e a casca canônica reais, mas é uma fixture. O produto ainda precisa instalar esse bootstrap na prévia, fornecer os vínculos nativos dos motores e completar Python, publicação e servidor. A fixture recusa chamadas de vínculo de motor; não fornece uma implementação vazia como substituto do motor.

## Implementação

- O SHA-256 síncrono que já calculava CSP/SRI no Estúdio foi movido para o subpath direto `@sistemazero/core/security/sha256`. O Estúdio mantém seus exports anteriores. A implementação é única, portátil e sem dependência de serviço ou de Node no código do produto.
- `captureBridgeCodec` confere o mesmo digest hexadecimal das regras canônicas e conserva o fio v2. `prepareConfirmedAuthoringView` prepara a vista de forma síncrona; a fábrica assíncrona anterior conserva seu checkpoint de cancelamento.
- `prepareAuthoringSession` recebe a promessa da ponte real. Consultas iniciais e inscrições já funcionam, usando uma confirmação real capturada. Não há abertura de rede no import nem ticket/URL no programa autoral. O objeto autoral mantém os mesmos 31 nomes e aliases.
- A fonte local da execução fornece `initial`: uma cópia da confirmação da própria participação obtida do Worker. Ela não expõe o estado integral da sala. Reset ou revogação também impedem usar o getter para preparar outro documento.
- A prova nova conecta essa fonte ao SDK com kernel, Worker e MessageChannel reais: jogador 1 vê suas próprias entidades privadas, a equipe passa de 25 para 50 no tick real, a cópia não altera a fonte e reset revoga consultas e vínculos uma vez.

## Revisão e correções

1. A primeira versão das fábricas assíncronas podia devolver um objeto já cancelado porque a preparação ficou síncrona. Os testes anteriores reproduziram duas regressões. As fábricas agora conferem a vigência depois da espera e mantêm o contrato de cancelamento.
2. O novo teste de uma ação após fechamento esperava falso, mas o contrato da ponte recusa esse pedido com erro. Corrigi a expectativa, sem alterar a política da ponte.
3. Métodos de uma porta recebida depois do bootstrap ainda podiam passar por `Function.bind` ou por métodos de `MessagePort.prototype` alterados pelo autor. A revisão reproduziu a captura nos navegadores. Agora os métodos nativos são capturados antes do código autoral e a porta física só é usada pela fachada privada.
4. A entrega tardia também foi protegida contra hooks em `Promise.then`, getters de `MessageEvent` e `Symbol.hasInstance`. O leitor usa getters nativos capturados, e não entrega o evento de transferência ao getter do autor. A checagem da porta não chama um `hasInstance` mutável. Registros privados são congelados, sem protótipo, para não passar por um getter `Object.prototype.then` do programa.
5. O Firefox com isolamento de site não oferecia o DOM interno dessa casca ao leitor do Playwright. A execução e a pintura eram reais e corretas. Os novos casos agora observam seis pixels nativos nos três navegadores: projeção própria, porta protegida, pedido posterior encaminhado, consulta antes do próximo script, pedido antecipado recusado e início único. Não foi desligado o isolamento nem acrescentado um resultado fabricado pelo pai.
6. Os tipos do Estúdio recusaram getters possivelmente ausentes dentro do callback. A captura agora devolve uma função tipada depois de conferir sua existência, sem cast e sem fallback.

A prova adversarial altera os protótipos somente depois da preparação do bootstrap. Alterações de métodos, getters e promises precisam continuar sem observar a porta ou a capacidade tardia. A proteção continua sendo por execução; não amplia as quatro operações de transporte, os limites do codec ou a autoridade do cliente.

## Evidências finais

**Árvore de QA:** `12c77c70f5858d51f83cd4174b4e1b05172cde91`.
**Run:** [47325783883](https://github.com/informach/sistema-zero/actions/runs/47325783883), concluído com sucesso.

| Conferência | Resultado |
| --- | --- |
| Cliente completo, kernel e MessageChannel reais | 76 testes, 5.071 asserções, zero falhas |
| SHA independente de Node/WebCrypto, padding, Unicode e 1 milhão de bytes | 4 testes, 39 asserções |
| Contrato CSP/SRI existente | 5 testes, 5 asserções |
| Bootstrap existente | 40 testes, 147 asserções |
| Orçamento do pacote inicial | 1 teste, 53 asserções |
| Compilador existente | 38 testes, 124 asserções |
| Fonte local e SDK pelo Worker/portas | 8 testes, 49 asserções |
| Participação e confirmação do Worker | 4 testes, 107 asserções |
| Total Bun desta rodada | 176 testes, 5.595 asserções, zero falhas |
| Tipos completos | Core, cliente, Estúdio e studio-runtime aprovados |
| Formatação e geração | Biome e oito conferências canônicas aprovados |
| Navegador nativo, um worker | 48 casos aprovados, Chromium/Firefox/WebKit, 1,8 minuto |

O navegador ainda roda os 36 casos anteriores, inclusive cem trocas de execução por caminho e navegador, fontes/janelas adversariais e versões antigas recusadas. Os 12 casos acrescentados conferem preparação e os ataques a protótipos, nos dois caminhos e nos três navegadores.

**Controle negativo:** antes da rodada positiva, somente o leitor de janela foi substituído pelo do commit `8630f091d01ff97d35b9d24d8feb90005ba645cd`. A prova do Chromium encontrou o pixel vermelho de captura e reprovou o único caso selecionado, como exigido. O runner restaurou os bytes finais num `finally` e conferiu a restauração antes de rodar os 48 casos positivos. Essa falha proposital não pertence à contagem da rodada final. O log foi preservado no artefato `multiplayer-sync-sdk-browser`.

Os quatro jobs de tipos e os testes foram executados no CI para não competir com a memória da máquina da dona. Localmente, as comparações SHA e CSP também passaram. Nenhuma conta de QA foi criada no produto e nenhum banco compartilhado foi acessado.

## Próxima integração

Instalar o bootstrap efetivo na prévia antes de qualquer programa autoral, fornecendo apresentação, controles e câmera dos motores reais. Depois completar o módulo Python fornecido e os gates de publicação, admissão, reconexão e fim de direito. O catálogo permanece oculto; não houve deploy.
