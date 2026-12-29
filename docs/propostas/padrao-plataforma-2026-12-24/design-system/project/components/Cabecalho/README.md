# Cabeçalho da página

Diz onde a pessoa está, no mesmo lugar em todas as páginas.

## Quando usar

- **Usar:** Uma vez por página, fora da aula, do mapa e do jogo.
- **Não usar:** Junto de um bloco grande que repete o mesmo título.

## Como é

- **Partes:** Voltar (se houver), título, Ouvir; à direita, os números ou uma ação, e Apoios. No tablet, a ação toma o lugar dos números. No celular, Ouvir e Apoios só com o desenho, a frase e a ação embaixo, e os números na barra de cima.
- **Texto:** O título é o mesmo nome que está no menu ou na porta que levou até ali.
- **Para todos usarem:** Um título principal por página.

## O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Ouvir com a palavra. Sem frase embaixo. |
| Explorador | Entram os números à direita (dias, moedas e XP). |
| Construtor | Ouvir vira só o desenho. Entra uma frase curta embaixo do título. |
| Inventor | Igual ao Construtor. |
| Arquiteto | O Ouvir sai da tela e volta com "Botão para ouvir" em Apoios. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

## No código

- **Peça:** `Cabecalho`, em `packages/ui/src/kids/cabecalho.tsx`. Nas páginas do Kids, use o `AltoDaPagina` (`moldura/alto-da-pagina.tsx`), com o título e o Voltar do `lugares.ts`
- **Substitui:** FaiscaCabecalho, ConstrutorTopo, KidsPageHeader, TopoConvivio, EspacoTopo, QuartoHeader e os títulos soltos
