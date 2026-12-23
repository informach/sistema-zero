# Educação financeira • Faísca: Dinheiro nas pequenas escolhas

Curso em vídeo com prática interativa e instruções faladas. Os roteiros e arquivos de apoio são de uso interno da equipe.

- [Abrir o percurso](index.html).
- [Orientações de produção](roteiros/README-producao.md).
- [Pesquisa e projeto comum](../../../aulas-interativas-tecnico/educacao-financeira/index.html).

## Publicação em staging

[Curso no Kids](https://community-kids-staging.up.railway.app/cursos/educacao-financeira-faisca) · [Curso no Admin](https://admin-staging-f8fe.up.railway.app/admin/membros/cursos/576c67a0-e92c-492d-acb3-8b9ead08a91c) · [Trilha](https://admin-staging-f8fe.up.railway.app/admin/faixas/trilhas/e05853d9-9ab0-4fce-aba1-506b2fdbc7b4) · [Recibo da publicação](publicacao-staging.json)

As seis aulas estão publicadas com os 12 vídeos finais. Cada aula tem dois vídeos seguidos do **Faça você**. A criança começa pela primeira aula e libera a próxima ao concluir a atual. As aulas concluídas ficam disponíveis para rever.

O recibo relaciona cada manifesto aos arquivos MP4, aos vídeos no Vimeo e às capas. Ao atualizar, preserve a ordem, a liberação sequencial e as instruções faladas. Confira a base do Zappy com as transcrições dos vídeos e mantenha as aulas sem anexos.

Apresentação dos vídeos: Helena, em flat 2D; storyboards em [producao-flat2d](producao-flat2d/README.md); [aula 1](producao-flat2d/README.md#aula-1--o-dinheiro-nas-trocas), [aula 2](producao-flat2d/README.md#aula-2--escolhas-que-cabem), [aula 3](producao-flat2d/README.md#aula-3--olhar-preços-e-esperar), [aula 4](producao-flat2d/README.md#aula-4--guardar-e-poder-usar), [aula 5](producao-flat2d/README.md#aula-5--conhecer-um-combinado) e [aula 6](producao-flat2d/README.md#aula-6--conhecer-uma-participação) gravadas e disponíveis para revisão. Nas atividades nativas, Zappy usa o controle Ouvir da plataforma. Os protótipos locais usam a voz do navegador. Os lotes editoriais de ElevenLabs não indicam MP3 já produzidos e escutados. Consulte o [estado da revisão e da integração](../../../aulas-interativas-tecnico/educacao-financeira/revisao/REVISAO-COMPLETA.md).

## Capas

[Galeria das 13 capas](capas/index.html) · [Capa do curso](capas/capa-do-curso.jpg) · [Arquivos SVG editáveis](capas/svg/)

A capa do curso é uma ilustração sem texto em JPG de 1920 × 1152. Os 12 vídeos têm capas em PNG de 1920 × 1080. Cada capa traz apenas o título da parte sobre a ilustração, com espaço embaixo para os controles do Vimeo.

Para gerar as capas novamente, execute `node scripts/cursos/estudio/capas-financas-faisca.ts` na raiz do repositório com as dependências instaladas e Chromium ou Chrome disponível. O gerador confere os títulos nos roteiros, nos manifestos e na direção de arte.

## Prática nas seis aulas

Cada aula preserva os dois clipes previstos e passa a ter uma terceira seção obrigatória, **Faça você**. A criança retoma o exemplo em “Como no vídeo” e experimenta uma variação em “Agora outro caso”. O servidor confere ambos os momentos, incluindo as duas etapas de cada um. As pontes repetidas são aposentadas pelas chaves do manifesto.

| Aula | Como no vídeo | Agora outro caso |
| --- | --- | --- |
| 1 | Pagar três fichas e localizar as duas restantes | Pagar o picolé com duas bolinhas do celular e mostrar quantas ficaram na tela |
| 2 | Escolher o lápis e depois a bola conforme o objetivo | Usar duas e comparar a sobra com a da rodada anterior |
| 3 | Comparar lápis iguais antes e depois de mudar o preço | Guardar duas fichas na trilha e mostrar quantos lugares faltam até seis |
| 4 | Levar uma ficha à caixa e indicar sua origem | Verificar quais caixas abrem em cada data. Depois de três dias, ambas servem |
| 5 | Acompanhar quem recebe e quem devolve a ficha | Seguir a seta até o governo e mostrar quem combinou devolver |
| 6 | Mostrar os caminhos de queda e alta do valor | Distinguir o cartão de participação da feira onde ele é negociado |

Os gestos de transferência têm toque, arraste, devolução e demonstração reversível. Cada gesto tem pista própria. Um adulto pode ouvir a instrução e mover conforme a indicação da criança. Evite pedir dados de família ou fazer operações reais. O desafio final da faixa e as três bibliotecas seguem separados do curso.

### Autoria e conferência

- [Textos e direção de vídeo](roteiros/curso.json) e [prática das aulas](roteiros/faca-voce.json). O arquivo [de falas](vozes/aulas-faisca.elevenlabs.txt) é destinado à gravação de Zappy.
- Na raiz, rode `python3 docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes-editoriais/faisca_pratica.py` depois de editar a prática. Use `--check` para verificar os seis manifestos e o lote de voz sem gravar alterações. O gerador comum também inclui a prática.
- Rode `bun test ./packages/core/tests/aulas-faisca-financas.test.ts` e `bun docs/aulas-interativas-tecnico/educacao-financeira/_producao/verificar-nativo.ts`. Na validação com conta de teste, confira também a retomada de uma tentativa anterior, a atualização das seções e o progresso no curso.

## Biblioteca de jogos: Básico (dezembro de 2026)

A biblioteca básica de atividades passou a ser um mapa amarelo com 9 jogos em 5 ilhas, como na proposta do canvas "Educação financeira • Faísca • Básico". Cada jogo tem 3 rodadas.

| Ilha | Jogos | Brincadeira |
|---|---|---|
| 1. Pagar | Troca-troca, Mercadinho do piquenique | mercadinho (pagar com moedinhas) |
| 2. Escolher | Preciso agora?, Duas barracas | mochila (preciso ou quero), mercadinho |
| 3. Guardar | Cofrinho da bola, Agora ou depois? | cofrinho (guardar para depois) |
| 4. Planejar | Cada moedinha num lugar, Lista do lanche | potes (cada moedinha num lugar), mercadinho |
| 5. Desafio da Faísca | Desafio da Faísca | mercadinho |

- O catálogo (as rodadas, as moedinhas, os preços e as soluções) mora em `packages/core/src/activity-games/catalog-financas.ts`. O avaliador do servidor confere a resposta a partir dele; o navegador da criança nunca recebe a solução.
- O manifesto da biblioteca é gerado do catálogo: [nativo/educacao-financeira-faisca-basico-jogos-03.biblioteca.json](../bibliotecas/educacao-financeira/importacao/educacao-financeira-faisca-basico-jogos-03.biblioteca.json) (versão de conteúdo 3, 9 atividades). As falas do Zappy para gravar ficam em [vozes/jogos-faisca-basico.elevenlabs.txt](vozes/jogos-faisca-basico.elevenlabs.txt).
- Gerar de novo, a partir da raiz do repositório: `bun docs/aulas-interativas/faisca/bibliotecas/educacao-financeira/gerar-faisca-basico-jogos.ts`. Com `--check`, só confere se os arquivos estão em dia (falha quando alguém mudou o catálogo e esqueceu de gerar).
- No Admin, o editor de jogos da Faísca oferece as 27 rodadas como "rodada pronta" (grupo "Educação financeira"). As moedinhas, os preços e os potes não são editáveis lá: mudar é mudar o catálogo e gerar de novo.

O [catálogo de produção](../../../aulas-interativas-tecnico/educacao-financeira/_producao/catalogo-nativo.json) e seu gerador selecionam somente o manifesto 03 do Básico. O verificador confere as 9 atividades do Básico, as 17 do Intermediário e as 17 do Avançado, cada uma com 3 rodadas. O arquivo da versão 2 permanece como histórico.

### Publicar no lugar da biblioteca antiga

O manifesto novo usa a MESMA biblioteca do antigo ([nativo/educacao-financeira-faisca-basico-parte-01.biblioteca.json](../bibliotecas/educacao-financeira/importacao/educacao-financeira-faisca-basico-parte-01.biblioteca.json), versão 2, 16 atividades): origem `informach.educacao-financeira`, chave `educacao-financeira-faisca-basico`. O arquivo antigo fica como histórico.

1. Importe o manifesto novo no Admin (Bibliotecas). Importar grava rascunhos: nada é aprovado, publicado ou liberado.
2. Revise e publique as 9 atividades novas.
3. ⚠️ Reimportar não remove as 16 atividades antigas. O Kids só desenha o mapa quando TODAS as atividades que a biblioteca lista para a criança são jogos da trilha, reconhecidos pelo título (`faiscaTrilhaDaBiblioteca` em `packages/community-kids/src/lib/faisca-biblioteca.ts`). Enquanto alguma das 16 antigas continuar publicada na biblioteca, a criança vê a lista comum, sem o mapa. Tire as antigas do catálogo no Admin ao publicar as novas.
4. Grave as falas do arquivo de vozes e confira o mapa no Kids de staging antes de promover.

## Intermediário · Moedinhas e escolhas

A [versão 3 da biblioteca](../bibliotecas/educacao-financeira/importacao/educacao-financeira-faisca-intermediario-jogos-03.biblioteca.json) substitui as 16 atividades da versão 2 e acrescenta o baú. O catálogo de produção aponta para um único manifesto deste nível. O arquivo anterior fica como histórico. A origem, as chaves das atividades, as habilidades e os vínculos com as aulas são os mesmos.

O mapa reúne os 16 jogos em oito paradas. Uma estrela em cada parada abre o baú no mapa. O contador mostra as 48 rodadas do caminho e o baú traz mais três. Cada jogo passa pela experimentação, por uma mudança nas condições e por um cartão com cinco alternativas. No cartão a criança pode testar no brinquedo sem perder a alternativa marcada. O cartão exige confirmação.

- Os textos e o mapa vêm de `packages/core/src/activity-games/financas-intermediario.ts` e do Kids. O catálogo com as soluções fica em `packages/core/src/activity-games/catalog-planejamento.ts`. O jogador recebe apenas a definição pública e o servidor avalia a tentativa.
- Para gerar o manifesto e as [falas para gravação](vozes/jogos-faisca-intermediario.elevenlabs.txt), rode `bun docs/aulas-interativas/faisca/bibliotecas/educacao-financeira/gerar-faisca-intermediario-jogos.ts` na raiz. Acrescente `--check` para conferir os arquivos. A lista de falas não contém gravações.
- Para conferir o acervo completo, rode `bun docs/aulas-interativas-tecnico/educacao-financeira/_producao/verificar-nativo.ts`.

### Substituição no Admin

1. Depois de disponibilizar o código em staging, faça a prévia de importação **apenas** do manifesto intermediário de jogos 03 em Bibliotecas. Na versão 2 sem alterações locais, confira 16 atualizações e uma criação. Analise divergências de autoria antes de decidir sobre conflitos.
2. Importe como rascunhos na mesma biblioteca. Preserve as revisões anteriores e o histórico das crianças. Outra pessoa precisa revisar o conteúdo antes da publicação pelo fluxo editorial.
3. Publique as revisões e o baú em conjunto. O mapa depende dos títulos do catálogo de jogos. Com títulos antigos e novos misturados o Kids mostra a lista comum.
4. Em staging, confira uma tentativa existente e uma nova, a devolução da maçã, a retomada, a ajuda por voz, a seleção do cartão depois de testar e a abertura do baú. Confira também as falas com um adulto antes da promoção.

## Avançado · Moedinhas e planos

O [manifesto 03](../bibliotecas/educacao-financeira/importacao/educacao-financeira-faisca-avancado-jogos-03.biblioteca.json) substitui a versão 2 na mesma biblioteca. Mantém as chaves das 16 atividades, seus objetivos, os vínculos às aulas e a distinção entre missões e laboratórios. O baú acrescenta três rodadas de síntese às 48 das oito paradas. Uma estrela por parada libera o baú no mapa.

Cada jogo começa com uma experiência concreta. A segunda rodada muda uma condição. Na terceira, a criança pode prever, conferir com as peças e rever a escolha. O teste no brinquedo é independente da resposta. As demonstrações usam a mesma mesa e as mesmas regras de movimentação das partidas.

- O roteiro público versionado está em `packages/core/src/activity-games/cenas-decisoes.ts`. Preserve as cenas das revisões já publicadas ao criar novas versões. As respostas ficam no catálogo editorial `catalog-decisoes.ts` e a avaliação ocorre no servidor.
- Para conferir o manifesto e o [roteiro de gravação](vozes/jogos-faisca-avancado.elevenlabs.txt), execute `bun docs/aulas-interativas/faisca/bibliotecas/educacao-financeira/gerar-faisca-avancado-jogos.ts --check` na raiz. Omita `--check` para gerar os arquivos.
- No Admin, selecione uma rodada de Educação financeira · Avançado. O cadastro e a publicação em cada ambiente são etapas separadas da atualização do catálogo. Confira o mapa com `?tela=trilha&nivel=financas-avancado` na prévia local do Kids.
