# Registros: revisão da Matemática do Arquiteto (22/12/2026)

Consultas, retratos e a orientação usada na revisão dos vídeos e dos jogos do Arquiteto. As decisões, a evidência e as tabelas dos casos próprios estão no [REVIEW](../../../../../aulas-interativas/arquiteto/matematica-olimpica/producao-flat2d/REVIEW.md).

| Arquivo | O que é |
| --- | --- |
| `ORIENTACAO-DOS-MODULOS.md` | A orientação comum que cada módulo (`m1.py` a `m6.py`, `qa1-casos.ts` a `qa6-casos.ts`) seguiu: regras, leituras, o jogo, os vídeos, os testes e o review. Vale para quem for mexer depois. |
| `catalogos-antes.json` | O retrato (SHA-256 por momento) dos catálogos das 7 faixas antes da revisão. Uso: `bun ../catalogos.ts --comparar catalogos-antes.json` (só momentos `arquiteto/` podem mudar). |
| `estatisticas_antes.py` | Consulta: os números do curso antes da revisão (clipes, palavras, “pause o vídeo”, aberturas repetidas, tags de voz, títulos e objetivos em molde, Na tela genérico, Rever com resposta), lidos do commit `441778b74c`. São as evidências da seção “O curso inteiro” do REVIEW. |
| `repetidos.ts` | Consulta: os momentos do Arquiteto que repetem o caso de outra faixa (mesma mecânica, mesmos números) e os que se repetem dentro do próprio Arquiteto. `--falhar` sai com erro se houver algum. |
| `jogo.ts` | Consulta: o jogo de uma aula como o curso usa e a fala do começo de cada momento das outras faixas com a mesma mecânica. |
| `ditos.py` | Consulta: se um número é dito nos clipes de uma aula, com a régua do `checar.py`. |
| `falas.py` | Consulta: a fala, as imagens e o último quadro dos clipes das aulas pedidas. |
| `juntar_review.py` | Uso único, já aplicado: juntou as revisões de cada módulo (`REVIEW-mN.parcial.md`) no `REVIEW.md`, por assunto, e apagou os parciais. Rodar de novo não faz nada. |

As consultas não escrevem nada. O que confere o resultado e deve ser rodado a cada mudança está no README da pasta [`producao-flat2d`](../../../../../aulas-interativas/arquiteto/matematica-olimpica/producao-flat2d/README.md).
