# Ajustes da ferramenta

Os botões pequenos que mudam o que está escolhido: grossura, girar, copiar, contorno.

## Quando usar

- **Usar:** Ao lado do trabalho, na coluna e nos painéis. Para o que se faz de vez em quando num pedaço da tela.
- **Não usar:** Para o próximo passo da tela (é o botão amarelo) nem para guardar um painel (é o azul).

## Como é

- **Partes:** Desenho e palavra lado a lado, a palavra embaixo ou só o desenho, com o nome para o leitor de tela. Um embaixo do outro, em duas, três ou quatro colunas, numa linha, ou juntos num fundo só, que é o jeito das tarefas (Desenhar, Animar, Conferir). O `Pedaco` dá nome a um trecho da coluna e, com `abre`, abre e fecha com um selo do que tem dentro.
- **Texto:** Um verbo ou o nome da escolha: "Copiar", "Só o contorno". O vermelho é só para tirar.
- **Para todos usarem:** O escolhido é dito pelo leitor de tela. O grupo tem nome. Alvo de 44 ou mais.

## O que muda por faixa

O tamanho. Do Arquiteto em diante os pedaços da coluna abrem e fecham.

## No código

- **Peça:** `Ajuste`, `Ajustes` (com `colunas` ou `juntos`), `Pedaco` e `NomeDoPedaco`, em `packages/ui/src/kids/tela-da-ferramenta.tsx`; `CampoDeLista`, em `campo.tsx`
- **Substitui:** Os botões pequenos, os segmentos e as abas próprios de cada faixa no Pinta e no Molda
