# Criar e as galerias: conferência

A área tem 414 telas: 33 da Faísca, 73 do Explorador, 62 do Construtor, 63 do Inventor, 62 do Arquiteto, 61 do Visionário e 60 do Realizador. As 380 da primeira rodada foram olhadas uma a uma. Na segunda entraram 34 telas; foram olhadas as novas, as que mudaram e uma amostra das outras, em foto de tela inteira ou reduzida.

Os caminhos do app começam em `packages/`. K é `community-kids/src/components/kids`, A é `community-kids/src/app/(app)`.
"Proposta" quer dizer que o app não mostra hoje; o motivo está em `mudancas/t8-criar.md`.

## 1. O que cada faixa permite nesta área

| Função | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador | Onde está no app |
|---|---|---|---|---|---|---|---|---|
| Estúdio, Pinta e Molda | sim | sim | sim | sim | sim | sim | sim | core/src/age-bands/index.ts:130-158 |
| Quadro do Pensa | sim | sim | sim | sim | sim | sim | sim | A/pensa/page.tsx |
| Planos com o Zappy | não | só para quem tem 9 anos ou mais numa turma Explorador | sim | sim | sim | sim | sim | core/src/age-bands/index.ts:130-158, core/src/creator-tools/learner-tools.ts:116-128, pensa/src/components/explorador/ExploradorPlanos.tsx:143 |
| Nível do Pinta | desenho simples | desenho simples | Completo | Completo | Completo | Completo | original | core/src/age-bands/index.ts:131-146, core/src/creator-tools/band-visual.ts:17-50 |
| Nível do Molda | peças | peças | Intermediário | Intermediário | Profissional | Profissional | original | os mesmos |
| Ponte | não | não | não | sim | sim | sim | sim | core/src/age-bands/index.ts:138-141 |
| Estúdio Pro | não | não | não | não | sim | sim | sim | core/src/age-bands/index.ts:142-146 |
| Python | vem dos cursos, não da faixa | igual | igual | igual | igual | igual | igual | member-shell/src/server/studio-unlocks.ts:45-50 |
| Continuar na página Criar | sim | sim | proposta | proposta | proposta | proposta | proposta | K/faisca/faisca-criar.tsx, K/explorador/criar.tsx:157-191 |
| Aviso da próxima faixa | não | não | sim | sim | não | não | não | community-kids/src/lib/next-band-tools.ts:41-64, A/criar/page.tsx:91 |
| Lista com filtro, etiquetas e "Ver" do Mural | não | não | sim | sim, com tamanho e hora | não | não | não | K/construtor/construtor-acervo.tsx |
| Data nos cartões da galeria | não | só no Continuar | sim | sim | sim | sim | sim | ui/src/components/ui/creator-gallery-band-explorador-galeria.tsx:635, creator-gallery-band.tsx:443 |
| Busca | não | com 13 ou mais | sempre | sempre | sempre | sempre | sempre | creator-gallery-band-explorador-galeria.tsx, studio/src/projects/ProjectList.tsx:860-972 |
| Filtro de linguagem no Estúdio | não | não | só com jogo em Python | desenhado com um jogo em Python | igual | igual | igual | studio/src/projects/ProjectList.tsx:536-541 |
| Trazer e baixar um jogo no Estúdio | não | sim, com um adulto | sim | sim | sim | sim | sim | studio/src/projects/explorador/ExploradorGamesGallery.tsx:118-143 e 541 |
| Selecionar e baixar tudo no Pinta | não | não | sim | sim | sim | sim | sim | pinta/src/components/gallery/GalleryScreen.tsx:210-218 |
| Trazer foto, arquivo e mapa no Pinta | não | não | não | sim | sim | sim | sim | o mesmo |
| Trazer um arquivo no Molda | não | não | não | sim | sim | sim | sim | molda/src/components/gallery/GalleryScreen.tsx:125-131 e 770 |
| Trazer de volta e caixa de 30 dias | Desfazer na hora | sim | proposta | proposta | proposta | proposta | proposta | creator-gallery-band-caixa.tsx |
| Criar jogo: o que aparece ao abrir | palco, mesa e Outro jogo | palco, mesa e Outro jogo | Jogo 2D e "Mais criações" | igual | igual, com linguagem e passos | igual, com linguagem | Em branco, Jogo 2D e Jogo 3D | studio/src/components/projects/NewProjectModal.tsx:214-300 |
| Tamanho do desenho | não escolhe | 16 a 64 e "Do meu tamanho" | 16 a 64 e Personalizado | igual | igual | igual | igual | pinta/src/components/gallery/NewAssetDialog.tsx |
| Mundo gigante, mapa isométrico e hexagonal | não | não | sim | sim | sim | sim | sim | NewAssetDialog.tsx:634-667 |
| Pôr no Mural | com um adulto | três passos, com um adulto (página Convívio) | janela | janela | janela | janela | janela | studio/src/components/layout/ShareDialog.tsx |
| "Antes de mostrar" e "De onde veio" | não | não | sim | sim | não | não | não | ShareDialog.tsx:133-140, core/src/creator-tools/pedagogical-presentation.ts:137 |
| "Como jogar" e "O que você fez e testou" | não | não | não | sim | não | não | não | ShareDialog.tsx:136-139 |
| "Sobre o seu projeto" | não | não | não | não | sim | não | não | ShareDialog.tsx:128-132 |

## 2. Corrigido

**Página Criar**

- **Criar, CriarTodas, CriarT e CriarC, seis faixas:** as datas viraram as do app. O Construtor diz "segunda"; o Inventor diz também a hora.
- **Criar, CriarT e CriarC, Construtor e Inventor:** voltou o filtro "Tudo" e o "Ver" ao lado de Publicado. A Ponte ganhou o texto inteiro do app e o botão "Abrir o Estúdio".
- **Criar e CriarC, Explorador:** saiu "Usar num jogo", que não existe nesta página. Entrou o "⋯" em cada criação.
- **Criar, Explorador:** saiu o aviso da próxima faixa. Só o Construtor e o Inventor têm.
- **CriarFechada, Construtor e Inventor:** o Molda fora do acesso aparecia. No app ele não aparece.
- **CriarVazio, FerFechada, FerFaixa, FerSemBlocos e FerMissao, seis faixas:** os textos e os botões voltaram aos do app.

**Galerias**

- **GalEstudio, GalPinta, GalMolda e GalPensa, Explorador:** os cartões mostravam data. No app a data só aparece no Continuar.
- **GalEstudio, Construtor:** saíram o filtro e a etiqueta de Python. O app só mostra o filtro a quem já tem jogo ou blocos de Python.
- **GalNao, Construtor:** saiu "Trazer um arquivo", porque essa faixa não traz arquivo no Molda.
- **As quatro galerias vazias e a busca sem resultado, seis faixas:** os textos são os do app em cada faixa.
- **GalMais, GalMaisC e os botões de cada criação, seis faixas:** "Mudar o nome" usa o lápis, como no app e nos editores.
- **GalPinta e GalMolda, Construtor e Inventor:** o castelo e o gato do alto apareciam cortados. Agora aparecem inteiros.
- **As galerias, seis faixas:** "8 guardados" bate com o número de criações na tela.

**Criar novo, modelos, trazer e baixar**

- **NovoEstudio, Construtor ao Visionário:** abria com todos os tipos à vista. O app abre só com Jogo 2D e "Mais criações".
- **NovoTipos, Construtor ao Visionário:** agora tem todas as criações da faixa. No Realizador a prancha saiu, porque os tipos já aparecem na primeira janela.
- **Modelos e NovoNome, Explorador:** voltaram a frase de cada modelo, "Ver rodando" e "Onde vai ser: No palco / Trocar".
- **NovoPintaPecas, Construtor ao Realizador:** entraram os tamanhos do mapa, o Mundo gigante, o isométrico e o hexagonal.
- **ModelosPinta:** o Explorador tem os 12 do app, em grupos. Do Construtor em diante são os 9 do catálogo.
- **NovoPinta e ModelosPinta:** as peças de chão eram uma flor. Agora são quadradinhos de grama, terra e água.
- **NovoMolda, NovoMoldaCeu e ModelosMolda, seis faixas:** nomes e passos do app. O modelo abre na hora, sem passos.
- **PensaPlanos, seis faixas:** "Passo 4 de 8" no Explorador, "3 de 8 missões prontas" nas outras, e o código no formato do app.
- **Todas as janelas da área, seis faixas:** o botão principal vem primeiro e "Agora não" ou "Voltar" vem depois. Estavam ao contrário Compartilhar, GalSelecionar, GalNome, GalNomeNao, TrazerCredito, NovoEstudio, NovoTipos, NovoNome, os passos do Pinta e do Molda e os modelos prontos.
- **Baixar, Explorador:** o botão era verde. Ficou amarelo, como "Baixar seleção".

**Compartilhar**

- **Compartilhar, Construtor ao Realizador:** entraram a explicação do começo, "Escrever com ajuda do Zappy" e o aviso final sobre atualizar o jogo.
- **Compartilhar, Inventor:** faltavam "Antes de mostrar" e "De onde veio", com os blocos que tiveram apoio do Zappy.
- **CompartilharFoi, Construtor ao Realizador:** entrou "Abrir o jogo".

**ProntoNoEstudio (Explorador):** mandava procurar em "Meus desenhos", que não existe no Estúdio do Explorador. Lá, o "+" dos Personagens abre "Quem vai entrar" e, no fim, o botão "Trazer do Pinta" (`studio/src/official-extensions/cena-viva/CenaArrumacao.tsx:329-375`, `CenaTrazer.tsx:108-110`). A tela agora diz: No jogo, toque em "Pôr" e depois em "Trazer do Pinta". O texto do app (`pinta/src/core/copy.ts:1435`) também precisa mudar.

**Telas novas (segunda rodada)**

Os caminhos começam em `packages/`.

| Tela | Faixas | Onde está no app |
|---|---|---|
| GalAntigo, o jogo antigo que não abriu | as sete | Explorador: studio/src/projects/explorador/ExploradorGamesGallery.tsx:236-258 e 825-855. Faísca: studio/src/projects/faisca/FaiscaGamesGallery.tsx:74-79 e 791. As outras: studio/src/components/projects/ProjectCard.tsx:464-472 e 586-600 |
| PensaSemZappy, a conversa desligada | Explorador ao Realizador | Explorador: pensa/src/components/explorador/ExploradorPlanos.tsx:93-118. As outras: pensa/src/components/screens/GameList.tsx:50, 131 e 232-237 |
| PensaCodigoNao, o código que não abre | Explorador ao Realizador | Explorador: ExploradorPlanos.tsx:149-153 e 270-316. As outras: GameList.tsx:243-256 |
| CompartilharOnde, escolher o mural | as sete | studio/src/components/layout/ShareDialog.tsx:818-850, core/src/institutions/walls.ts:371-392 e 466-487 |
| CompartilharRevisao, o jogo foi para a equipe | Faísca e Construtor ao Realizador | ShareDialog.tsx:560 e 720-745, hub/src/application/showcase/showcase.service.ts:383-400 |
| UsarQuem, "Quem vai entrar no jogo?" | Explorador | pinta/src/components/gallery/explorador/ExploradorDrawingsGallery.tsx:128-133 e 641-700 |
| UsarQual, "Qual vai entrar no jogo?" | Explorador | ExploradorDrawingsGallery.tsx:602-640 |

- **CompartilharRevisao no Explorador:** é a MuralFoiEquipe, da página Convívio, com as mesmas palavras.
- **UsarQuem** não estava no pedido. É a pergunta que vem antes de UsarQual, e sem ela não se entende de onde a tela vem.
- **CompartilharOnde** só aparece para quem tem dois murais ou mais.
- **PensaSemZappy, Construtor ao Realizador:** o app só tira "Nova ideia de jogo" e não diz o motivo. O desenho mostra isso.
- **GalAntigo na Faísca:** hoje é um cartão com o recado escrito e o "⋯". No desenho vira janela, com Ouvir e "Chamar um adulto".

**Faísca**

- **As quatro galerias e as quatro vazias:** voltaram a fala do Zappy, os títulos ("Todos os meus desenhos"), a frase dos dois começos e o tipo em cada cartão.
- **CriarT e CriarC:** paravam nas quatro ferramentas. Agora têm a fala do Zappy, Minhas criações e "Ver mais". No celular o dragão não perde mais os pés.
- **CriarVazio:** texto do app, com as quatro escolhas. Saiu o botão "Desenhar", que repetia uma delas.
- **NovoEstudio:** voltou "Outro jogo", que o app mostra a quem já ganhou outros blocos.
- **Modelos:** eram seis inventados. Agora são os quatro do app.
- **ProntoPinta e ProntoMolda:** "Usar num jogo" virou "Meus desenhos" e "Meus modelos". **ProntoPensa:** "Ver minha história" e "Fazer no Estúdio".
- **GalTirei e GalNao:** textos do app, com fechar o aviso e "Montar mesmo assim".
- **FerMissao:** é o jogo do plano, não o da aula.
- **Criar, GalEstudio e NovoEstudio:** o gato aparecia pela metade.

## 3. Ficou, com o motivo

- **"Jogo 2D e 3D" na galeria do Estúdio do Inventor.** O app diz "Jogo 2D e 3D" na página Criar (`A/criar/page.tsx:273-300`) e "Jogo 2D" na galeria. Deixei a primeira nas duas telas, porque a faixa cria em 3D.
- **FerFechada, FerFaixa e FerSemBlocos da Faísca.** O texto é mais curto que o do app. A tela manda a criança chamar um adulto, voltar ou ir para a aula.
- **Cenários do Molda.** Hoje só a equipe vê, então não aparecem para nenhuma faixa.
- **"Conhecer a Comunidade" no Realizador.** O app diz "Ver com o meu responsável". A pessoa já é adulta; está em `mudancas/t8-criar.md`.
- **Continuar em Criar e Trazer de volta, do Construtor em diante.** São as duas mudanças propostas, com o motivo faixa por faixa em `mudancas/t8-criar.md`.
- **"Ver" na segunda linha, Inventor.** Na lista de Criar a coluna é estreita. Dá para ler e tocar.

## 4. Peça comum e dúvidas

**Peça comum**

- Resolvido em `faisca-uniformizacao-2026-12-24/gen/lib.mjs` (`quadro`): `c-gatopraia` em "30% 50%" e `c-estrelas` em "16% 50%". Acrescentei duas coisas: `c-sapo2` em "88% 50%", porque o sapo sumia do mesmo jeito, e "58% 50%" para `c-gatopraia` em quadro deitado, porque com 30% a estrela saía cortada. No quiz (`gen/p7-aula.mjs:19`) o quadro ficou na proporção 3 por 2, pelo mesmo motivo.
- Resolvido em `faisca-uniformizacao-2026-12-24/gen/lib.mjs` (`tirar`): caixa cinza nas sete faixas. A lixeira vermelha ficou só em "Sair sem guardar" e "Apagar este quadro", que não voltam (`pensa/src/board/PensaBoardApp.tsx:1375`).
- A conferência automática acusa canto 26, 20 e 18 nos botões da Faísca, fora do canto da régua. Também vem da `lib.mjs`.
- A lista de "outro ícone" em "Mudar o nome de…" compara com a medida antiga. Some quando `confere.mjs --f` for rodado de novo.
- `confere-funcoes.mjs` não acusa nada nesta área. Os três avisos que restam são dos editores (EdPintaMapa do Explorador, EdMoldaT do Construtor e EdEstudioPonte do Inventor).

**Dúvida**

- **O código do amigo no Explorador.** A página e o cartão "Meus planos de jogos" aparecem para todos, mas o servidor só aceita o código de quem tem o Zappy (`members/src/interfaces/http/routes/pensa.routes.ts:114-124 e 350-355`). Quem tem menos de 9 anos digita um código certo e lê "Não deu para entrar agora". O desenho segue o app. Falta decidir: aceitar o código de todos ou esconder essa parte de quem não tem o Zappy.
- **"Voltar" nos passos.** Segui a regra em todas as janelas, então ele fica depois do amarelo. Em outras áreas ele ainda vem antes (`gen/t7-aula.mjs:210`, `gen/t6b-simulado.mjs:100`, `gen/t3b-cursos.mjs:157`).
