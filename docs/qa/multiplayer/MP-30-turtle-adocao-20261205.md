# Adoção nativa Turtle: componente de integração da MP-30

A captura passa a usar a forma real do Turtle, inclusive com a tartaruga oculta ou `tracer(0)`. O renderizador pode adotar os itens reais na apresentação privada, sem manter uma figura duplicada na cena local. Esse componente está aceito; a ligação Frame/Worker e o controlador do interpretador continuam pendentes.

## Implementação e limites

- Geometria e cor têm uma única implementação compartilhada com o motor gerado. Os métodos públicos mantêm assinatura e documentação; o gerador oficial confere seus pontos de inserção. A referência continua fixada no CPython 3.14.2 licenciado.
- A captura lê a identidade e os dados reais da instância e de sua forma, sem receptor falso, mudança temporária de visibilidade ou getter do autor. O modelo local não transporta a posição do mundo nem autoriza uma sala.
- O JSON da forma tem campos exatos, listas copiadas e congeladas, ids únicos e limites de componentes, pontos e tamanho. O renderizador confere a identidade gráfica do ator, os itens existentes, a época da tela e a camada atual. A autorização da entidade/generation do SDK continua sendo responsabilidade da próxima composição.
- A adoção retira os itens da pintura, captura e cliques locais e substitui somente o corpo da réplica. Anel, nome e câmera da apresentação existente permanecem. Uma troca de forma oculta os novos itens antes de sua primeira pintura; uma preparação recusada mantém a aparência anterior. Falha de pintura desfaz a adoção ou troca lógica.
- A época da tela impede reutilizar recibos após `open`/limpeza. Remoção e recriação no mesmo lote também encerram o recibo anterior. Ao perder a entidade, os itens antigos permanecem retirados da cena executável; somente um novo vínculo explícito pode adotá-los. Uma liberação explícita do dono tem semântica própria de desvinculação.
- Imagens usam o bitmap realmente decodificado. O último dono o fecha uma vez; `bye` não fecha uma imagem ainda usada na partida. Recursos ativos e retidos compartilham os limites originais. Há 128 modelos e uma única referência transitória adicional para substituir uma imagem sem destruir a anterior. Não há API pública para entregar bitmaps ao programa ou método de diagnóstico criado para forçar o teste.
- A forma vazia de um composto é válida e não recebe substituto. Mudar para ela não interrompe a posição do mesmo objeto real. Ela e os itens adotados não contam como prova de movimento local em missões.

## Provas finais

[Qualificação `47505130700`](https://github.com/informach/sistema-zero/actions/runs/47505130700), fonte `7fc0d4f944abc56833c205e09cd2c5954cf81151`, terminou com todos os jobs aprovados:

- Tipos completos de Core e Estúdio, Biome global e geradores oficiais sem diferença.
- 96 testes Bun focados, 479 asserções, nenhuma falha ou pulo. Incluem o motor e renderizador existentes, adoção, imagens, orçamento, época, encerramento, troca de forma e preservação da pintura individual.
- 25 casos do componente com CPython real, quatro testes de geometria e 57 casos CPython do backend. Os 2.000 cenários determinísticos comparam os cálculos ao código fixado, com 8.000 comparações de geometria, além das cores. Formas reais atravessam o leitor JavaScript.
- 33 cenários de missão e quatro de saúde no contêiner de produção recém-construído, com Chromium/Pyodide reais e rede desligada. Isso prova a preservação da execução normal do motor, não a instalação do SDK nativo no Pyodide.
- O job canônico `studio-python-extensions`, acrescido da prova nativa, foi executado integralmente. Seus ensaios regionais anteriores somam 26 aprovações e três pulos antigos de outros alvos. A adoção Turtle tem 12 casos aprovados, sem pulo, em Chromium, Firefox e WebKit: pixels da forma capturada no CPython, capa sem a partida, cliques, forma vazia e cem ciclos sem canvas retido no DOM.
- Os 23 caminhos da árvore congelada foram comparados antes do aceite. A receita do novo gate canônico também corresponde à árvore qualificada; deve ser aplicada na integração, preservando as demais alterações do workflow principal.

O registro de canvas e de fechamento de bitmap no Bun usa dublês explícitos. As provas de navegador usam Canvas e pixels reais. Os ciclos comprovam retirada de canvases do DOM, sem afirmar medição total do heap ou da memória da GPU. A troca para forma vazia, a recusa de imagem e a falha de pintura têm provas específicas.

## Achados e correções da revisão

1. Uma imagem recusada podia ser fechada novamente numa segunda tentativa. O teste reproduz duas liberações antes da correção e uma depois.
2. Uma tela sem nenhum vínculo novo agendava um quadro privado desnecessário, quebrando os cinco testes antigos de agendamento. A limpeza vazia deixou de notificar; os testes antigos foram preservados.
3. O item adotado podia voltar à cena local quando a entidade desaparecia. A retirada terminal agora fica ligada à identidade real do ator e acompanha seus novos itens.
4. Uma nova adoção recusada podia desfazer essa retirada terminal. O rollback agora restaura também a retirada anterior.
5. A forma composta vazia interrompia a escrita da pose e era recusada pelo canal gráfico. O ator vivo e sua lista vazia de itens agora são representados corretamente, sem produzir evidência de desenho para a missão. Os dois testes novos falharam antes e passaram depois.
6. A referência bruta a bitmap, usada somente num teste intermediário, foi removida. O teste de vida útil agora atravessa a adoção real.

A primeira rodada (`47503244930`) expôs o agendamento e três erros de tipos, além de um caminho antigo da bancada. A segunda (`47503768693`) passou integralmente. A revisão adicional trouxe o composto vazio e o gate canônico; na terceira (`47504699993`), tipos e esse job passaram, mas a preparação da biblioteca padrão foi recusada corretamente por falta de Node 24 na receita isolada de QA. A quarta corrigiu a receita e repetiu todas as verificações finais, sem relaxar a exigência do runtime.

## O que este aceite não encerra

Faltam o controlador real, capacidade transitória admitida, confirmação do vínculo antes dos callbacks, referência por geração da entidade, poses coerentes com a visão confirmada do Worker, controles/câmera do SDK e instalação/erro/parada no interpretador. As portas dos outros motores Python e a aprovação da distribuição permanecem abertas. O componente não altera o collider, não cria permissão de rede, não instala `sz` importável e não grava sala ou credencial no projeto.

As MP-30 a MP-38 permanecem abertas globalmente. Não houve merge em staging, deploy ou banco compartilhado.
