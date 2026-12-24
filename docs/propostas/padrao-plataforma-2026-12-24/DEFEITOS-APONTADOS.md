# Defeitos de acabamento apontados pela Helena em 24/12/2026

Vistos nos jogos de Computação da Faísca. Causas lidas no código da `origin/staging` (`82f415fbe8`).

| Defeito | Causa | Regra no padrão |
| --- | --- | --- |
| O "check" do Conferir sai preenchido | `packages/community-kids/public/computacao-faisca/style.css:544`: a regra que pinta o ícone de botões só com ícone também pega o Conferir, porque texto solto não conta como elemento | Ícone de traço nunca recebe preenchimento |
| Zappy no desenho 3D antigo | `packages/community-kids/src/components/kids/computacao/tela.ts:66`: os jogos carregam `/zappy/*.webp`, o desenho antigo | Zappy sempre flat 2D, animado quando couber |
| Bico do balão solto | `packages/community-kids/public/computacao-faisca/style.css:376`: a ponta é um quadrado girado sem borda | O bico tem a mesma borda do balão |
| A voz muda no meio do jogo | Provável, ainda não confirmado: quando o áudio da frase não vem do servidor, `use-narracao-zappy.tsx` usa a voz do navegador | Nenhuma fala do Zappy sai em outra voz; as falas dos jogos ficam geradas antes |
| A Bia em outro desenho | Cena própria do jogo "A campainha" (Intermediário) | Nas cenas entram Dedé e Debinha em flat 2D |

Os jogos de Computação são pacotes separados em `public/computacao-*`, com estilo próprio, fora das peças do app.
É por isso que consertar um não conserta os outros.
