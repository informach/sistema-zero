# Conferência das sete faixas

Data: 24/12/2026. Pedido da Helena: "Você tem que conferir tudo: se tá seguindo o design system direitinho, se tá seguindo o que cada faixa permite.
Tem que conferir isso tudo em todos os canvases, em todas as páginas." Ela não vai olhar mais de mil telas: quem confere somos nós.
O que disparou isto: o Estúdio do Explorador tinha a Ponte (só chega no Inventor), faltavam Compartilhar e Enviar meu projeto, e havia botões
desenhados sem conferir se a biblioteca permite.

## As duas perguntas, em cada tela e em cada faixa
1. **A faixa permite isto?** Cada botão, aba, item de menu, janela, filtro, número, aviso e festa da tela existe no app **para aquela faixa**? Vale o
   código, não a memória nem a tela da faixa vizinha. Falta na tela alguma coisa que o app mostra àquela faixa?
2. **Segue o design system?** Cor, letra, tamanho, canto, vão, ícone, palavra e ordem são os do `../padrao-plataforma-2026-12-24/PADRAO.md`, e a mesma
   coisa tem a mesma cara nas sete faixas e nas outras páginas?

## 1. O que a faixa permite
- App, só leitura: `C:/Users/tocha/projects/sistema-zero-explorador`. Nada de rodar o app, nem suíte, nem typecheck.
- Ferramentas por faixa: `packages/core/src/age-bands/index.ts` (`AGE_BAND_DEFAULT_CAPABILITIES`): Faísca e Explorador têm Estúdio, Pinta e Molda; o
  Construtor ganha Pinta completo, Molda intermediário, Zappy de criação e o Pensa com IA; o Inventor ganha a Ponte; o Arquiteto ganha o Pro e o Molda
  profissional. O quadro do Pensa não depende disso: confira onde ele aparece.
- Menu e páginas: `packages/community-kids/src/components/kids/nav.ts`, `packages/core/src/pedagogical-profiles`, `creator-tools/band-visual.ts`,
  `pedagogical-presentation.ts`, e os componentes por faixa em `packages/community-kids/src/components/kids` e `packages/member-shell`.
- Função que **não** existe no app para a faixa só fica se estiver em `mudancas/<sua área>.md` com as três coisas: o que o Guia diz daquela faixa, a razão de
  design e de uso, e o que melhora. Faltou uma, ou o motivo é só "ficar igual às outras": **tire da tela** e volte ao que o app tem.
- Função que o app tem e a tela não mostra: **ponha**. Isso vale mais do que qualquer economia de espaço.
- Texto: use o do app. Palavra trocada sem motivo volta. "Verificar projeto" e "Enviar meu projeto" são azuis e com esse nome, porque os vídeos pedem por eles.
- Antes de manter um desenho em cima de biblioteca de terceiros (Blockly, xyflow, three, tldraw), veja no código se dá para fazer.

## 2. O design system
- Rode `node gen/confere.mjs --area <página>` (11 segundos). Ele mede as sete faixas e lista: contraste, alvo pequeno, letra pequena, janela fora das três
  larguras, cor fora da paleta e a mesma palavra com outra cor ou outro desenho. Não é sentença: resolva o que for defeito e escreva o porquê do que ficar.
- Rode `node gen/confere-funcoes.mjs` (função antes da hora).
- **Olhe todas as telas da área, nas sete faixas.** `python gen/folha.py saida.png 7 700 --lado Prancha1 Prancha2 …` põe as faixas lado a lado; amplie quando
  houver dúvida. As fotos estão em `shots/<faixa>/` e, da Faísca, em `../faisca-uniformizacao-2026-12-24/shots/`. Procure: coisa solta, amontoada ou cortada,
  buraco no meio, texto que quebra feio, botão principal diferente do da faixa vizinha, ordem trocada, figura fora do estilo (tudo em desenho flat; o Zappy
  animado é o do ediSVG), Dedé e Debinha com a idade errada, a Vivi (não aparece no Kids), "pais", travessão.
- Regras de cor: amarelo segue, verde termina, azul tenta de novo e marca o escolhido, vermelho tira e para, noite chama um adulto. Uma tela tem um botão
  principal só. No Estúdio, Rodar é verde com bandeira junto do palco (Faísca e Explorador) e azul com o triângulo na barra (do Construtor em diante).
- O último botão da barra é "Pronto!" no Pinta, no Molda e no Pensa, e **Compartilhar** (amarelo) no Estúdio, como no app.
- Escadinha: entre faixas vizinhas muda pouco. Visionário e Realizador têm a cara do Arquiteto, com Zappy. No Realizador as ferramentas são as originais.

## Como corrigir
- Conserte **na fonte** (`gen/t*.mjs` da sua área e, na Faísca, `../faisca-uniformizacao-2026-12-24/gen/p*.mjs`), monte e olhe de novo:
  `node gen/monta.mjs [--f faixas] Prancha…`; na Faísca, `node gen/monta.mjs Prancha…` dentro da pasta dela.
- Arquivo da Faísca é dividido entre áreas: mexa só na sua prancha, com a ferramenta de edição, em trechos pequenos. Nunca reescreva o arquivo.
- **Não mexa** em `telas.mjs`, `pecas.mjs`, `faixas.mjs`, `fichas.mjs`, `lib.mjs`, `comum.mjs`, `moldura.mjs`, `estudio-explorador.mjs` nem nos scripts: defeito
  em peça comum vai no relatório, com a linha e a correção proposta.
- Não mude o nome de prancha nem crie prancha sem necessidade (o canvas do Explorador aceita só mais 2 arquivos; o do Inventor, 3).
- Nada de commit, push, envio para os links nem mensagem para outra sessão. Só estas pastas de `docs/propostas`.
- Terminou de corrigir? Rode de novo o `--area` e o `monta.mjs --p <página>`, e olhe as folhas finais.

## O relatório
Escreva em `conferencia/<página>.md`, em português simples, curto:
1. **O que cada faixa permite nesta área**: tabela com a função na linha e as sete faixas nas colunas (sim, não ou como), com o arquivo e a linha do app.
2. **Corrigido**: uma linha por correção, com a prancha e as faixas.
3. **Ficou, com motivo**: o que difere do app ou entre faixas de propósito, e por quê.
4. **Peça comum e dúvida**: o que só o coordenador ou a Helena pode resolver.
Na resposta final, até 25 linhas: quantas telas olhou, o que corrigiu de mais importante e o que falta decidir.
