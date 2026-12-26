# Mural, Comunidade, Nossa turma, Clube e Oficinas: conferência

Foram olhadas 292 telas: 11 da Faísca, 53 do Explorador, 51 do Construtor, 49 do Inventor, 44 do Arquiteto, 42 do Visionário e 42 do Realizador.

Nas linhas do app, K é `community-kids/src/components/kids`, A é `community-kids/src/app/(app)`, HUB é `hub/src/application`, LIVE é `member-shell/src/components/live`. Tudo dentro de `packages`.

## 1. O que cada faixa permite nesta área

| Função | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador | Onde está no app |
|---|---|---|---|---|---|---|---|---|
| Onde fica no menu | Mural (só na proposta) | Mural, direto | Comunidade: Nossa turma, Mural e Clube | igual | igual | igual | igual | core/src/kids-platform/index.ts:80-86, K/nav.ts:95-108 e 358 |
| Oficinas no menu | não | não, a página existe | não, a página existe | sim | sim | sim | sim | core/src/kids-platform/index.ts:84, A/oficinas/page.tsx |
| Página Comunidade | não | vai direto ao Mural | sim | sim | sim, com a porta Nossa turma | sim | sim | A/comunidade/page.tsx:95-262 |
| Colegas da oficina (Nossa turma) | não | não | não | não | sim | não | não | K/arquiteto/arquiteto-comunidade.tsx, A/comunidade/turma/page.tsx |
| Ver e jogar | sim (só na proposta) | sim | sim | sim | sim | sim | sim | K/kids-space-detail.tsx:318-460, K/explorador/convivio-mural.tsx:358 |
| Reagir | "Gostei!" e 3 figuras (só na proposta) | 3 frases prontas | 8 desenhos | 8 | 8 | 8 | 8 | K/explorador/convivio-mural.tsx:48, K/kids-space-detail.tsx:46 |
| Comentar com texto livre no Mural | não | não, o servidor recusa | sim | sim | sim | sim | sim | HUB/threads/thread.service.ts:180-186, K/kids-space-detail.tsx:739-776 |
| "Comece com" | não | não | sim | sim | não | não | não | K/kids-space-detail.tsx:739-742 |
| Ordem dos jogos | não | Novos e Mais jogados | 3 ordens | 3 ordens | 3 ordens e Minha turma | 3 ordens | 3 ordens | K/mural-sort.ts:12-40 |
| Filtro "Quem criou" | não | não | sim | sim | sim | sim | sim | K/kids-space-content.tsx:251 |
| Fazer a minha versão | não | sim, em blocos | sim, em blocos | sim, em blocos | sim, também com código | igual | igual | community-kids/src/server/remix-tier.ts, community-kids/src/lib/remix-lock.ts:19-37, core/src/age-bands/index.ts:142-146 |
| Copiar link e cartão | não | só do próprio jogo | sim | sim | sim | sim | sim | K/explorador/convivio-mural.tsx:573, K/explorador/mural-mostrar.tsx:812-847, K/kids-space-detail.tsx:141-250 |
| Algo me incomodou | sim (só na proposta) | 4 motivos, falar ou escrever | escrevendo | escrevendo | escrevendo | escrevendo | escrevendo | K/explorador/convivio-incomodo.tsx:28-56, K/kids-space-content.tsx:339 |
| Mostrar um jogo | chama um adulto (só na proposta) | pedido a um adulto | pedido | pedido | direto, com 13 anos ou mais | direto | direto | A/mural-dos-criadores/page.tsx:62, K/explorador/mural-mostrar.tsx, K/mural-mostrar-faixas.tsx |
| "O que decidiu e por quê" | não | não | não | não | sim | não | não | studio/src/components/layout/ShareDialog.tsx:128, K/kids-space-detail.tsx:784 |
| Pedir para a equipe olhar de novo | não | 2 frases, falar ou escrever | escrevendo | escrevendo | escrevendo | escrevendo | escrevendo | K/explorador/convivio-avisos.tsx:284, member-shell/src/components/hub/moderation-notices.tsx:95-300 |
| Perfil: posição e conquistas | não | não | sim | sim | sim | sim | sim | K/explorador/espaco/perfil-publico.tsx:27, K/public-profile-view.tsx:53-130 |
| Clube | não | se a família liberar; frase, voz ou texto | escreve | escreve | escreve | escreve | escreve | K/explorador/convivio-clube.tsx, K/kids-space-content.tsx:401-560, K/kids-clube-off.tsx |
| "Como você quer participar" da oficina | não | não | não | sim | não | não | não | A/oficinas/page.tsx:41, K/inventor/como-participar.tsx |
| Sala ao vivo com conversa escrita | não desenhada | sim | sim | sim | sim | sim | sim | LIVE/live-learner-room.tsx:1892 e 2269 |

"Só na proposta" quer dizer que o app não mostra hoje. Na Faísca, foi a Helena que decidiu pôr o Mural.

## 2. Corrigido

**Mural e jogo aberto**
- Cartão do jogo (Construtor e Inventor): as reações viraram só número, como no app, e o comentário diz de quem é.
- Cartão do jogo (todas menos a Faísca): o jogo da equipe leva o selo "Equipe Sistema Zero". Do Construtor em diante há jogadas e "Atualizado".
- Filtro "Quem criou" (Construtor em diante): faltava e entrou.
- "Publicar" virou "Pôr um jogo no Mural" (Arquiteto em diante).
- Jogo aberto (Explorador): voltaram as três frases do app (Gostei, Ideia legal, Me fez rir), e cada mensagem ganhou Ouvir e o escudo.
- Jogo aberto (Construtor em diante): entraram as oito reações, na ordem do app, e a linha "De onde veio". Os começos de frase ficaram inteiros.
- Acesso de presente: o texto é o do app. No Explorador aparecem só os números.
- Algo me incomodou: motivos do app no Explorador e "O que aconteceu de errado?" do Construtor em diante.
- Jogo que usa código: a janela agora diz que o código chega no Arquiteto e aparece também no Construtor e no Inventor.
- Avisos da equipe: textos do app. Depois do pedido, o jogo fica "A equipe está olhando" na mesma página.

**Mostrar um jogo**
- Pedidos (Explorador, Construtor e Inventor): os estados são os do app. Saíram datas e frases inventadas.
- Combinados: só os três do app. "Agora não" ficou ao lado do botão que segue.

**Perfil de outra criança**
- Explorador: o quarto fica no alto e não há posição nem conquistas.
- Construtor em diante: entraram Jogar em cada jogo e nomes de conquistas que existem.
- Os jogos de cada perfil não repetem mais jogos de outra pessoa.

**Clube e Comunidade**
- O nome é "Clube dos Criadores" em todas.
- Explorador: os assuntos viraram cartões e há três jeitos de começar (mostrar um jogo, falar ou frase pronta).
- Construtor em diante: "Começar conversa", aba "Recados da equipe" com cadeado, conversa fixada com o selo da equipe e combinados à vista no fim.
- Fechado, desligado, vazio e falha: textos do app.
- Comunidade: o título é "Nossa turma" no Construtor e no Inventor, igual ao item do menu.

**Oficinas**
- O título é "Oficinas ao vivo", como no app (no Inventor, "Oficinas").
- Entraram "Suas oficinas" (Construtor em diante) e "Os encontros" em cartões (Explorador). O botão Parar ficou vermelho.

**Faísca** (`p8-ajuda.mjs`, só as telas desta área)
- Oficinas: a professora é a Helena (era o Júlio).
- Perfil: saiu o botão "Visitar", que o app não tem, e os jogos do Beto são só dele.
- Mural e Clube fechados: "ainda não abre para você", como nas outras faixas.
- Duas cores fora da paleta foram trocadas.

**Nomes e rostos**
- Cada rosto de colega tem um nome só dentro de cada faixa. Todos os nomes são inventados e sem sobrenome.

## 3. Ficou, com motivo

- **Mural da Faísca.** É o mais simples: sem ordem, sem número, sem comentário escrito, sem minha versão e sem link.
- **Cartão do Mural com um botão só (Construtor em diante).** Copiar link, Cartão e Fazer a minha versão passaram para dentro do jogo. O motivo está em `mudancas/t10-convivio.md`.
- **Conversa escrita na sala ao vivo do Explorador.** O app deixa. A regra das frases prontas vale só para o Mural.
- **Clube desligado no Realizador.** A tela não fala da família, porque o app trata essa faixa como adulta. O texto do app hoje fala da família em todas.
- **Mesma palavra com outra cor (20 avisos).** O amarelo é o próximo passo da tela. "Jogar" é amarelo no jogo aberto e branco na lista.
- **Mesma palavra com outro ícone (12 avisos).** São palavras com dois usos: "Comunidade" é menu e também filtro, "Parar" é do teste de microfone.

Montagem: nenhuma tela com estouro. Contraste, tamanho de letra, tamanho de botão e largura de janela: zero aviso.

## 4. Peça comum e dúvida

**Para a Helena decidir**
1. **Faísca no Mural.** Hoje o servidor deixa a Faísca ver, mas recusa reagir (`HUB/access/access-resolution.service.ts:167`, `HUB/reactions/reaction.service.ts:42`). "Gostei!" e o recadinho por figura só funcionam se isso mudar. Se não mudar, saem da tela.
2. **"Algo me incomodou"** está igual em todas as faixas. No app, do Construtor em diante o botão se chama "Avisar a equipe".
3. **Perfil fechado.** A tela diz "Este espaço não está aberto". No app aparece a página de "não encontrada" (`A/crianca/[profileId]/page.tsx:27`).

**Para o coordenador (peça comum)**
1. Canto do botão grande: a peça comum soma 3 ao canto da régua (`../padrao-plataforma-2026-12-24/gen/pecas.mjs:25`; no Explorador dá 21 em vez de 18), e a Faísca usa 26 em vez de 22. São 195 avisos só nesta área. Proposta: pôr a linha "Canto do botão grande" na régua do PADRAO e ensinar o `confere.mjs:56`.
2. A cor `#ff9bc4` dos confetes da `festa` está fora da paleta (`MuralNoAr`).
3. Faltam ícones de festa, palmas e impressora. Usei presente e mão; "Imprimir" ficou sem ícone.
4. O ícone de estrela é cheio, e os outros das reações são só contorno.
5. O PADRAO.md precisa ser gerado de novo, porque os modelos desta área mudaram de texto.
