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
- `<mapas>`: os dados que cada jogo de Matemática (Construtor em diante) carrega no navegador
  (`globalThis.eval('data')`), um `<faixa>-<nivel>.json` por mapa. É opcional: traz a dica do jogo.

## Revisão completa pedida em 24/12/2026: onde parou

Pedido: revisar o conteúdo e a didática das bibliotecas e dos desafios de todas as faixas
(Matemática: OBMEP e Canguru; Educação financeira: OLITEF; Computação: BNCC Computação), com
atenção à facilidade de entender e de executar. É revisão: nada é alterado sem o ok da Helena.
O visual é de outra sessão.

Pronto: a bancada, os textos de todas as bibliotecas e a régua (BNCC e Guia por faixa, programa das
olimpíadas). Falta: terminar as fotos, revisar faixa por faixa, conferir os achados e escrever o
relatório. Nenhuma biblioteca foi revisada ainda.

Já visto, a confirmar na revisão:

- Vila das Moedas (Explorador): o enunciado "Coloque a maçã na cesta e veja a carteira." some quando
  a criança toca na maçã e vira "Quantas moedas sobraram?". Não dá para rever a primeira frase, e a
  tela já mostra "Sobram 4". A mesma troca (`ask` e depois `q`, ou `q` e depois `ask`) existe em
  Finanças do Construtor em diante.
- Matemática do Inventor, Intermediário: 64 dicas do jogo mostram o nome interno da família
  ("Procure a relação central desta família: principio multiplicativo.").
- Matemática do Construtor: muitas dicas são só "Leia de novo: o que a pergunta quer saber?".
