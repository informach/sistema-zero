# Passo a passo do projeto: O Jogo do Meu Jeito

O caderno visual do curso reescrito em 29/11/2026, na [receita do Passo a passo](../caderno-visual/README.md). É um só, para as oito aulas, anexado na Parte 2 da Aula 1. A versão em texto é o [`passo-a-passo.md`](../../../aulas-interativas/construtor/o-jogo-do-meu-jeito/passo-a-passo.md), gerado com as aulas por `qa/gerar-meu-jeito.ts`.

Saída: [passo-a-passo-do-projeto.pdf](../../../aulas-interativas/construtor/o-jogo-do-meu-jeito/passo-a-passo-do-projeto.pdf). Intermediários, relatório das conferências e um print de cada folha ficam em `tmp/pdfs/meu-jeito/`.

## Como é feito

- **O texto** fica em `caderno-conteudo.json`, montado da fonte editorial das aulas por `montar-caderno.ts`: os mesmos passos, testes, ferramentas do Pinta e blocos de cada parte, e o fechamento copiado do recado da página. Só as legendas dos prints e o que cada ferramenta faz são escritos lá. `qa/meu-jeito.test.ts` reprova um JSON que não seja o que a aula monta hoje.
- **As folhas do Pinta** (Aulas 2 a 5) seguem `meu-primeiro-desenho`: prints com marcas numeradas e os cards das ferramentas com o botão da tela. `capturar-telas.ts` sobe uma página com o bloco de Pinta real do member-shell (`telas-pagina.tsx`), com o bloco `desenho` de cada manifesto, e troca só o desenho inicial pelo desenho de exemplo da aula (`desenhos.ts`). Saem `telas/*` e `telas/marcas.json`.
- **As folhas do Estúdio** (Aulas 1, 6, 7 e 8) desenham os encaixes que mudaram desde a etapa anterior, a partir dos projetos do curso (`projetoJeito`) e das definições oficiais dos blocos (`../construtor-base/blocos.ts`, o mesmo dos Poderes).
- **A capa** (`../caderno-visual/arte/capa-meu-jeito.jpg`) é a cena do jogo, com o cenário da nebulosa e a nave e as pedras de `desenhos.ts` (`gerar-capa.ts`).

## Regerar

```sh
bun docs/aulas-interativas-tecnico/recursos/meu-jeito/montar-caderno.ts
bun docs/aulas-interativas-tecnico/recursos/meu-jeito/gerar-caderno.ts
SZ_CHECK_CHROMIUM=<chromium> node docs/aulas-interativas-tecnico/recursos/meu-jeito/renderizar-caderno.mjs
```

Só quando o Pinta ou o desenho de exemplo mudar:

```sh
SZ_CHECK_CHROMIUM=<chromium> bun docs/aulas-interativas-tecnico/recursos/meu-jeito/capturar-telas.ts
SZ_CHECK_CHROMIUM=<chromium> bun docs/aulas-interativas-tecnico/recursos/meu-jeito/gerar-capa.ts
```

O gerador recusa um kicker com a parte errada e um card ou uma marca com nome que não é o da tela. O render confere fontes, imagens, cores dos blocos e se algum conteúdo invade o rodapé. Uma parte que não cabe numa folha continua na seguinte (`DIVIDIR`, em `montar-caderno.ts`). Depois de mudar texto, prints ou esquemas, olhe as folhas em `tmp/pdfs/meu-jeito/pagina-NN.png`.
