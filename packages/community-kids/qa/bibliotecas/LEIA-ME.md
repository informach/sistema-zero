# Bancada de revisão das bibliotecas e dos desafios

As telas reais do Kids, com os manifestos do repositório e a correção real do Core, num servidor
local em memória. Serve para jogar e fotografar qualquer rodada, das 7 faixas, sem Admin nem login.

```bash
cd packages/community-kids
bun --no-env-file qa/bibliotecas/servidor.ts 5311      # 1. o servidor (108 bibliotecas e provas)
node qa/bibliotecas/navegador.mjs                       # 2. um Chrome só, dividido por todos
node qa/bibliotecas/capturar.mjs <pasta> construtor/financeira/basico   # texto e foto por rodada
bun --no-env-file qa/bibliotecas/textos.ts <pasta> [<mapas>]            # enunciado, retorno e gabarito
```

- Nomes: `<faixa>/<matematica|financeira|computacao>/<basico|intermediario|avancado|desafio|prova-…>`.
- Para jogar por script: `entrar()` de `jogar.mjs` (exemplo no próprio arquivo).
- Arrumou um texto no manifesto? `curl http://127.0.0.1:5311/qa/recarregar`. O que está em `public/`
  é lido a cada pedido. Mudou uma tela ou o `tipo` de uma etapa? `curl '…/qa/recarregar?telas=1'` refaz a
  página sem desligar (uns 30 segundos). Mudou o que o Core confere? Outro servidor, em outra porta, com
  `BANCADA=http://127.0.0.1:<porta>` nos scripts.
- Cada servidor usa 1 GB (o `empacotar.ts` roda à parte, com pico de uns 2,5 GB). Com a memória cheia o
  Chrome cai: desligue o servidor extra assim que terminar.
- Pela trilha: `/bibliotecas/<id>?faixa=<faixa>&trilha=<uuid>` abre o mapa como a etapa da trilha abre.
- `<mapas>`: os dados que cada jogo de Matemática (Construtor em diante) carrega no navegador
  (`globalThis.eval('data')`), um `<faixa>-<nivel>.json` por mapa. É opcional: traz a dica do jogo.

## Revisão completa de 24/12/2026

Revisão de conteúdo e didática das bibliotecas e dos desafios das 7 faixas. Só analisou: nenhuma
atividade mudou. O visual é de outra sessão. Tudo está em
`docs/aulas-interativas-tecnico/qa/review-bibliotecas-2026-12-24/`:

- `RELATORIO.md`: o resultado, a regra da pergunta sempre à vista e a ordem dos consertos;
- `pareceres/` e `achados/`: o detalhe de cada biblioteca, com o lugar, o problema e a sugestão;
- `conferencia/`: a segunda conferência, independente, dos achados graves e altos;
- `CRITERIOS.md`, `OLIMPIADAS.md` e `REGRAS-ATUAIS.md`: a régua usada.

Quem for consertar: a dica escrita no manifesto de Matemática (Construtor em diante) não é a que
aparece no jogo. A do jogo está em `public/mat-construtor/<nível>/` (use os `<mapas>`). Depois de
arrumar, fotografe a rodada de novo e anote em "Consertos já feitos" do `RELATORIO.md`.
