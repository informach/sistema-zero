# Como fazer: a biblioteca de ajuda da comunidade adulta

## Preparação para o Família

A fonte tem 68 tutoriais. As instruções de acesso, cursos, assinatura e ajuda seguem as telas da Família. O novo guia `primeiros-minha-familia` cobre o cadastro imediato ou posterior, o aparelho e o acompanhamento por perfil. Publicar após comparar as revisões do Admin e conferir os links na área autenticada. Os registros abaixo descrevem as publicações anteriores.

## Publicação de 20/12/2026

O [operador de staging](https://github.com/informach/sistema-zero/actions/runs/50605813573) publicou os 13 tutoriais revisados deste aplicativo. Conferiu os endereços e as revisões do Admin antes da alteração e releu o conteúdo publicado. Os demais tutoriais já correspondiam à fonte. Veja a [conferência do catálogo](../qa/2026-12-20-catalogos-kids-familia.md).

## Revisão de 19/12/2026

Os 67 endereços de tutoriais responderam em staging. A revisão na fonte atualiza 13 tutoriais, preserva os endereços e retira imagens desatualizadas dos passos alterados. Validar o lote antes de publicar no Admin e conferir depois o texto pelo perfil de destino. Uma página que abre pode servir uma revisão anterior. As seções datadas abaixo registram lotes anteriores.

`como-fazer.json` é o conteúdo da biblioteca **Como fazer** da comunidade adulta
(`packages/familia`, páginas `/ajuda` e `/como-fazer`): **8 coleções e 68 tutoriais** curtos, por
tarefa, em português do Brasil. O lote segue a prancha aprovada (Canvas "Comunidade adulta · direção
de arte", quadros Como fazer e Tutorial).

| Posição | Coleção | Tutoriais |
| --- | --- | --- |
| 0 | `primeiros-passos` · Primeiros passos | 8 |
| 1 | `aulas` · Aulas e cursos | 10 |
| 2 | `estudio` · Estúdio | 10 |
| 3 | `pinta` · Pinta | 7 |
| 4 | `pensa` · Pensa | 8 |
| 5 | `molda` · Molda | 7 |
| 6 | `comunidade` · Comunidade e oficinas | 7 |
| 7 | `conta` · Conta e acesso | 11 |

## O formato

É o mesmo `HelpImportBody` do members (`POST /members/admin/adult/help/tutorials/import`), o
formato do **Importar** e do **Exportar JSON** do admin, igual ao do Kids (`docs/como-fazer/`):
`collections` (slug, título, descrição, ícone, tom, posição) e `tutorials` (slug, coleção, posição
e o `draft`, um `HelpTutorialDocument`). Ícones, tons e `toolRef` vêm das allowlists do core
(`packages/core/src/help`). Links entre tutoriais usam `[texto](/como-fazer/<slug>)`.

## As regras da escrita

- Voz de "você", direta e calorosa, para adultos iniciantes. A régua de leitura é a de quem tem de
  50 a 70 anos e está chegando à tecnologia, sem nunca tratar a pessoa como idosa.
- **Os mesmos nomes das duas comunidades** (desde 21/10/2026; Diretrizes Pedagógicas, seção 6,
  "Mesmos nomes nas duas comunidades"): curso → módulo → aula → parte, com os rótulos **Próxima
  parte**, **Partes da aula**, **Verificar projeto**, **Objetivos do projeto**, **Enviar meu
  projeto**, **Enviar de novo**, **Concluir aula** e **Baixar meu certificado**, e o material
  **Passo a passo do projeto**. Quem recebe e responde é **a equipe** (Recados), nunca "o
  professor"; numa oficina ao vivo, quem conduz não tem gênero fixo ("quem conduz", ou o nome).
  "Aventura" só descreve a história de um curso e "fase", um nível real de jogo. "Seção" só quando
  a tela escreve assim (o contador da aula ainda diz **Seção 2 de 5**), e "missão" só onde ela é o
  nome da tela (**Missões** em Seu progresso, as missões do Pensa). "Mural", nunca "Mostra".
- O recurso tem nome, sem "IA" solta: **o Zappy** (o tutor do Estúdio), **o Pensa**,
  **créditos** e **assistente virtual** (o vocabulário da comunidade adulta,
  `packages/familia/CLAUDE.md`).
- No computador, o **menu da esquerda** traz Início, Aprender, Criar e Comunidade. Minha família
  aparece quando há criança. Recados, Ajuda e Conta ficam na parte inferior do menu.
  No celular, a foto ou as iniciais no alto abrem **Você**. O envelope abre **Recados**.
  A aba **Família** aparece embaixo quando há criança. Confira os nomes em
  [nav.ts](../../packages/familia/src/components/community/nav.ts) e na tela de cada perfil.
- Nome de botão, campo ou mensagem **em negrito, do jeito que está na tela**, conferido no código
  atual (`packages/familia`, `member-shell`, `studio` em pt-BR, Pinta, Pensa e Molda). Rótulo
  que só existe para o leitor de tela (`aria-label`, como a alça da lista de aulas) não vai em
  negrito: descreva o que a pessoa vê. Botão e controle é "clique em", nunca "toque" ou "aperte".
- De 3 a 6 passos por tutorial, sem travessão, sem números, prazos ou preços inventados.
- Preserve capturas que ainda correspondem à interface. Ao alterar um passo, confira a imagem
  e o texto alternativo. Retire do rascunho as capturas desatualizadas e prepare novas com dados
  de teste, sem nomes reais, códigos ou dados de cobrança.

## Como validar

```sh
bun docs/como-fazer-adulto/validar.ts
```

Roda o mesmo validador que o members usa ao publicar (`validateHelpCollection`,
`validateHelpTutorial`) e confere o lote inteiro: formato do import, coleções e posições, slugs
únicos, `related` e links que existem, exatamente 68 tutoriais, pelo menos 3 por coleção, de 3 a 6
passos e o vocabulário adulto nos textos que a pessoa lê: os rótulos antigos de navegação e a
concordância errada da troca de nomes (`palavras-da-escola.ts`, a mesma régua das aulas e do Kids),
"professor(a)", "IA" solta, "toque/aperte em" num botão, "Mostra", "senhor", "senhora", "vovó",
"vovô", "idoso" e o tratamento do leitor como criança. A ajuda pode mencionar a criança quando explica ao adulto como cuidar do perfil. As `keywords` ficam de fora, porque a busca precisa achar o que a
pessoa digita ("professor", "seção", "IA"). Sai com código 1 se algo reprovar.

As sugestões de `helpEditorialWarnings` chamam atenção para imagens ausentes e linguagem
comercial. Ao explicar o acesso, use o nome do controle, como **Compras e assinatura**, e diga
como conferir a situação. O tutorial não deve pressionar a pessoa a comprar.

## Como importar

1. No admin, abra **Como fazer** e escolha a plataforma **Adultos** no alternador da barra lateral.
2. Aba **Importar** → **Selecionar arquivo JSON** → escolha este `como-fazer.json`, confira a
   prévia e clique em **Aplicar importação**. O import cria ou atualiza pelo slug e só mexe no
   **rascunho**.
3. Aba **Tutoriais**: abra cada tutorial, acrescente as capturas, use **Pré-visualizar** e depois
   **Revisar e publicar**.

**Publicar em staging e em produção é um passo manual da equipe.** Antes de importar sobre um
ambiente que já tem tutoriais, exporte o conteúdo atual (**Exportar JSON**): o import substitui o
rascunho inteiro de cada slug e removeria imagens ou vídeos que já estejam lá.

## Quando a interface mudar

Quem muda um rótulo de botão procura o texto antigo aqui
(`git grep -n "Rótulo antigo" docs/como-fazer-adulto`), corrige o tutorial no admin, publica de novo
e traz a mudança para este arquivo pelo **Exportar JSON**.
