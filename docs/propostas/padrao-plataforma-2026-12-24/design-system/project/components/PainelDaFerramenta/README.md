# Mais opções e painéis da ferramenta

Guarda o que se usa de vez em quando, ao lado do trabalho.

## Quando usar

- **Usar:** Em "Mais opções", na missão do plano e em "Minha ideia".
- **Não usar:** Para uma decisão (é a janela) ou para o que se usa a toda hora (fica na barra).

## Como é

- **Partes:** O nome, o Fechar e grupos com título: cada opção tem desenho, nome e, quando precisa, uma frase. Um painel de cada vez: abrir um fecha o outro. A missão fechada vira uma linha no pé, com "Ver a missão".
- **Texto:** O nome diz o que acontece: "Baixar o projeto", "Mudar tema".
- **Para todos usarem:** Esc fecha e o foco volta para o botão que abriu. O que o painel cobre fica parado.

## O que muda por faixa

O tamanho e as opções que a faixa tem. No celular o painel ocupa a tela embaixo da barra.

## No código

- **Peça:** `PainelDoEditor`, `Opcoes`, `Opcao`, `PainelComResumo` e o lugar deles (`LugaresDoPainel`, `LugarDoPainel`), em `packages/ui/src/kids`. No Pinta, no Molda e no Pensa, `PainelDaFerramenta` (com `ouvir`, `quieto` e o `pe` do botão de guardar), os nomes de `PAINEIS_DA_FERRAMENTA` e os `ApoiosDaFerramenta`; `usePainelAberto()` diz se há um aberto
- **Substitui:** Os menus de três pontos das ferramentas e o painel da missão
