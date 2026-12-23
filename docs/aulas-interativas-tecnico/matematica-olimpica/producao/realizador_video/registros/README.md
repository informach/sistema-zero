# Registros: revisão da Matemática do Realizador (22/12/2026)

Consultas, retratos e a orientação usada na revisão dos vídeos e dos jogos do Realizador. As decisões, a evidência e as tabelas dos casos próprios estão no [REVIEW](../../../../../aulas-interativas/realizador/matematica-olimpica/producao-flat2d/REVIEW.md); o alinhamento com a BNCC, o Enem, os vestibulares, os concursos e as olimpíadas, no [ALINHAMENTO](../../../../../aulas-interativas/realizador/matematica-olimpica/producao-flat2d/ALINHAMENTO.md).

| Arquivo | O que é |
| --- | --- |
| `ORIENTACAO-DOS-MODULOS.md` | A orientação comum que cada módulo (`m1.py` a `m11.py`, `rv1-casos.ts` a `rv11-casos.ts`) seguiu: o público, o André e a Débora, as regras, as leituras, o jogo, os vídeos, o Zappy, os testes e as revisões parciais. Vale para quem for mexer depois. |
| `catalogos-antes.json` | O retrato (SHA-256 por momento) dos catálogos das 7 faixas antes da revisão. Uso: `bun ../catalogos.ts --comparar catalogos-antes.json` (só momentos `realizador/` podem mudar). |
| `estatisticas_antes.py` | Consulta: os números do curso antes da revisão (clipes, palavras, "pause o vídeo", aberturas repetidas, tags de voz, títulos e objetivos em molde, Na tela genérico, Rever com resposta, resultados do jogo ditos no vídeo), lidos do commit `10192feed3`. São as evidências da seção "O curso inteiro" do REVIEW. |
| `repetidos.ts` | Consulta: os momentos do Realizador que repetem o caso de outra faixa ou de um protótipo (mesma mecânica, mesmos números) e os que se repetem dentro do próprio Realizador. `--base` olha os protótipos; `--aulas 1-6` recorta; `--falhar` sai com erro se houver algum. |
| `jogo.ts` | Consulta: o jogo de uma aula como o curso usa e a fala do começo de cada momento das outras faixas, dos protótipos e das outras aulas do Realizador com a mesma mecânica. |
| `ditos.py` | Consulta: se um número é dito nos clipes de uma aula, com a régua do `checar.py`. |
| `falas.py` | Consulta: a fala, as imagens e o último quadro dos clipes das aulas pedidas. |
| `juntar_review.py` | Uso único: juntou as revisões de cada módulo (`REVIEW-mN.parcial.md` e `ALINHAMENTO-mN.parcial.md`) no `REVIEW.md` e no `ALINHAMENTO.md` e apagou os parciais. Rodar de novo não faz nada. |

As consultas não escrevem nada. O que confere o resultado e deve ser rodado a cada mudança está no README da pasta [`producao-flat2d`](../../../../../aulas-interativas/realizador/matematica-olimpica/producao-flat2d/README.md).
