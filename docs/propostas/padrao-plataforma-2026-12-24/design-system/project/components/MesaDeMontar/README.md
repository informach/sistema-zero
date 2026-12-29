# Tela de montar

É a tela de Meu personagem e de Meu quarto: o que a pessoa monta de um lado e as escolhas do outro.

## Quando usar

- **Usar:** No personagem e no quarto, com a `BarraDoEditor` em cima.
- **Não usar:** Nas quatro ferramentas de criar, que têm a tela delas.

## Como é

- **Partes:** A barra, o que está sendo montado, o painel com as famílias, a prateleira e, no pé, no máximo dois botões. Só a prateleira rola. No tablet em pé e no celular o painel fica embaixo, e o que está sendo montado continua à vista.
- **Texto:** "Me surpreenda", "Tirar foto", "Quero por 30". Quando a pessoa só experimenta, a barra diz "Só experimentando".
- **Para todos usarem:** O que está à vista e o painel são duas partes com nome.

## O que muda por faixa

O tamanho, a largura do painel e o que a peça "Peças para escolher" mostra.

## No código

- **Peça:** `MesaDeMontar`, em `packages/ui/src/kids/loja.tsx`; as duas telas usam `MesaDoKids`, em `packages/member-shell/src/components/cosmetics/kids/mesa.tsx`
- **Substitui:** As duas telas do personagem e as duas do quarto
