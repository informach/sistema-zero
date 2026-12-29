# Cursos: do cadastro à produção, passo a passo

Guia único para publicar um curso na plataforma e trocar os vídeos depois. Vale para qualquer
computador e para qualquer sessão: comece por aqui antes de pesquisar o código. Os detalhes de
cada mecanismo ficam nos guias citados em cada etapa.

## O fluxo de sempre

1. **Cadastrar no Kids de staging**, com o **vídeo provisório** de 2 segundos e a **capa certa** de
   cada parte. O curso ainda não foi gravado: o cadastro vem primeiro porque é nele que as telas
   do curso são gravadas.
2. **Trocar os vídeos provisórios pelos finais** (gravados e editados), cada um com a sua capa, e
   conferir a base do Zappy (a transcrição do vídeo alimenta o conhecimento dele).
3. **Copiar o Kids de staging para o adulto de staging**, igualzinho.
4. **Levar para produção**: o Kids de staging vai para o Kids de produção e, lá, o Kids de produção
   é copiado para o adulto de produção. O Vimeo tem uma pasta para staging e outra para produção:
   a promoção copia cada vídeo para a pasta de produção.

O conteúdo só vai num sentido: staging manda, produção recebe. Não edite em produção o que vai ser
promovido de novo, porque a próxima promoção substitui.

## Ambientes e serviços

| | Staging | Produção |
| --- | --- | --- |
| Railway (projeto `415d5a1c-5f75-432c-8445-b395d0977ce3`) | ambiente `f634cff6-aafb-4804-8b69-172fad4e946e` | ambiente `19c212a5-85c0-493c-9630-a7a0569e8412` |
| Kids (aluno) | `community-kids-staging.up.railway.app` | `kids.sistemazero.com.br` |
| Adulto (aluno) | o domínio de staging da comunidade | `comunidade.sistemazero.com.br` |
| Admin | o domínio de staging do Admin | `admin.sistemazero.com.br` |
| Pasta do Vimeo | a do Admin de staging (`VIMEO_FOLDER_ID`) | `29469887` "Comunidade Sistema Zero" |
| R2 | `testes` / `testes-privado` | `comunidade-sistema-zero` / `comunidade-sistema-zero-privado` |

- O banco das aulas fica no serviço **`members`**; o token do Vimeo, o do ElevenLabs e as chaves do
  R2 ficam no serviço **`admin`** de cada ambiente. Os scripts leem essas variáveis para a memória
  do processo e nunca as imprimem nem gravam.
- Cada vídeo do Vimeo é privado (`view: disable`), só abre embutido nos domínios da lista do Admin
  daquele ambiente (`embed: whitelist`, `VIMEO_WHITELIST_DOMAINS`) e não deixa baixar.

## Pré-requisitos em qualquer computador

- Bun, Git e o repositório atualizado (`git pull` na `staging`).
- Railway CLI: `npm i -g @railway/cli`, depois `railway login`. O `railway ssh` pede para cadastrar a
  chave SSH na conta na primeira vez.
- Login de admin no Admin de cada ambiente (para os botões citados abaixo).
- Os vídeos finais numa pasta local, com o nome `AulaNN - Parte N.mp4` (o espaço entre "Aula" e o
  número é opcional: `Aula01 - Parte 1.mp4` e `Aula 02 - Parte 4.mp4` funcionam).
- Para regerar capas ou o PDF: Python com `playwright` e o Chrome ou o Edge (ver Etapa 0).

## Etapa 0: os arquivos do curso no repositório

Cada curso tem uma pasta em `docs/aulas-interativas/<app>/<curso>/` (por exemplo
`arquivados/o-jardim-secreto/`). O que cada arquivo é e onde ele entra no cadastro:

| Arquivo | O que é | Onde entra |
| --- | --- | --- |
| `modulos.md` | o cadastro do curso e dos módulos, sempre no mesmo padrão (abaixo) | formulário do curso e de cada módulo no Admin |
| `blocos.json` | todos os blocos usados no curso (2D e 3D) | "Ferramentas que este curso libera no Estúdio": os blocos que a criança ganha ao concluir o curso. Use a união das listas |
| `aula-N.manifesto.json` | a aula inteira: partes, textos, quiz, cenas, Estúdio, vídeos planejados | "Importar roteiro com partes" de cada aula |
| `aula-N.roteiro.md`, `aula-N.md` | roteiro de gravação e texto da aula | fonte do manifesto; não sobe |
| `*.elevenlabs.txt` | falas da professora e dos personagens **nos vídeos** | gravação; não é a voz do Zappy |
| `capas-das-aulas/aula-0N-parte-0M.png` | a capa de cada parte (1672×941) | capa do vídeo da parte no Vimeo e capa da parte na aula |
| `passo-a-passo-do-projeto.pdf` | o caderno do aluno, **sempre** | anexo PDF da aula, sempre marcado como caderno para o Zappy |
| `*.szproject.json` | projetos do Estúdio (inicial e pronto) | já vão dentro do manifesto |
| `publicacao-<ambiente>.json` | o registro do que foi publicado (ids, revisões, pendências) | escreva ao terminar cada etapa |

**O padrão do `modulos.md`** (igual em todos os cursos; `qa/modulos-padrao.test.ts` reprova o que
foge dele):

```markdown
# <Título do curso>

**Título do curso:** <título>            → título do curso no Admin
**Descrição curta:** <uma frase>          → subtítulo
**Descrição longa:** <um parágrafo>       → descrição

## Módulo 1 · <título do módulo>          → um por módulo, na ordem, com " · "

**Resumo:** <resumo do módulo>            → resumo do módulo

### Aula 1. <título da aula>              → a lista de aulas e partes do módulo
```

Cada campo fica num parágrafo próprio. Depois das aulas vêm as notas de produção (posto, o que
preservar do seed, entregas). `scripts/cursos/conferir-curso.ts` compara esses campos com o curso
publicado.

Geradores ficam em `docs/aulas-interativas-tecnico/`:

- **Manifestos:** `qa/gerar-<curso>.ts` (molde em `qa/poder-gerador.ts`). Ele valida o manifesto e o
  teto de 2 MiB da importação.
- **Capas:** `recursos/<curso>/capas-das-aulas/gerar-capas.ts` e depois `renderizar-capas.py`.
  - Molde: o do Jardim ou o do Moedas. Em cima, a ilustração do curso; embaixo, o selo "AULA N DE
    M", o título com a última palavra em amarelo e o cartão com o que a parte pede e "SEÇÃO N DE M".
  - A cor das faixas vem da arte do curso: verde no Jardim, azul do mar no Moedas.
  - Acerte o recorte da ilustração (`top` da `.arte`) para o objeto principal do curso aparecer
    acima da faixa. No Moedas, foi o baú.
  - Só as partes com vídeo precisam de capa (a capa é o pôster do vídeo). O quiz do fim de uma aula
    costuma não ter vídeo.
  - O texto do cartão é uma frase curta, tirada do recado da parte (o bloco `ponte-*` do manifesto).
    O `renderizar-capas.py` reprova texto fora do lugar.
- **Capa do curso:** `recursos/caderno-visual/arte/capa-<curso>.jpg`, o mesmo render da capa do
  caderno.
- **PDF:** `recursos/<curso>/gerar-caderno.ts` e depois `renderizar-caderno.mjs`.
- **Vídeo provisório (o mesmo para todos os cursos):** `recursos/video-provisorio/video-provisorio-2s.mp4`.

## Etapa 1: cadastrar no Kids de staging

Dois caminhos com o mesmo resultado: o script `scripts/cursos/cadastrar-curso.ts` (abaixo, em
"Por script"), que faz os passos 1 a 7 a partir da pasta do curso, ou o Admin de staging, na lente
**Kids**, em Conteúdo → Cursos.

1. **Curso.** Criar o curso (ou abrir o que já existe: os cursos antigos da Jornada do Criador
   nasceram do seed da Jornada, que saiu no lote FK de 07/12/2026, com módulo e aulas reservados).
   - Preencher com o `modulos.md`: título, subtítulo, descrição, capa, nível e trilha.
     O título é só o nome próprio do curso ("O clube das invenções"), nas quatro áreas: a matéria já é o
     nome da trilha, e a faixa tem campo próprio. O subtítulo é uma frase daquele curso, nunca uma frase
     geral repetida em todas as faixas (decisão de 27/12/2026).
     A descrição abre com um caso que está nas aulas ("O pão custa 6 reais, e você paga com uma nota de 10.
     Quanto volta de troco?"), diz o que se aprende e como é a aula, e só então cita a olimpíada. Nunca leva
     recado da equipe: código de prova, "em produção" ou "staging".
   - Em "Ferramentas que este curso libera no Estúdio", marcar os blocos do `blocos.json`.
2. **Módulos e aulas.** No editor do curso, um módulo por linha do `modulos.md`, com o resumo, e as
   aulas na ordem.
   - **Animação do módulo (ediSVG):** todo módulo tem a sua animação, mostrada na página do curso
     no Kids (a comunidade adulta ainda não mostra). `conferir-curso.ts` reprova módulo sem ela.
     Os cursos para os pais (`learner = parents`) não levam animação, e o `conferir-curso.ts` não
     a cobra neles.
     - **Arte:** as artes vetoriais do projeto do curso (os SVGs do `.szproject.json`). Num curso 3D,
       uma versão 2D parecida com os "gêmeos" em SVG dos modelos, que estão no projeto do curso 2D
       correspondente (a Ilha usa os da Chave do Farol), simulando a profundidade: o chão com
       espessura, o personagem que diminui ao ir para o fundo, o objeto que gira pela largura.
     - **Estilo (igual em todos os cursos):** fundo transparente e um chão oval com espessura (grama,
       areia, ilha), com o personagem e os objetos do curso em cima, como no Jardim e na Ilha. Não
       use o cenário inteiro do jogo como fundo: o retângulo vira um quadro duro na página. A
       primeira versão do Moedas usou o cenário praia tropical com uma faixa de contador no alto, e
       a dona reprovou ("um quadrado esquisito"). Peça do cenário que você quiser, como uma
       palmeira, sai do SVG do cenário como arte à parte (a receita do Moedas tem um exemplo).
       Contador ou placar fica no desenho (moedas apagadas que se acendem), sem caixa escura de
       interface.
     - **Tamanho na página:** a trilha do curso põe a animação numa caixa de proporção 9:8
       (`.kids-trail-art`, 250 px de largura no computador), com a animação inteira dentro. Prancheta
       muito mais larga que alta encolhe na caixa. Use perto de 500×400 (Ilha 500×400, Jardim
       500×410, Moedas 500×380) e encha o alto com o desenho, em vez de deixar o céu vazio.
     - **Receita:** `docs/aulas-interativas-tecnico/recursos/<curso>/animacao-dos-modulos.ts` diz o
       curso, o título de cada módulo (igual ao `modulos.md`), as camadas e as trilhas do clipe
       (loop de 4 a 5 s a 30 quadros/s). Modelos: a do Jardim (2D), a da Ilha (3D) e a do Moedas (2D,
       com uma palmeira tirada do cenário e o contador desenhado).
     - **Montar, exportar e cadastrar** (precisa do `informach-apps` ao lado do `sistema-zero`, com
       `pnpm install`, ou `EDISVG_APP` apontando para `apps/edisvg`):

       ```bash
       R=docs/aulas-interativas-tecnico/recursos/<curso>/animacao-dos-modulos.ts
       bun scripts/cursos/animacao-do-modulo.ts --receita $R --passo montar      # art/edisvg/sources/<chave>.edisvg
       bun scripts/cursos/animacao-do-modulo.ts --receita $R --passo exportar    # art/edisvg/exports + imagens de conferência
       bun scripts/cursos/animacao-do-modulo.ts --receita $R --passo cadastrar --ambiente staging
       bun scripts/cursos/animacao-do-modulo.ts --receita $R --passo conferir --ambiente staging
       ```

       - `montar` usa o próprio código do ediSVG (o importador de SVG e a validação do projeto). O
         `.edisvg` abre no ediSVG para retocar à mão, mas o próximo `montar` sobrescreve os retoques.
       - `exportar` roda o exportador do ediSVG num Chromium de verdade. Ele reprova o quadro em 61%
         do clipe se for igual ao primeiro. As imagens de conferência ficam em `.cache/cursos/animacoes/`:
         olhe antes de cadastrar. Elas mostram só o primeiro quadro e o de 61%. Para ver outros
         (o meio de um voo, o recomeço do loop), use o player do ediSVG numa página local:
         `mountWebAnimation(svg, conteúdo, {autoplay: false})` de
         `packages/edisvg/vendor/edi-web-player.mjs`, `advance(segundos)` e uma foto por quadro.
         Rode com o Node: no Windows, o Chromium do Playwright não abre pelo Bun (fica parado).
       - `cadastrar` guarda o arquivo e o pôster no R2 pelo código do Admin e põe no módulo (título e
         resumo continuam os mesmos). Rodar de novo não refaz o que já está igual.
     - **Quando o ediSVG muda a versão do projeto** (o `PROJECT_VERSION` do `informach-apps`, de 27
       para 28 em 24/11/2026), o `montar` regrava o `.edisvg` só com a versão nova. O teste passa a
       acusar que a exportação guardada não é a do projeto atual. Há duas saídas: exportar e
       cadastrar de novo, ou voltar o `.edisvg` à cópia que foi exportada, que fica em
       `.cache/cursos/animacoes/<curso>/<hora>/entrada/`. Na primeira versão do Moedas, voltei à
       cópia exportada; a versão refeita (25/11/2026) já saiu na versão 28 e foi exportada e
       cadastrada de novo.
     - Sem o script, à mão: no Admin, "Editar módulo" → enviar o `.edi-animation.json`.
     - O acervo fica em `art/edisvg/` (`exports/manifest.json`); o teste
       `scripts/cursos/animacao-do-modulo.test.ts` reprova exportação desatualizada.
     - A cópia para o adulto e a promoção levam a animação junto. Animação posta depois da cópia ou
       da promoção só chega lá na próxima.
     - Curso já promovido que ganhou animação depois: depois de aprovada no staging, rode o
       `cadastrar` com `--ambiente production --confirmo-producao`. O script grava o mesmo arquivo,
       só no módulo. Não promova de novo só por causa da animação. A promoção copia outra vez todo
       vídeo que mudou em staging depois da última, porque o recibo do vídeo leva a data de
       modificação. O Jardim e a Ilha foram assim (25/11/2026).
3. **Manifesto de cada aula.** Editor da aula → Dados da aula → "Importar roteiro com partes", com
   o `aula-N.manifesto.json`, no modo "Atualizar pelo manifesto". A importação cria as partes, os
   blocos e os vídeos planejados.
4. **Vídeo provisório e capa de cada parte.** Em cada bloco de vídeo, enviar o
   `video-provisorio-2s.mp4` e, no mesmo editor, a capa da parte (`capas-das-aulas/aula-0N-parte-0M.png`).
   - É **um vídeo do Vimeo por parte**, mesmo sendo o mesmo arquivo, porque a capa pertence ao
     vídeo, e é essa capa que aparece na gravação.
   - O Admin põe o vídeo na pasta e na lista de domínios do ambiente.
5. **Caderno do aluno.** Na aula indicada no `modulos.md`, anexar o `passo-a-passo-do-projeto.pdf`
   e marcar "Passo a passo do projeto para o Zappy". Pôr o anexo no bloco de materiais da parte
   indicada.
   - O passo a passo do projeto é **sempre** o caderno do aluno e fica **sempre** disponível para o
     Zappy, diga o `modulos.md` o que disser (decisão da Helena, 24/11/2026).
   - Sem o Admin: `bun scripts/cursos/base-do-zappy.ts caderno @curso` marca todo PDF do curso e
     publica as aulas que mudaram.
   - O texto do PDF entra na base do Zappy (fonte `student-notebook`) ao publicar pelo Admin ou com
     `base-do-zappy.ts atualizar` (Etapa 2, passo 5).
6. **Voz do Zappy.** Em cada aula, o botão "Gerar a voz do Zappy" ao lado de "Revisar para
   publicar". Ele gera as falas que faltam e reaproveita as que já existem. Detalhes:
   `docs/voz-do-zappy.md`.
7. **Publicar.** Em cada aula, "Revisar para publicar" e publicar; depois, publicar o curso.
   Publicar pelo Admin também manda as transcrições e o caderno para a base do Zappy.
   - **Curso com vaga de arte: publicar as aulas em ordem.** A conferência das vagas lê as aulas
     PUBLICADAS: o jogo que importa um desenho só publica depois da aula que o desenha. Em O Jogo do
     Meu Jeito, publicar da Aula 1 à 8 (a Aula 6 importa `minha-nave`, desenhada na 3; a 7 e a 8
     importam também `minha-pedra`, da 5). Publicar a 6 antes da 3 é recusado (409
     `ART_SLOT_CONFLICT`). Vale também na cópia para o adulto.
8. **Registrar** em `publicacao-staging.json`: os ids do curso, do módulo e das aulas, as partes, os
   vídeos e o que ficou pendente (normalmente, "vídeos finais no lugar dos provisórios").

### Por script: `cadastrar-curso.ts`

O script faz os passos 1 a 7 sem navegador. Ele fala com o `members` de staging pelo `railway ssh` e
usa o código do próprio Admin, fora do Next, para o Vimeo, o R2 e a voz do Zappy. As variáveis do
Admin ficam só na memória. É só staging: a produção recebe o curso pela promoção (Etapa 4). Usado
no Moedas no caminho (25/11/2026).

```bash
P=docs/aulas-interativas/<app>/<curso>
bun scripts/cursos/cadastrar-curso.ts inspecionar --pasta $P   # o curso no staging e o que a pasta tem (só leitura)
bun scripts/cursos/cadastrar-curso.ts aulas --pasta $P         # cria módulos e aulas que faltam e importa os manifestos
bun scripts/cursos/cadastrar-curso.ts midia --pasta $P         # vídeos provisórios com capa, capas, capa do curso e caderno
bun scripts/cursos/cadastrar-curso.ts ligar --pasta $P         # vídeo e capa nos blocos, caderno marcado para o Zappy, valida
bun scripts/cursos/cadastrar-curso.ts vozes --pasta $P         # voz do Zappy (balões, quizzes e experiências)
bun scripts/cursos/cadastrar-curso.ts publicar --pasta $P      # publica aulas, grava módulos e curso e publica o curso
```

Depois do script:
- **Animação de cada módulo:** `animacao-do-modulo.ts` (passo 2).
- **Base do Zappy:** `base-do-zappy.ts atualizar` (Etapa 2, passo 5). Publicar direto no
  `members` pula a sincronização do Zappy.
- **Conferência:** `conferir-curso.ts --provisorio`. Com essa opção, ele cobra o vídeo provisório
  de 2 s em toda parte com vídeo, no lugar do vídeo final.

O que o script lê da pasta:
- `modulos.md`: título, as duas descrições, os módulos com o resumo e as aulas de cada módulo.
- `blocos.json`: os blocos liberados são a união das listas.
- `(prefixo-)aula-N.manifesto.json`: o slug do curso sai do `courseSlug`.
- `passo-a-passo-do-projeto.pdf`.
- `capas-das-aulas/aula-0N-parte-0M.png`: uma por parte com vídeo, isto é, toda parte que tem um
  bloco com vídeo planejado no manifesto.
- A capa do curso: `caderno-visual/arte/capa-<pasta>.jpg` (sem o prefixo `poder-`) ou
  `--capa-do-curso <arquivo>`.

O estado fica em `.cache/cursos/cadastrar/<curso>-staging/midia.json`: os ids dos vídeos e os
endereços do R2. Cada passo pode rodar de novo, e o que já está igual fica como está.

O que o script faz por baixo e o que já se descobriu:
- **O seed traz uma aula só** (a `aula-1` reservada, com título de plano de produção). O passo
  `aulas` cria as que faltam no módulo certo, acerta título e slug da reservada e põe as aulas na
  ordem dos manifestos.
- **Um vídeo do Vimeo por parte com vídeo**, com o nome `<curso> | Aula N Parte M | provisório |
  <data>`. O Admin põe cada um na pasta e na lista de domínios de staging, que já tem o domínio do
  Kids de staging. A capa do Vimeo e o `posterUrl` do bloco são a mesma imagem. No R2 público, o
  nome do arquivo é o sha256 dela, como o `trocar-videos.ts checar` espera. O caderno vai para o R2
  privado (`r2priv:`).
- **O Vimeo às vezes estoura o tempo** no envio de uma capa (`TimeoutError`). Rode o passo de novo:
  ele retoma de onde parou.
- **Vídeo travado em "processando":** um vídeo de 2 s processa em segundos, e o passo espera até
  15 minutos. No Moedas, a parte 2-2 travou, como a Parte 5 do Jardim. Use `--refazer 2-2`: o
  passo apaga esse vídeo no Vimeo e envia de novo. O R2 sobe antes da espera, então um vídeo
  travado não segura o resto.
- **O caderno** vai na aula que tem o bloco de materiais com título "Passo a passo do projeto".
  Ele é anexado já marcado para o Zappy e entra no bloco como o item "Baixar passo a passo do
  projeto".
- **A voz do Zappy** sai do mesmo código do botão do Admin (`falasDaAula` mais `gerarVozes`). O que
  já existe no R2 é reaproveitado sem custo. No Moedas: 45 falas em 18 blocos.
- **Com o vídeo provisório, a base do Zappy fica só com o caderno.** O vídeo de 2 s não tem fala, e
  o Vimeo não gera legenda. O relatório da base aponta "aula com vídeo sem transcrição" até os
  vídeos finais (Etapa 2).
- **Ao publicar,** o curso recebe título, descrições, capa e blocos liberados, e o PATCH leva o
  curso inteiro. O módulo é gravado sem o campo da animação, então a animação já cadastrada fica
  como está.

### Faixa, marcações e trilha por faixa (em cada ambiente)

O curso só aparece numa trilha por faixa com a faixa marcada. A faixa, a área, a BNCC e as
competências socioemocionais ficam no painel **Faixa e marcações** do curso, e a trilha fica em
**Faixas e trilhas**, no Admin.

- **O manifesto não leva as marcações.** Ele é de UMA aula (`isLearningManifest`, versão 5) e o
  importador do Admin não tem campo de curso nem de trilha.
- **A cópia para o adulto e a promoção também não levam.** Marcações e trilhas são dados de cada
  ambiente: faça em staging e de novo em produção, depois da promoção.
- A fonte fica no repositório. O `README.md` e o `modulos.md` de cada curso dizem a faixa, a área,
  a BNCC e as competências. Quando a faixa tem um arquivo de trilha (por exemplo
  `docs/aulas-interativas/faisca/criacao-de-jogos/trilha.json`), ele lista também a ordem dos cursos.

Primeiro curso de uma trilha nova: os 7 cursos da Cena Viva na trilha **Criação de Jogos · Faísca**
(`faisca/criacao-de-jogos/`: oi-gato, toca-que-eu-pulo, o-caminho-da-estrela, de-novo-de-novo, acende-e-apaga,
pega-tres-estrelas e meu-jogo-na-mesa-3d, nessa ordem).

A trilha **Criação de Jogos · Explorador** segue o mesmo caminho, com os oito cursos de
`explorador/criacao-de-jogos/trilha.json`. Ela tem duas aulas por curso (menos O robô explorador, com uma) e
precisa da versão da plataforma de 23/12/2026 no ambiente antes da importação: o quiz usa cenas e personagens novos.

1. **Importar.** Cadastrar cada curso no Kids do ambiente (Etapa 1, passos 1 a 3, ou o
   `cadastrar-curso.ts`), importando o `aula-1.manifesto.json`. O slug do curso é o `courseSlug`
   do manifesto.
2. **Marcar.** Pelo script (abaixo, passo `marcar`) ou, em cada curso, Editor do curso → **Faixa e
   marcações**:
   - Faixa: **Faísca**; Área principal: **Criação de Jogos**.
   - "Para todas as idades" desmarcado; "Para retomar antes, se precisar": **Nenhum** (a Faísca não
     tem faixa anterior).
   - Habilidades da BNCC: em "Acrescentar código", os códigos da linha "BNCC (marcações do curso)"
     do `README.md` do curso.
   - Competências socioemocionais: as da linha "Competências socioemocionais".
   - **Salvar faixa e marcações**.
3. **Publicar** as aulas e os cursos (Etapa 1, passo 7). Na Cena Viva, só depois que a extensão
   sair de `STUDIO_UNRELEASED_EXTENSION_IDS` no ambiente (C7b-a); antes disso a aula fica em
   rascunho.
4. **Pôr na trilha, na ordem.** Pelo script (passo `trilha`) ou em Faixas e trilhas → **Matriz de
   trilhas**:
   - Abrir a trilha Criação de Jogos da faixa Faísca. Se ela não existir: **Nova trilha**, com
     Aplicativo Kids, Área Criação de Jogos e Faixa Faísca, e o nome, a frase e o "Nesta trilha você
     vai" do `trilha.json`. O nome da trilha é só a matéria ("Matemática", "Educação Financeira"): a
     faixa é um campo da trilha e já aparece na tela (decisão de 27/12/2026). A trilha de adultos não tem
     faixa, então o nome diz para quem ela é: "Educação Financeira · Pais e responsáveis".
   - **Acrescentar curso** na ordem do arquivo; **Subir** e **Descer** acertam a ordem.
   - O item 1 da proposta, "Meu primeiro desenho no Pinta" (`jornada-faisca-extra-2`), entra antes
     dos 7, à mão, depois de receber a faixa Faísca no painel dele.
   - **Salvar rascunho** e, com os cursos publicados, **Publicar**. Um curso já no ar e ainda sem
     trilha aparece em "Itens ainda sem trilha", na Matriz, com **Pôr numa trilha**.
5. **Produção:** depois da promoção (Etapa 4), repetir os passos 2 e 4 em produção.

**Por script** (`scripts/cursos/trilha-por-faixa.ts`, sem navegador): ele fala com o `members` do
ambiente pelo `railway ssh`, como os outros scripts, e lê o arquivo da trilha.

```bash
T=docs/aulas-interativas/faisca/criacao-de-jogos/trilha.json
EU=<o seu id no Auth>   # obrigatório: quem roda fica como autor das marcações e da trilha
bun scripts/cursos/trilha-por-faixa.ts inspecionar --trilha $T --ambiente staging --ator $EU   # só leitura: cursos, marcações, trilha e o que mudaria
bun scripts/cursos/trilha-por-faixa.ts marcar --trilha $T --ambiente staging --ator $EU        # faixa, área, BNCC e competências de cada curso
bun scripts/cursos/trilha-por-faixa.ts trilha --trilha $T --ambiente staging --ator $EU        # cria a trilha em rascunho ou põe os cursos na ordem
```

- `--ator <uuid>` é obrigatório em todos os passos, sem padrão: o id (no Auth) da pessoa da equipe
  que roda o script. O script recusa id torto e o id fictício que os scripts antigos usavam.

- Recusa enquanto faltar algum curso no ambiente, e o passo `trilha` recusa enquanto algum curso não
  tiver a faixa (rode `marcar` antes).
- O repositório manda nas marcações: um código da BNCC acrescentado à mão no painel sai no próximo
  `marcar`. O curso de apoio que o curso já tem continua.
- Trilha já publicada: o passo `trilha` recusa, porque o PATCH só de itens a mantém no ar e as
  crianças veriam a mudança na hora. Volte a trilha para rascunho no Admin, ou passe
  `--trilha-publicada`: o script mostra os itens de antes e de depois e muda no ar.
- Na trilha, só os itens mudam. O nome, a frase, as metas e o publicar ficam com a equipe no
  Admin. Os cursos do arquivo ficam juntos, na ordem, no lugar do primeiro deles que já estava na
  trilha (ou no fim); o resto, como o curso do Pinta, fica onde está.
- Com mais de uma trilha da mesma área e faixa, escolha com `--id-da-trilha <uuid>`.
- Produção: `--ambiente production --confirmo-producao`. Rodar de novo com tudo igual não muda nada.
- O arquivo de trilha da faixa Faísca sai do gerador dos cursos
  (`docs/aulas-interativas-tecnico/qa/gerar-faixa-faisca-cena-viva.ts`). O teste
  `faixa-faisca-cena-viva.test.ts` reprova arquivo desatualizado, código fora do catálogo da BNCC
  e competência fora do core.

## Etapa 2: trocar os vídeos provisórios pelos finais

A troca mantém o mesmo vídeo do Vimeo (uma **versão nova** do arquivo), então o endereço, a
privacidade, os domínios, a capa da aula e o progresso dos alunos ficam como estavam. Vale também
para atualizar um vídeo final que já estava no ar. Ferramenta: `scripts/cursos/trocar-videos.ts`.
Ela é retomável: o estado fica em `.cache/cursos/trocar-videos/<público>-<curso>-<ambiente>/`.

Defina uma vez (PowerShell):

```powershell
$curso = '--ambiente', 'staging', '--publico', 'kids', '--curso', 'jornada-faisca-missao'
$arquivos = '--videos', 'C:/Users/<você>/Downloads/O Jardim Secreto/Finalizadas', '--capas', 'docs/aulas-interativas/arquivados/o-jardim-secreto/capas-das-aulas'
```

1. **Inspecionar** (só leitura): o curso pelo slug, as aulas na ordem da grade e o vídeo de cada
   parte. Avisa se alguma aula tem rascunho não publicado; resolva antes de seguir.

   ```powershell
   bun scripts/cursos/trocar-videos.ts inspecionar @curso
   ```

2. **Checar** (sem tocar em nada): cada arquivo tem a sua parte, a duração de cada vídeo e a capa da
   pasta igual à gravada na aula. A conferência usa o hash da imagem: quando a promoção usa outra
   chave no R2, o script baixa a capa publicada e compara seus bytes. Para trocar só algumas
   partes, use `--partes 1-2,2-3`.

   ```powershell
   bun scripts/cursos/trocar-videos.ts checar @curso @arquivos
   ```

3. **Enviar**: versão nova de cada vídeo no Vimeo, envio do arquivo, três de cada vez. Depois
   espera o Vimeo processar cada versão, confere a duração com a do arquivo, renomeia o vídeo e
   aplica de novo a capa da parte. Pode levar vários minutos; se cair, rode de novo e ele retoma.
   Se uma versão ficar mais de meia hora em "processando" (aconteceu com a Parte 5 da Aula 1 do
   Jardim, com um arquivo igual aos outros), apague só ela e envie de novo:

   ```powershell
   bun scripts/cursos/trocar-videos.ts descartar @curso @arquivos --partes 1-5
   bun scripts/cursos/trocar-videos.ts enviar @curso @arquivos --partes 1-5
   ```

   O `descartar` recusa a versão que já está ativa: o aluno continua vendo a anterior até a nova
   ficar pronta.

   ```powershell
   bun scripts/cursos/trocar-videos.ts enviar @curso @arquivos
   ```

4. **Duração**: grava a duração nova em cada bloco de vídeo, valida e publica só as aulas que
   mudaram. Recusa aula com rascunho não publicado.

   ```powershell
   bun scripts/cursos/trocar-videos.ts duracao @curso @arquivos
   ```

5. **Zappy**: a transcrição de cada vídeo vem da legenda automática que o Vimeo gera para a versão
   nova (alguns minutos depois do envio), e é ela que alimenta a base de conhecimento do Zappy.
   Primeiro confira as legendas; depois atualize a base, sem navegador.

   ```powershell
   bun scripts/cursos/trocar-videos.ts zappy @curso
   bun scripts/cursos/base-do-zappy.ts atualizar @curso
   ```

   - O passo `zappy` mostra a legenda de cada vídeo no Vimeo. Se faltar alguma, espere e rode de
     novo.
   - O `atualizar` faz o mesmo que o botão "Atualizar a base do Zappy" do Admin (`/admin/ia`):
     1. o `members` aponta o que falta neste curso;
     2. o texto é extraído com o código do próprio Admin, rodando no seu computador com as
        variáveis do Admin do ambiente (só na memória);
     3. o texto é entregue ao `members`.

     No fim ele mostra o relatório; o esperado é "Base do Zappy em dia para este curso". Conferir
     de novo depois: `bun scripts/cursos/base-do-zappy.ts conferir @curso`.
   - Pelo navegador, o mesmo é o botão "Atualizar a base do Zappy" em `/admin/ia`, repetido até
     terminar.
6. **Verificar** no Vimeo: versão nova ativa, duração, capa ativa, privacidade e domínios.

   ```powershell
   bun scripts/cursos/trocar-videos.ts verificar @curso @arquivos
   ```

7. **Conferir no navegador**: abrir uma aula no Kids do ambiente, com uma conta de aluno, e
   assistir a um pedaço de um vídeo trocado. A capa aparece antes do play.
8. **Registrar** no `publicacao-<ambiente>.json` do curso: a data, os vídeos trocados e o que saiu
   das pendências.

**O adulto usa os mesmos vídeos do Kids do mesmo ambiente** (a cópia aponta para os mesmos ids do
Vimeo e os mesmos PDFs, sem reenviar). Trocar um vídeo no Kids troca também o do adulto, mas a
duração fica gravada em cada aula e a base do Zappy é preparada por curso. Se o curso já tinha sido
copiado para o adulto, depois da troca rode a cópia de novo (Etapa 3). Só a promoção para produção
cria vídeos novos, com ids próprios.

Em produção, os passos são os mesmos com `--ambiente production --confirmo-producao`. Só troque em
produção um vídeo que já foi trocado e conferido em staging. Para um curso que ainda vai ser
promovido, troque em staging e promova (Etapa 4) em vez de trocar nos dois.

## Etapa 3: copiar o Kids de staging para o adulto de staging

O trabalho prepara as mídias, as vozes e o material do Zappy no próprio ambiente e publica o curso
adulto. Pelo navegador: Admin de staging, lista de cursos Kids, **Mais ações → Publicar e atualizar
no adulto**. Sem navegador, com o mesmo serviço (o operador implantado `publish-course.ts`):

```powershell
bun scripts/cursos/publicar-curso.ts previa --operacao adulto --ambiente staging --curso jornada-faisca-missao
bun scripts/cursos/publicar-curso.ts aprovar --operacao adulto --ambiente staging --curso jornada-faisca-missao
bun scripts/cursos/publicar-curso.ts blocos --operacao adulto --ambiente staging --curso jornada-faisca-missao
```

- **Prévia:** confira o destino (`<slug>-adulto`, se já existe), o número de módulos e aulas, e o que
  sai da grade (arquivado, com o histórico dos alunos).
- **Aprovar:** acompanha até terminar, lendo o estado a cada 30 s.
- **Blocos:** confere as ferramentas que o curso adulto libera no Estúdio.
- A origem precisa estar toda publicada: rascunho diferente do publicado impede a cópia (confira com
  `trocar-videos.ts inspecionar`).
- Cópia que falha com "Confira as mídias" quase sempre é vídeo sem transcrição. O vídeo provisório
  de 2 s não tem, então copie para o adulto **depois** da Etapa 2, com a base do Zappy em dia. Corrigida
  a causa, `retomar` continua o mesmo trabalho; se o conteúdo mudou, faça uma `previa` nova.
- Regras da cópia: `docs/operations/sincronizar-curso-kids-adulto.md`.

## Etapa 4: levar para produção

1. **Kids de staging → Kids de produção** (pelo navegador: Admin de staging, lista de cursos Kids,
   **Mais ações → Promover para produção**):

   ```powershell
   bun scripts/cursos/publicar-curso.ts previa --operacao producao --ambiente staging --curso jornada-faisca-missao --confirmo-producao
   bun scripts/cursos/publicar-curso.ts aprovar --operacao producao --ambiente staging --curso jornada-faisca-missao --confirmo-producao
   ```

   - Confira na prévia o destino e **as aulas que saem da grade**: a grade de produção passa a ser a
     de staging. Na Ilha do Farol a promoção arquivou 3 aulas que estavam a mais em produção.
   - O trabalho copia cada vídeo para a pasta do Vimeo de produção, com a lista de domínios de
     produção, copia os arquivos para o R2 de produção e só então publica o curso Kids de produção.
2. **Kids de produção → adulto de produção** (pelo navegador: Admin de **produção**, lista de cursos
   Kids, **Mais ações → Publicar e atualizar no adulto**). O adulto de produção sempre sai do Kids
   de produção, nunca do Vimeo de staging.

   ```powershell
   bun scripts/cursos/publicar-curso.ts previa --operacao adulto --ambiente production --curso jornada-faisca-missao --confirmo-producao
   bun scripts/cursos/publicar-curso.ts aprovar --operacao adulto --ambiente production --curso jornada-faisca-missao --confirmo-producao
   ```

3. **Conferir em produção:**
   - os blocos liberados nos dois cursos (`publicar-curso.ts blocos` com `--operacao producao` para
     o Kids e `--operacao adulto --ambiente production` para o adulto);
   - os vídeos e as durações (`trocar-videos.ts inspecionar --ambiente production --confirmo-producao`):
     nenhum id de vídeo pode ser o mesmo do staging;
   - um vídeo de cada aula tocando em `kids.sistemazero.com.br`;
   - a página do curso adulto;
   - a base do Zappy (`base-do-zappy.ts conferir --ambiente production --confirmo-producao`);
   - a faixa, as marcações e a trilha por faixa, que a promoção não leva: refazer em produção
     (Etapa 1, "Faixa, marcações e trilha por faixa", ou `trilha-por-faixa.ts` com
     `--ambiente production --confirmo-producao --ator <o seu id>`).
4. **Registrar** em `publicacao-production.json` (ou numa seção `promocao` do registro de staging).

Os blocos liberados ("Ferramentas que este curso libera no Estúdio") viajam no `metadata` do curso,
na cópia e na promoção. Cadastre-os no Kids de staging **antes** de promover e de copiar. Na Ilha do
Farol eles foram cadastrados depois, e os cursos de produção precisaram ser ajustados à mão. Se
faltar, `publicar-curso.ts blocos ... --blocos docs/aulas-interativas/<app>/<curso>/blocos.json`
grava a união das listas no curso de destino.

Promoção, retomada, concorrência e as variáveis dos serviços: `docs/operations/publicar-cursos.md`.

## Cuidados que já custaram retrabalho

- **Rascunho diferente do publicado bloqueia** a cópia, a promoção e o passo `duracao`.
  - Até um `zappyStudentNotebook: false` gravado no rascunho conta como diferença do campo ausente
    no publicado.
  - Publique ou descarte antes, e confira com o passo `inspecionar`.
- **Vimeo 503 num POST (criar vídeo ou versão):** não repita às cegas. Ele pode ter criado o vídeo
  ou a versão; confira na conta (ou no estado da ferramenta) antes de pedir de novo. A ferramenta só
  repete sozinha leituras e atualizações.
- **A capa às vezes desativa depois do processamento:** a ferramenta reativa e confere; o passo
  `verificar` mostra.
- **Legenda velha na base do Zappy:** depois de uma versão nova, o Vimeo guarda a legenda antiga
  como inativa. O Admin escolhe a primeira legenda em português da lista, ativa ou não
  (`pickTranscriptTrack`, `packages/admin/src/lib/vimeo-helpers.ts`). Se a resposta do Zappy
  parecer do vídeo antigo, confira as legendas do vídeo no Vimeo e apague a inativa da versão
  velha. Na troca do Jardim (24/11/2026), as inativas tinham o mesmo texto das ativas.
- **ElevenLabs 429:** limite de pedidos simultâneos na geração de voz; espere e repita.
- **Publicar direto no `members`** (scripts) pula a sincronização do Zappy. Rode
  `base-do-zappy.ts atualizar` depois.
- **Versão travada no Vimeo:** se uma versão ficar mais de meia hora processando, use o passo
  `descartar` da troca e envie de novo (Etapa 2, passo 3).
- **Promoção é de mão única:** o que for editado em produção some na próxima promoção.
- **Reimportar por cima da galeria antiga (O Jogo do Meu Jeito, 29/11/2026):** a importação
  preserva o ID do bloco de entrega (Pinta ou Estúdio) e troca o conteúdo pelo bloco novo, sem a
  galeria; as chaves antigas saem pelo `retireBlockKeys`. Quem estava no meio do curso antigo perde
  as entregas da galeria como requisito: a aula passa a pedir as partes novas e a entrega pelo bloco
  da aula (o desenho no Pinta ou o projeto no Estúdio), e as partes antigas somem. Avise as famílias
  antes de publicar. Os desenhos e jogos que estavam na galeria continuam nas criações da criança.
- **Disco cheio no meio de um passo (`ENOSPC`):** os passos são retomáveis. Libere espaço e rode de
  novo. O `base-do-zappy.ts atualizar` entrega ao `members` antes de gravar o relatório local, então
  repetir não duplica nada.

## Ferramentas no repositório

| O quê | Onde |
| --- | --- |
| Trocar vídeos (versão nova no Vimeo, capa, duração, legendas, conferência) | `scripts/cursos/trocar-videos.ts` |
| Base do Zappy sem navegador (caderno do aluno, atualizar, conferir) | `scripts/cursos/base-do-zappy.ts` |
| Extração com o código do Admin (legenda do Vimeo, texto do PDF) | `scripts/cursos/lib/extrair-no-admin.ts` |
| Railway: CLI, variáveis de um serviço e código rodado dentro dele | `scripts/cursos/lib/railway.ts` |
| Duração de MP4 sem ffmpeg | `scripts/cursos/lib/mp4.ts` |
| Leitura das aulas, duração, caderno, blocos e base do Zappy, dentro do `members` | `scripts/cursos/remoto/aulas-do-curso.mjs` |
| O operador de publicação implantado, chamado dentro do `members` | `scripts/cursos/remoto/operador.mjs` |
| Copiar Kids → adulto e promover para produção (prévia, aprovar, acompanhar, blocos) | `scripts/cursos/publicar-curso.ts` |
| Cadastrar um curso no Kids de staging a partir da pasta (aulas, vídeos provisórios com capa, caderno, voz do Zappy, publicar) | `scripts/cursos/cadastrar-curso.ts` |
| Vimeo, R2 e voz do Zappy com o código do Admin, para o cadastro | `scripts/cursos/lib/midia-no-admin.ts` |
| Criar aulas, importar, ligar, gravar vozes e publicar, dentro do `members` | `scripts/cursos/remoto/cadastro.mjs` |
| Faixa e marcações dos cursos e a trilha por faixa na ordem, a partir do `trilha.json` da faixa (inspecionar, marcar, trilha) | `scripts/cursos/trilha-por-faixa.ts` (planejamento em `lib/trilha-por-faixa.ts`, chamadas em `remoto/trilha-por-faixa.mjs`) |
| Capas das partes (molde do Moedas, azul) | `docs/aulas-interativas-tecnico/recursos/moedas-no-caminho/capas-das-aulas/` |
| Conferir o curso publicado contra a pasta (aulas, manifestos, PDF, blocos, vídeos, animações, modulos.md); `--provisorio` logo depois do cadastro | `scripts/cursos/conferir-curso.ts` |
| Animação de cada módulo: montar com as artes do curso, exportar no ediSVG, cadastrar e conferir | `scripts/cursos/animacao-do-modulo.ts` (receitas em `docs/aulas-interativas-tecnico/recursos/<curso>/animacao-dos-modulos.ts`) |
| Montar um projeto do ediSVG com o código do próprio ediSVG | `scripts/cursos/lib/edisvg.ts` |
| Guardar a animação no R2 com o código do Admin | `scripts/cursos/lib/guardar-animacao-no-admin.ts` |
| Listar e gravar as animações dos módulos, dentro do `members` | `scripts/cursos/remoto/animacoes.mjs` |
| Copiar Kids → adulto por linha de comando (com recibos e backup) | `scripts/release/sync-course-audiences.ts` |
| Promover e copiar pelo mesmo serviço do Admin | `packages/members/scripts/publish-course.ts` |

O cadastro inteiro por script (importação, vídeos provisórios com capa, ligação vídeo e capa, anexo
do caderno e vozes) está no repositório desde 25/11/2026: `scripts/cursos/cadastrar-curso.ts`. Os
scripts de um curso só que vieram antes (Ilha do Farol e Jardim Secreto, em `.cache/`) não são mais
necessários.
