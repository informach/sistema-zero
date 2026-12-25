# O padrão da plataforma no código

Aprovado pela Helena em 24/12/2026: visual das sete faixas, lista do que muda de função, Faísca no Mural (ver, reagir e pôr o próprio jogo com um adulto) e baú fora do limite diário de moedas. O pedido dela: código bem organizado, tudo padronizado e fiel ao design system e aos canvases.

- **Como tem que ficar:** design system "Sistema Zero Kids" e os sete canvases. Fontes no repositório: `docs/propostas/padrao-plataforma-2026-12-24` (régua, peças, páginas) e `docs/propostas/faixas-no-padrao-2026-12-24` e `faisca-uniformizacao-2026-12-24` (as telas).
- **O que muda de função:** `docs/propostas/faixas-no-padrao-2026-12-24/mudancas`. O que não está lá fica como é hoje.

## Regras da implantação

1. **Uma peça por função**, em `packages/ui/src/kids`, com o nome da ficha do design system. Não existe peça "do Explorador" nem "do Arquiteto".
2. **O tamanho vem da régua** (`regua.ts`, que gera o `regua.css`). A peça só pergunta a faixa quando a ficha diz que muda de forma.
3. **Trocar e apagar.** A tela que passa a usar a peça nova apaga a antiga na mesma entrega.
4. **A trava só diminui.** Um teste conta, por arquivo, os desenhos antigos que ainda existem. Número novo ou maior reprova.
5. **Fiel ao desenho.** Cada tela é fotografada e comparada com a prancha dela, no computador, no tablet e no celular, antes de ser dada como pronta.
6. **Nada de função some.** Comportamento, acesso, textos lidos e testes de hoje continuam, a não ser o que está na lista de mudanças.
7. **Um lote por vez na staging**, com a CI verde e o desempenho medido antes e depois. Produção só quando a Helena pedir.

## Lotes

| Lote | O que entra | Situação |
|---|---|---|
| 1 | Régua das sete faixas, peças de base, página de amostra e trava | em andamento |
| 2 | Moldura: menu, barra do celular, cabeçalho, janelas, avisos, esperas, festas | a fazer |
| 3 | Mural da Faísca e baú fora do limite | a fazer |
| 4 | Início, Aprender, trilha, curso e aula | a fazer |
| 5 | Bibliotecas: mapas, jogos, simulados | a fazer |
| 6 | Criar, galerias e dentro das ferramentas | a fazer |
| 7 | Meu espaço, Mural, Recados, ajuda e Oficinas | a fazer |
| 8 | Entrada, área fechada e limpeza final das peças antigas | a fazer |

