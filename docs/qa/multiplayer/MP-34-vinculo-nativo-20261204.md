# MP-34: capacidade nativa do Jogo 2D

Estado: capacidade nativa local qualificada e revisada. A MP-34 e as MP-30 à MP-38 continuam abertas. Este lote fornece a capacidade privada do motor; não a liga ainda à prévia do produto, ao SDK ou ao servidor.

## Implementação e revisão

O próprio motor valida a identidade do sprite por WeakSet, antes de consultar propriedades. Cada vínculo tem uma geração e guarda os campos de posição, tamanho, velocidade e giro em dados privados. Enquanto ligado, comandos locais não substituem a pose confirmada; o diagnóstico é deduplicado. A porta privada pode aplicar uma pose válida e liberar somente aquele vínculo. Reinício, destruição e descarte invalidam as referências correspondentes.

Objetos forjados, proxies, getters autorais, propriedades seladas, valores não finitos e dimensões negativas são recusados. Os intrínsecos utilizados pela capacidade são capturados antes do programa autoral. A porta não acrescenta método a SZGame2D. A instalação e remoção do registrador no documento real pertencem ao próximo lote.

Na revisão, a posição protegida foi recusada pelo leitor do Investigar, que corretamente não executa getters arbitrários. O ajuste permite ao leitor consultar somente o armazenamento conhecido do motor. A prova específica falha no motor nativo anterior e passa no candidato; getters da criança continuam recusados sem execução.

A revisão também identificou que os descritores construídos após o programa podiam herdar getters de Object.prototype. Todos os descritores internos agora têm protótipo nulo. A prova cobre as seis propriedades do protocolo de descritores e deve falhar na implementação nativa anterior, além de confirmar zero chamadas autorais na versão corrigida.

A primeira composição acrescentava custo ao motor individual e foi recusada por suas duas guardas de tamanho. A solução é uma variante explícita para o executor Multiplayer, construída dos mesmos fragmentos, sem carregar sua implementação no módulo individual. A variante individual preserva os bytes históricos exatos. Nenhum teto de tamanho foi aumentado. A contagem da guarda de templates acompanha agora quatro segmentos reais; a varredura e a proibição de interpolação continuam ativas.

## Evidências em conferência

- Base: `1cd50f637715dca4e018477275720d6fe3f9a9e2`.
- Candidato: `021986136f7dec4314ecfa2799cecfa51df255c4`.
- [Execução de qualificação](https://github.com/informach/sistema-zero/actions/runs/47344244579).
- Os testes negativos substituem temporariamente as fontes por suas versões reais anteriores e comprovam a restauração exata antes da rodada positiva. O controle do motor sem capacidade tem um teste positivo individual e quatorze falhas esperadas. O controle específico da observação usa o motor nativo anterior, sem uma implementação simulada.
- A comparação do runtime individual usa SHA-256 do valor efetivamente importado pelo Bun antes e depois, não somente tamanho ou comparação de arquivo TypeScript.
- O teste de navegador usa o runtime real em um script clássico e Canvas nativo. Confere os pixels, a recusa da escrita local, a retomada após liberação e cem reinícios. Não prova execução do editor, privacidade de protocolo, paridade do kernel nem ausência de vazamento de memória.

A execução final terminou com sucesso. Os quinze testes focados passaram; a regressão completa do Jogo 2D passou com 2.082 testes em 71 arquivos e 48.321 asserções, incluindo esses quinze casos. O typecheck completo do Estúdio passou. Os geradores oficiais e suas conferências passaram e não produziram mudança alguma: o patch de refinamento está vazio, com SHA-256 `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`.

Os seis casos de navegador passaram em Chromium, Firefox e WebKit. Cada motor executou a prova de pixels e cem recomeços, com 200 recusas de referências antigas e um canvas final. Isso não mede retenção de memória. O runtime individual conserva SHA-256 `8a9bccb260de8ffc03200e48c182cd2060c0540fcfbd0df5826d4df1e4162987`, igual ao histórico real.

Todos os arquivos de pacote deste commit foram comparados, byte a byte, com os blobs do candidato qualificado. Só o recibo e as caixas do subplano local mudaram depois da execução. Não houve banco compartilhado, mudança de catálogo ou deploy.

## Próximas dependências

1. Associar o sprite à entidade, definição e geração confirmadas exatas na ponte e na fachada. O vínculo de jogador considera `playerBinding`, com recusa explícita de ausência ou ambiguidade.
2. Integrar controles, câmera, despawn, posse, revogação e ciclo de vida com o SDK real.
3. Instalar a variante e o bootstrap na fábrica oficial do documento e na PreviewIframe; qualificar a prévia real nos três navegadores.
4. Concluir os módulos Python, publicação e dependências online previstas no plano completo. Este recibo isolado não encerra nenhuma dessas etapas.
