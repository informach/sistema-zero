# Módulos do curso O Jogo do Meu Jeito

**Reescrito em 29/11/2026** no padrão dos Poderes do Construtor: tudo dentro da aula, sem abas externas nem galeria. O que a criança vê, o cadastro e os módulos estão no [modulos.md da pasta do curso](../aulas-interativas/construtor/o-jogo-do-meu-jeito/modulos.md) e no [README](../aulas-interativas/construtor/o-jogo-do-meu-jeito/README.md), gerados junto com os manifestos. As revisões anteriores (a galeria `entrega-galeria-v6`, as 14 experiências antigas e o Mapa da Aventura) ficam no histórico do git.

**Título do curso:** O Jogo do Meu Jeito

**Descrição curta:** Desenhe a sua nave e as suas pedras no Pinta e coloque os desenhos, animados, no seu jogo.

Extra do posto Construtor(a) (`o-jogo-do-meu-jeito`, adulto `o-jogo-do-meu-jeito-adulto` pelo mesmo conteúdo, em `COMMON_COURSE_SLUGS`). Oito aulas, 50 partes, 42 vídeos planejados, oito experiências com cenas novas `jeito-*`, oito quizzes de previsão (24 cenas `jeito-*` e uma pergunta sem cena em cada um) e 72 objetivos de projeto nas partes de Estúdio. Uma entrega por aula, com o quiz depois dela; sem certificado nem publicação obrigatória.

## As aulas

| Aula | Ferramenta | Experiência (cena) | Entrega |
| --- | --- | --- | --- |
| 1. Um jogo do seu jeito | Estúdio | A aparência e a regra (`jeito-aparencia-regra`) | O cenário e o título trocados, com as regras de sempre |
| 2. A sua nave em pixel art | Pinta, pixel 32 | A grade de pixels (`jeito-pixel-grade`) | A nave desenhada com o espelho, o balde e a luz |
| 3. O motor que pulsa | Pinta, a mesma cadeia | Os quadros da animação (`jeito-quadros`) | O fogo em dois quadros, na animação `voando`; preenche a vaga `minha-nave` |
| 4. Um asteroide com formas | Pinta, vetor 64 | Formas de vetor (`jeito-vetor-formas`) | A pedra com a Caneta, as curvas e as crateras |
| 5. Chamas atrás, crateras que mudam | Pinta, a mesma cadeia | Camadas e crateras (`jeito-camadas`) | A chama atrás da pedra e as crateras em dois quadros (`girando`); preenche `minha-pedra` |
| 6. A sua nave no jogo | Estúdio, vaga `minha-nave` em `add` | A folha de quadros (`jeito-folha-quadros`) | A nave com a imagem, a folha de 32 × 32 e a animação; a caixa de 75% fica |
| 7. As suas pedras nascem animadas | Estúdio, as duas vagas | Pedras que nascem animadas (`jeito-pedras-animadas`) | A folha de 64 × 64, a pedra com nome e imagem, animada ao nascer, com a caixa de 100% |
| 8. Teste e compartilhe | Estúdio, as duas vagas | A versão publicada (`jeito-versao-publicada`) | A descrição do jogo e a partida inteira, com as regressões completas; compartilhar opcional |

Debinha nas aulas ímpares, Dedé nas pares. O Estúdio usa a cadeia `o-jogo-do-meu-jeito` (o jogo passa de aula em aula), nível `iniciante-2d`, só blocos, com a paleta do jogo final (`blocos.json`). O Pinta usa as cadeias `meu-jeito-nave` (2 → 3) e `meu-jeito-pedra` (4 → 5): a Aula 3 abre com o envio da 2, e a 5 com o da 4.

## Fontes e geração

Tudo sai de `qa/gerar-meu-jeito.ts`, a partir de `qa/meu-jeito-editorial.ts`, `meu-jeito-conteudo-1-4.ts`, `meu-jeito-conteudo-5-8.ts`, `meu-jeito-experiencias.ts`, `meu-jeito-quiz.ts`, `meu-jeito-projeto.ts`, `meu-jeito-arte.ts` e `meu-jeito-criterios.ts`. As chaves do curso antigo estão congeladas em `qa/meu-jeito-legado.json` e entram no `retireBlockKeys` de cada manifesto. O texto das metas das experiências vem do catálogo da cena (os botões da bancada); a fala, a instrução, as pistas e o Na tela seguem o que a cena mostra.

```sh
bun docs/aulas-interativas-tecnico/qa/gerar-meu-jeito.ts
bun test docs/aulas-interativas-tecnico/qa/meu-jeito.test.ts docs/aulas-interativas-tecnico/qa/meu-jeito-projeto.test.ts
bun docs/aulas-interativas-tecnico/qa/validar-manifestos.ts
python3 docs/aulas-interativas-tecnico/validar-roteiros.py
SZ_CHECK_CHROMIUM=<chromium> bun docs/aulas-interativas-tecnico/qa/meu-jeito-objetivos-navegador.ts
```

O gerador organiza os projetos num navegador (Playwright com Node); sem o Chromium do Playwright instalado, aponte `SZ_CHECK_CHROMIUM` para um Chrome ou Chromium do sistema. De `packages/studio`: `bun test src/blockly/__tests__/meuJeitoEditorial.test.ts src/blockly/__tests__/toolboxRestrict.test.ts`. De `packages/members`: `bun test tests/integration/meu-jeito-import.test.ts` (as oito aulas importadas sobre a galeria antiga e publicadas em ordem, no Kids e no adulto, sem tocar o admin real).

## Importar e publicar

O members, o Kids e o Admin precisam estar com as oito cenas de experiência e as 24 cenas de previsão `jeito-*` no ar. Importar cada manifesto na sua aula (`aula-01` a `aula-08`), no modo preservar, e publicar em ordem, da Aula 1 à 8: a conferência das vagas de arte lê as aulas publicadas, e publicar a Aula 6 antes da 3 é recusado (a vaga `minha-nave` ainda não tem desenho publicado). A entrega mantém o ID do bloco da galeria antiga (as entregas guardadas continuam ligadas a ele), mas vira o bloco novo, sem a galeria: quem estava no meio do curso antigo perde as entregas da galeria como requisito, e a aula passa a pedir as partes novas e a entrega pelo bloco da aula (avisar). Passo a passo completo em [cursos-passo-a-passo.md](../operations/cursos-passo-a-passo.md). Caderno, mídia e publicação continuam pendentes.
