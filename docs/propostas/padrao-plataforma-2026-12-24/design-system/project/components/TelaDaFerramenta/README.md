# Tela das ferramentas

É a mesma tela no Pinta, no Molda e no Pensa: a barra no alto, os instrumentos à esquerda, o trabalho no meio e a coluna à direita.

## Quando usar

- **Usar:** Com uma criação aberta. A tela toda é do trabalho.
- **Não usar:** Opção por cima do desenho, medida própria de uma faixa ou outra coluna só para um caso.

## Como é

- **Partes:** A barra; os avisos embaixo dela; os instrumentos; o trabalho, com as opções do instrumento ao lado; a coluna com as cores, o que está escolhido e as partes; o rodapé com o Zappy. O painel aberto pela barra fica no lugar da coluna. No tablet em pé a coluna desce para baixo do trabalho. No celular tudo rola junto, os instrumentos ficam presos embaixo com desenho e palavra, e "Carinhas" e "Pronto!" ficam perto do trabalho.
- **Texto:** O Zappy diz uma coisa por vez, no rodapé ou no alto do trabalho.
- **Para todos usarem:** A tela tem nome e título. Com uma janela aberta, o que fica atrás para.

## O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | O Zappy fica no alto do trabalho, com o Ouvir. |
| Explorador | O Zappy fica na coluna, com o Ouvir. |
| Construtor | O Zappy desce para o rodapé. |
| Inventor | Entram as tarefas em cima do trabalho: Desenhar, Animar, Conferir. |
| Arquiteto | A coluna ganha pedaços que abrem e fecham. |
| Visionário | Igual ao Arquiteto. O Zappy só aparece quando a pessoa pede. |
| Realizador | As ferramentas originais, com a mesma barra e as mesmas janelas. |

## No código

- **Peça:** `TelaDaFerramenta` (o `nome` é obrigatório) e `LadoDaFerramenta`, em `packages/ui/src/kids/tela-da-ferramenta.tsx`; `LugarDaFerramenta` e `LugarDoFim`, em `lugar-do-painel.tsx`; `ZappyDaFerramenta`, `RodapeDaFerramenta` e `VozDaFerramenta`, em `galeria/voz.tsx`; `useLargura` e `LARGURA_DO_CELULAR`, em `largura.ts`
- **Substitui:** As telas próprias do Pinta, do Molda e do Pensa em cada faixa
