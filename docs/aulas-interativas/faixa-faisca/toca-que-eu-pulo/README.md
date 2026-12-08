# Toca que eu pulo

Trilha **Criação de Jogos · Faísca**, item 3 (proposta Cena Viva de 06/12/2026). O item 1 é o
curso do Pinta "Meu primeiro desenho no Pinta", que já existe e entra na trilha à mão, antes dos 7.

| | |
| --- | --- |
| O que a criança faz | Toca no personagem e ele faz um som e muda de cara |
| Blocos novos | tocar, som, cara |
| Referência | EI03CO08, EI03CO09 |
| Como observar (do guia) | Relaciona o toque ao efeito |
| BNCC (marcações do curso) | EI03CO08, EI03CO09 |
| Competências socioemocionais | Reconhecer o que sente |
| Palco | 2D |

## O que está pronto (rascunho importável no admin)

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json`: a aula, com o jogo pronto, o projeto inicial, o gabarito (os exemplos
  da aula) e os objetivos que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro
  com partes", no modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_andar, sz_cv_cara, sz_cv_pular, sz_cv_som, sz_frame_cv_comecar, sz_frame_cv_tocar).
- `toca-que-eu-pulo-inicio.szproject.json` e `toca-que-eu-pulo.szproject.json`: o projeto inicial e o pronto.
- Na plataforma (C7b, na staging desde 08/12/2026): a Cena Viva liberada na faixa, o editor no jeito
  da Faísca e a nova criação com a escolha do palco.

## O que falta antes de publicar

- Gravar e narrar os dois vídeos (os blocos `plannedVideo` dizem o que mostrar), com as capas.
- O Passo a passo do projeto em PDF, no padrão visual da plataforma (figuras, sem texto para ler).
- Decisão da equipe sobre a experiência antes do conceito novo e sobre um quiz que não dependa de
  leitura (as Diretrizes pedem os dois; a faixa Faísca ainda não lê).
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts`
  com `--trilha docs/aulas-interativas/faixa-faisca/trilha.json` (passos `marcar` e `trilha`; ver
  `docs/operations/cursos-passo-a-passo.md`, "Trilha por faixa").
- O ensaio com crianças da faixa num tablet de verdade (passo 6 da proposta).
