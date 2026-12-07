# De novo, de novo!

Trilha **Criação de Jogos · Faísca**, item 5 (proposta Cena Viva de 06/12/2026).

| | |
| --- | --- |
| O que a criança faz | Faz uma dança que se repete e uma música de sinos |
| Blocos novos | repetir, nota, esperar |
| Referência | EI03CO01 |
| Como observar (do guia) | Continua ou inventa o padrão |
| BNCC (marcações do curso) | EI03CO01 |
| Competências socioemocionais | Persistir diante do erro |
| Palco | 2D |

## O que está pronto (rascunho importável no admin)

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json`: a aula, com o jogo pronto, o projeto inicial, o gabarito (os exemplos
  da aula) e os objetivos que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro
  com partes", no modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_andar, sz_cv_esperar, sz_cv_nota, sz_cv_repetir, sz_frame_cv_comecar).
- `de-novo-de-novo-inicio.szproject.json` e `de-novo-de-novo.szproject.json`: o projeto inicial e o pronto.

## O que falta antes de publicar

- Gravar e narrar os dois vídeos (os blocos `plannedVideo` dizem o que mostrar), com as capas.
- O Passo a passo do projeto em PDF, no padrão visual da plataforma (figuras, sem texto para ler).
- Decisão da equipe sobre a experiência antes do conceito novo e sobre um quiz que não dependa de
  leitura (as Diretrizes pedem os dois; a faixa Faísca ainda não lê).
- A ligação com a plataforma (C7b): a Cena Viva liberada na faixa e o editor no jeito da Faísca.
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts`
  com `--trilha docs/aulas-interativas/faixa-faisca/trilha.json` (passos `marcar` e `trilha`; ver
  `docs/operations/cursos-passo-a-passo.md`, "Trilha por faixa").
- O ensaio com crianças da faixa num tablet de verdade (passo 6 da proposta).
