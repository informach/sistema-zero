# Como fazer: a biblioteca de ajuda do Kids

## Publicação de 20/12/2026

O [operador de staging](https://github.com/informach/sistema-zero/actions/runs/50605813573) publicou os 13 tutoriais revisados deste aplicativo. Conferiu os endereços e as revisões do Admin antes da alteração e releu o conteúdo publicado. Os demais tutoriais já correspondiam à fonte. Veja a [conferência do catálogo](../qa/2026-12-20-catalogos-kids-familia.md).

## Revisão de 19/12/2026

Os 83 endereços de tutoriais responderam em staging. A revisão na fonte atualiza 13 tutoriais, preserva os endereços e retira imagens desatualizadas dos passos alterados. Validar o lote antes de publicar no Admin e conferir depois o texto pelo perfil de destino. Uma página que abre pode servir uma revisão anterior. As seções datadas abaixo registram lotes anteriores.

## Atualização de 26/10/2026: 83 tutoriais

Depois da auditoria de 26/10 (82 tutoriais, publicados nos dois bancos), o staging trouxe a Jornada do
Criador nova, a aba **Enfeite** do avatar e as texturas e o **Cone** do Molda. Os passos da jornada
(`plataforma-ver-a-minha-jornada`, `plataforma-abrir-uma-aula`, `plataforma-voltar-para-a-aula`)
agora falam de **Sua trilha agora**, **Abrir a trilha**, da missão e dos Poderes; o passo "Próximos
cursos" saiu. Entrou `molda-textura-da-peca`. Hoje são Plataforma 34, Estúdio 12, Pinta 13, Pensa 11
e Molda 13.

## Revisão de 20/10/2026: 78 tutoriais, conferidos no código de staging

O lote foi refeito a partir do código de `origin/staging` de 20/10/2026, depois do Pensa v2, do Molda
novo, dos objetivos únicos da parte, das Oficinas ao vivo e da jornada configurável. São **78
tutoriais**: Plataforma 33, Estúdio 11, Pinta 13, Pensa 11 e Molda 10.

- **Reescritos:** os cinco do Pensa (o fluxo de planos, cartões e "Concluir tarefa" saiu; agora são o
  plano do jogo, o caminho Z, E, R, O e as missões) e dois do Molda (criar e montar e pintar, com os
  rótulos da oficina nova). Os slugs ficaram, porque as fases e o Zappy apontam para eles.
- **Atualizados:** os que tinham rótulo ou caminho velho (objetivos da parte, rascunho guardado na
  conta, **Trazer foto**, folha de animações no Pinta, selo **Salvo** do Molda, item **Oficinas** no
  menu, jornada com etapas configuráveis e outros).
- **Novos (30):** Plataforma: verificar os objetivos da parte, concluir a fase e abrir o baú, ouvir o
  Zappy, continuar em outro aparelho, entrar numa oficina, rever uma oficina, missões e moedas, arrumar
  o quarto. Estúdio: perguntar ao Zappy, achar e organizar blocos, Desafio do mês, recomeçar o projeto
  da fase. Pinta: animar, montar um mapa, trocar a paleta, organizar desenhos, trazer uma imagem,
  baixar imagem ou GIF. Pensa: conferir o plano, preparar o jogo, mudar uma parte, tirar dúvida com o
  Zappy, jogar em equipe, voltar uma versão. Molda: pintar de perto, apagar e vazar, movimento
  pronto, animar com poses, mudar a forma, trazer um modelo 3D.
- Houve full review do lote inteiro contra o código (66 achados, nenhum alto, todos corrigidos), e o
  `validar.ts` passa.
- **Nada foi publicado ainda.** Os prints novos estão em `prints/2026-10-20/` e o passo a passo para
  subir as imagens, importar e publicar, com a lista do que falta capturar e por quê, está em
  [PRINTS-2026-10-20.md](PRINTS-2026-10-20.md). [PRINTS-A-REFAZER-2026-10-06.md](PRINTS-A-REFAZER-2026-10-06.md)
  ficou como histórico.
- A exceção do validador para "etapa" e "tarefa" no Pensa e a regra do **Guia do Pensa** não
  correspondem mais a nenhuma tela; ficaram no `validar.ts` porque não atrapalham.

## Acesso infantil por aparelho: conteúdo preparado em 10/10/2026

O rascunho local tem **47 tutoriais**. Para a nova entrada da criança, entraram três tutoriais
novos para ela (`plataforma-entrar-com-codigo`, `plataforma-voltar-ao-meu-perfil` e
`plataforma-nao-consigo-entrar`) e dois guias para o responsável
(`plataforma-preparar-acesso-da-crianca` e `plataforma-renovar-ou-encerrar-acesso`). Também
mudaram `plataforma-trocar-de-perfil` (sem os dois prints antigos) e `plataforma-voltar-para-a-aula`
(o pedido de entrada no meio do caminho). **Nada disso foi publicado.** A situação de publicação
descrita abaixo é histórica.

- Os rótulos são os da tela nova: **Quem vai entrar?**, **Eu sou criador(a)**, **Código de acesso**,
  **Entrar para criar**, **Tenho um código**, **Pedir código**, **Autorizar aparelho**,
  **Neste aparelho**, **Em outro aparelho**, **Gerar código**, **Copiar**, **Renovar prazo**,
  **Encerrar acesso** e os avisos exatos da entrada. A lista inteira, com as fontes, está na
  [referência da plataforma](../aulas-interativas-tecnico/REFERENCIA-PLATAFORMA.md), seção "A entrada".
- "Aluno" fica fora dos tutoriais: os rótulos da entrada agora são **Eu sou criador(a)** e
  **Ir para a área da criança** (este, no guia do responsável).
- Os dois guias do responsável moram na mesma biblioteca da criança. Hoje `/como-fazer` só abre
  com a sessão da criança, então quem está na Área dos pais encontra o passo a passo na Ajuda da
  própria área (`/pais/ajuda`, desde 11/10/2026) e, sem entrar, na ajuda pública `/ajuda/entrar`;
  os guias servem à criança que lê junto com o responsável e ao Zappy.
- Publique os tutoriais só depois de o Kids novo estar no ar em cada ambiente (passo 5 da
  publicação em [`docs/qa/2026-10-10-acesso-infantil.md`](../qa/2026-10-10-acesso-infantil.md)).
  O conteúdo publicado alimenta o Zappy. Os prints a refazer estão em
  [PRINTS-A-REFAZER-2026-10-06.md](PRINTS-A-REFAZER-2026-10-06.md), seção de 10/10/2026.

> O que é, como o conteúdo entra na plataforma e como manter os tutoriais vivos quando a
> interface mudar. Implantado em 26/09/2026 (core/help, members `0097`, gateway, member-shell,
> studio, community-kids e admin).

## O que é (e o que não é)

**"Como fazer"** é uma biblioteca de tutoriais curtos, por tarefa, separada dos cursos. A criança
chega por três portas: o atalho no rodapé do menu (acima dos Recados), o ícone de interrogação na
barra de cima do celular, e links `/como-fazer/<slug>` dentro das aulas (bloco de materiais e
texto), que abrem na **mesma aba** com o botão "Voltar para a fase".

- **Todo perfil infantil vê**, inclusive o gratuito e o do Desafio. Ler um tutorial **nunca libera**
  Pinta, Estúdio, Molda ou Pensa: quando o tutorial fala de uma ferramenta que o perfil não tem, a
  página avisa isso de forma factual, sem oferta, sem "peça para seus pais".
- **Não é curso.** Não há progresso, conclusão, certificado, XP, quiz nem obrigação de assistir.
  Os vídeos têm marca d'água (como na aula), mas ninguém conta o que foi visto.
- **Alimenta o Zappy.** O que está publicado entra na busca do tutor do Estúdio: ele responde ou
  aponta o passo a passo (chip "Passo a passo: … ↗").
- Os cursos ensinam a tarefa e a montagem do jogo. Tours de interface ficam nesta biblioteca:
  player, ampliação, abas, materiais e publicação. A aula dá os comandos necessários para agir
  e terminar, sem exigir que a criança leia todos os tutoriais antes.

## As regras da escrita

Voz de "você", frases curtas, um passo por cartão. Sem travessão. Sem jargão de IA.

1. **Nome de botão só do jeito que está na tela**, em negrito: **Próxima parte**, **Mais opções**,
   **Usar no Estúdio**. Antes de escrever, confira em
   `docs/aulas-interativas-tecnico/REFERENCIA-PLATAFORMA.md` (o menu, as ações de plataforma, o menu ⋯ do
   Estúdio, a lista de projetos, o Pinta), em `packages/studio/src/core/i18n/pt-BR.ts`, em
   `packages/pinta/src/core/copy.ts`, em `packages/pensa/src/components/{PensaApp,TaskPlan}.tsx`
   e no Molda (`core/copy.ts`, `core/sceneFirstStepsCopy.ts`). Os rótulos da fase no Kids (rodapé,
   Estúdio da fase, envio, galeria) estão em `packages/member-shell/src/lib/lesson-copy-kids.ts`
   (o `packages/community-kids/src/lib/lesson-copy.ts` só o reexporta), os dos recados nas telas de
   `packages/community-kids/src/app/(app)/recados`, e todos na seção 9 da referência. Confira
   também o componente que renderiza o botão: um rótulo antigo pode continuar no dicionário sem aparecer na tela.
   O código da versão publicada é a fonte principal; a referência escrita é apoio.
2. **Nada comercial dirigido à criança.** A revisão editorial do core sinaliza "compre", "assine", "peça para
   seus pais", "Comunidade dos Criadores" e afins (`helpEditorialWarnings`), e a página do Kids
   nunca mostra o `KidsLockedProduct` aqui.
3. **Palavras alternativas** (`keywords`) são as que a criança diria: "prévia", "olhinho",
   "cadê o menu", "bloquinhos". A busca pesa título > palavras > resumo > passos, sem acento.
4. **Título é a tarefa**: "Como ver meu jogo na Pré-visualização", não "Pré-visualização".
5. Imagem só com texto alternativo. Vídeo só Vimeo ou YouTube. O lote textual não inclui
   imagens novas: o admin pode acrescentá-las por upload. Ao atualizar um lote textual,
   preserve as mídias do ambiente, relacionando imagens pelo ID do passo.

## O arquivo `como-fazer.json`

É o formato do **Importar** do admin (`/admin/como-fazer`, aba Importar) e do **Exportar JSON**,
o mesmo `HelpImportBody` do members (`POST /members/admin/help/tutorials/import`):

```jsonc
{
  "collections": [{ "slug", "title", "description", "icon", "tone", "position" }],
  "tutorials": [{ "slug", "collection", "position", "draft": { /* HelpTutorialDocument */ } }]
}
```

- O import cria ou atualiza **pelo slug**, coleções primeiro, e só mexe no **rascunho**. Nada é
  publicado sozinho: depois do import, cada tutorial passa por "Revisar e publicar" no admin.
- `icon` e `tone` vêm das allowlists do core (`HELP_COLLECTION_ICONS`, `HELP_COLLECTION_TONES`);
  `toolRef` de `HELP_TOOL_REFS` (`pinta`, `estudio-completo`, `pensa`, `molda`). Plataforma não
  tem `toolRef`.
- `related` aponta para outros slugs. Links no corpo usam `[texto](/como-fazer/<slug>)`.
- Slugs reservados: `colecao` e `buscar`.

O lote revisado em **27/09/2026** tem **5 coleções e 39 tutoriais**: Plataforma (17),
Estúdio (7), Pinta (6), Pensa (5) e Molda (4). Foram revisados os 24 tutoriais originais
e acrescentados 15. Veja os fluxos conferidos e a publicação em
[REVISAO-2026-09-27.md](REVISAO-2026-09-27.md).

A revisão de linguagem de Cadê Todo Mundo? amplia o lote editorial para **42 tutoriais**,
com três novos de Plataforma: pausar e rever o vídeo, jogar o exemplo da aula e pegar o
certificado. Materiais e compartilhamento receberam os detalhes retirados dos roteiros.
Os 42 tutoriais estão publicados em staging e produção. Na atualização de 27/09/2026,
às 19:48 UTC, foram criados três e atualizados três, preservando os outros 36 e as mídias
de cada ambiente. Houve backup, comparação com a versão anterior, transação pelo HelpService
e 44 leituras HTTP 200 por ambiente. Recibos locais: `.cache/activity-*-help-*.json`.
O mapa está em
[revisão do curso](../aulas-interativas-tecnico/REVISAO-LINGUAGEM-CADE-TODO-MUNDO-2026-09-27.md).

Na revisão de **06/10/2026** os 42 tutoriais passaram para o **vocabulário da aventura**, o mesmo
das telas do Kids ([Diretrizes pedagógicas](../aulas-interativas-tecnico/DIRETRIZES-PEDAGOGICAS.md),
seção 6): fase, parte, aventura, equipe, Mapa da Aventura e Explorar no lugar de aula, seção, curso,
professor, Caderno do Aluno e Aprender. Mudaram 13 títulos, resumos, passos, textos alternativos,
palavras alternativas e os nomes dos botões; slugs, ids dos passos, links e imagens ficaram iguais.
As palavras antigas que a criança ainda digita por costume (aula, curso, professor, caderno,
atividade) ficam só nas palavras alternativas, para a busca continuar achando o tutorial. Tutorial
novo segue o mesmo vocabulário. Os prints ainda mostram os rótulos antigos: a lista do que refazer
está em [PRINTS-A-REFAZER-2026-10-06.md](PRINTS-A-REFAZER-2026-10-06.md), com 73 prints a refazer
(71 capturas, 47 certos e 26 prováveis) e 15 a conferir na hora.

No fim do mesmo dia, o full review do vocabulário trouxe as decisões que faltavam:

- **"Clique em"** para botões e controles, como nas falas das fases ("clique no", "clique na").
  O toque num objeto dentro do jogo segue como as fases falam ("toque nos esconderijos").
- **Guia do Pensa** é o painel da tarefa no Pinta, no Estúdio e no Molda.
- A grade de perfis pergunta **Quem vai criar hoje?**.
- O tutorial do certificado mostra a fase **Seu certificado** do Cadê Todo Mundo?, com a parte
  **Comemore sua criação**; o de publicar fala do **Mural** com maiúscula, como a tela.

Na noite de 06/10/2026, a pessoa "guia" saiu da tela da criança, porque "Enviar para o guia" soava
estranho. O botão de envio diz o que a criança envia, e quem recebe e responde é **a equipe**. Os
tutoriais citam os rótulos novos: **Enviar meu projeto** (Estúdio da fase, com **Enviar de novo**
confirmado em **Reenviar**), **Enviar meu desenho** (Pinta da fase), **Enviar (1)**, **Recado
(opcional)** e **Recebido!** (galeria), **Enviar para a equipe** (Preciso de ajuda) e **Recados da
equipe**. Cinco títulos mudaram (pedir ajuda, enviar um projeto, enviar da galeria, ler os recados
e trazer o projeto enviado); slugs, ids dos passos, links e imagens ficaram iguais. O validador
reprova "guia" como pessoa ("o guia", "ao guia", "do guia", "seu guia") e deixa passar o **Guia do
Pensa**. Os prints já estavam na lista do que refazer (todos são da época do "professor"); a lista
ganhou o que cada um precisa mostrar agora e três prints novos para a galeria, que não tinha
imagem.

`bun docs/como-fazer/validar.ts` roda o **mesmo validador do members** sobre o arquivo e confere
os slugs cruzados (`related` e links no corpo). Também confere o vocabulário da aventura, que é
regra só da criança e por isso não mora no core (o core é dividido com o Admin e com a comunidade
adulta): palavras da escola e concordância ("o fase", "na Mundo") no título, no resumo, nos passos
e no texto alternativo, com a mesma régua dos manifestos (`docs/aulas-interativas-tecnico/qa/palavras-da-escola.ts`),
"toque em" num botão em negrito e "guia" como pessoa (`GUIA_PESSOA`, a mesma régua). As `keywords` e o endereço dos links ficam de fora: a busca
precisa achar "aula" e "professor". No Pensa, "etapa" e "tarefa" passam: são os nomes do método
ZERO e do cartão do plano, e trocar "etapa" é decisão em aberto. Rode antes de importar; o CI
também roda.

## Como implantar (staging e produção)

1. Exporte o conteúdo atual de cada ambiente e guarde uma cópia antes de atualizar.
   Compare os rascunhos por slug e preserve mídias ou edições feitas no Admin.
2. Admin → **Como fazer** → aba **Importar** → escolha o lote reconciliado →
   confira a prévia → **Aplicar**.
3. Aba **Tutoriais**: abra cada um, **Pré-visualizar**, **Revisar e publicar**.
4. No Kids, `/como-fazer`: busque "prévia" e "camada"; abra um tutorial de Pinta num perfil sem
   Pinta e confira que `/pinta` segue trancado.
5. Para levar o texto de staging a produção, compare o **Exportar JSON** de ambos antes de
   importar: o slug atualiza no lugar, mas uma mídia de teste de staging não deve entrar em
   produção por acidente. Confira os publicados e a busca depois de publicar em cada ambiente.

O import substitui o rascunho inteiro. Importar este arquivo diretamente sobre um tutorial
com vídeo ou imagens remove essas mídias do rascunho. Na publicação operacional de 27/09,
o lote foi reconciliado por ambiente, com backup, conferência do estado anterior e chamadas
ao `HelpService` dentro de uma transação. Os aplicativos não precisam de redeploy para
mostrar atualizações de tutoriais.

## Quando a interface mudar

Quem muda um rótulo de botão no Estúdio, no Pinta, no Pensa, no Molda ou no Kids procura o rótulo antigo aqui
(`git grep -n "Nome antigo" docs/como-fazer`) e no admin (busca por título). Corrija o tutorial no
admin, publique de novo, e traga a mudança para este arquivo pelo **Exportar JSON**, para o lote
não envelhecer. Atualize também a `REFERENCIA-PLATAFORMA.md` quando o caminho mudar.
