# Aulas animadas em flat 2D

**Abra a [proposta em HTML](index.html).** São 18 capítulos: a decisão, a análise de 11 vídeos de referência, as três linguagens para as sete faixas, a família em vetor, o rig, a câmera, o movimento, os três pilotos, a produção no EdiSVG e no EdiAula, o acervo, a qualidade e a implantação.

**A família lado a lado com o acervo:** [revisao-visual.html](revisao-visual.html).

## Em uma frase

As aulas novas são narradas no ElevenLabs e animadas em flat 2D, com a nossa família desenhada em vetor, montadas no EdiSVG e finalizadas no EdiAula, sem HeyGen. A primeira onda é Pensamento computacional, Computação, Matemática, Educação financeira e o curso dos pais. Os cursos de criação de jogos atuais ficam como estão até serem substituídos.

## Os três pilotos

| Linguagem | Piloto | Roteiro |
| --- | --- | --- |
| Descobrir fazendo | Computação · Faísca · “Quem vem depois?”, clipes `computacao-faisca-a01-p01` e `-p02` | [aula-1.md](../../aulas-interativas/faisca/computacao/roteiros/aula-1.md) |
| Laboratório de ideias | Educação financeira · Arquiteto · “Para que existe dinheiro?”, clipe `olitef-arquiteto-fundamentos-a01-p01` | [roteiro](../../aulas-interativas/arquiteto/educacao-financeira/roteiros/olitef-arquiteto-fundamentos-a01.roteiro.md) |
| Entender para aplicar | Pais · Pensar também se treina · aula 1, clipe `video-a1-abertura` | [roteiro](../../aulas-interativas/pais/pensar-tambem-se-treina/pensar-tambem-se-treina-aula-1.roteiro.md) |

Os três cursos ainda não têm vídeo gravado: o piloto já é o primeiro vídeo de verdade de cada um.

## Arquivos

- `texto.py`: os capítulos. `gerar-html.py`: monta o `index.html`, com os storyboards dos pilotos (as falas do piloto 3 são lidas direto do roteiro).
- `estudo.css` e `estudo.js`: incorporados no HTML pelo gerador.
- `analise-aprofundada.py` → `analise-videos.json`: as 11 fichas. `videos.json`: inventário e hashes dos originais. `metodo.json`: amostragem por vídeo.
- `gerar-revisao.py` → `revisao-visual.html`.
- `evidencias/`: trechos de 8 s e quadros dos vídeos de referência, para consulta local.

Para regenerar, na raiz do repositório:

```powershell
python art/aulas/flat-2d/gerar-prototipos.py
bun art/aulas/flat-2d/preparar-edisvg.ts
python art/aulas/flat-2d/ilustracoes.py
python docs/propostas/aulas-animadas-2026-12-21/analise-aprofundada.py
python docs/propostas/aulas-animadas-2026-12-21/gerar-html.py
python docs/propostas/aulas-animadas-2026-12-21/gerar-revisao.py
```

O `preparar-edisvg.ts` usa o checkout do Informach Apps em `../informach-apps` (ou a variável `EDISVG_APP`).

## Repositório público

Os trechos e quadros em `evidencias/` são de vídeos de terceiros e servem só para a consulta local. Não versionar essa pasta nem o `.zip` da proposta: o repositório é público.

[Direção de arte](DIRECAO-DE-ARTE.md) · [Produção](PRODUCAO.md) · [Storyboard para o EdiSVG](STORYBOARD-EDISVG.md) · [Referências](REFERENCIAS.md) · [Verificação](VERIFICACAO.md)
