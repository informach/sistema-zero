# Recados, Como fazer e pedir ajuda: conferência

Foram olhadas 211 telas: 19 da Faísca e 32 em cada uma das outras seis faixas.

Nas linhas do app, K é `community-kids/src/components/kids` e A é `community-kids/src/app/(app)`. Tudo dentro de `packages`.

## 1. O que cada faixa permite nesta área

"Proposta" quer dizer que o app não tem ainda. Está em `mudancas/t11-ajuda.md` com o que o Guia diz, a razão de design e o que melhora.

| Função | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador | Onde está no app |
|---|---|---|---|---|---|---|---|---|
| Nome da ajuda | Me ajuda | Me ajuda | Como fazer | Como fazer | Como fazer | Como fazer | Como fazer | core/src/kids-platform/index.ts:86 |
| Escrever um recado de resposta | não (proposta: figuras e fala) | sim, e três frases prontas que saem no toque | sim | sim | sim | sim | sim | A/recados/[threadId]/recado-thread-client.tsx:300, K/explorador/convivio-recados.tsx:647 |
| Falar em vez de escrever, na resposta e no pedido | se a família ligou | igual | igual | igual | igual | igual | igual | community-kids/src/server/message-voice.ts |
| Ouvir cada mensagem | sim | sim | não | não | não | não | não | A/recados/[threadId]/recado-thread-client.tsx:274 |
| Abrir o jogo pela conversa | não | sim | não | não | não | não | não | K/explorador/convivio-recados.tsx:481 |
| Voltar à aula, quando a conversa é dúvida de aula | sim | "Abrir a aula" (a tela mostra a conversa de um jogo) | "Voltar à parte" | igual | igual | igual | igual | A/recados/[threadId]/recado-thread-client.tsx:219, K/explorador/convivio-recados.tsx:490 |
| Ver mensagens antigas | sim | sim | sim | sim | sim | sim | sim | A/recados/[threadId]/recado-thread-client.tsx:239, K/explorador/convivio-recados.tsx:552 |
| "Como funciona um recado" | não | não | sim | sim | sim | sim | sim | A/recados/page.tsx:100-120 e 176 |
| Preciso de ajuda | figuras (proposta; no app escreve) | seis assuntos, fala ou escrita | uma pergunta | três partes | uma pergunta | uma pergunta | uma pergunta | A/recados/help-center.tsx:341-414, K/explorador/convivio-recados.tsx:726 |
| Pedido guardado, esperando enviar | sim | sim | sim | sim | sim | sim | sim | A/recados/help-center.tsx:454, K/explorador/convivio-recados.tsx:302 |
| Algo me incomodou: precisa escrever? | não, a figura basta (proposta; no app precisa) | não, a figura basta | sim | sim | sim | sim | sim | A/recados/help-center.tsx:360-419, K/explorador/convivio-recados.tsx:953 |
| Algo me incomodou: microfone | não | não | não | não | não | não | não | A/recados/help-center.tsx:284, K/explorador/convivio-recados.tsx:1007 |
| Chamar um adulto | sim | sim | não | não | não | não | não | A/como-fazer/page.tsx, K/explorador/convivio-recados.tsx:1014 |
| Aviso de ferramenta ainda não liberada, dentro da explicação | sim | sim | sim | sim | sim | sim | sim | K/help/help-tool-notice.tsx:58-71, A/como-fazer/[slug]/page.tsx:99-106, core/src/creator-tools/learner-tools.ts:178-197 |
| A ajuda não veio | sim | sim | sim | sim | sim | sim | sim | K/help/help-unavailable.tsx, A/como-fazer/page.tsx:57-65 |
| Procurar na ajuda | não | sim, a lista aparece enquanto escreve | sim | sim | sim | sim | sim | K/explorador/espaco/ajuda.tsx:73, K/help/help-search.tsx |
| Duas dicas para começar | não (viraram assuntos) | não | não | não | não | não | sim | A/como-fazer/page.tsx:91-99 e 192 |
| "Falar com a equipe" no fim da explicação | não | sim | proposta | proposta | proposta | proposta | proposta | K/explorador/espaco/ajuda.tsx:432 |

## 2. Corrigido

**Conversa de um recado**
- Construtor ao Realizador (Recado, RecadoEnviando, RecadoRespostaNao, RecadoC): tinha "Abrir o jogo", que só existe no Explorador. Agora a conversa é uma dúvida de aula, com "Voltar à parte". A lista de Recados mudou para combinar.
- Explorador ao Realizador (Recado): entrou "Ver mensagens antigas".
- Explorador (Recado): a resposta pronta sai no toque, como no app (K/explorador/convivio-recados.tsx:647). "Enviar" só aparece depois de tocar em "Escrever" (RecadoEnviando, RecadoRespostaNao).
- Faísca (Recado): entraram "Ver mensagens antigas" e "Voltar à parte". A conversa agora é uma dúvida de aula.

**Telas que faltavam**
- Faísca (RecadosGuardado, PedirGuardado, AjudaNao): o pedido que espera para ir e a ajuda que não veio.
- As sete faixas (AjudaFerramenta): "O Pinta ainda não está liberado neste perfil. Você pode ler o passo a passo mesmo assim, para quando ele estiver liberado." Na Faísca a frase é mais curta e tem Ouvir. Nessa tela não há botão de abrir a ferramenta, como no app.

**Botões das janelas**
- O principal vem primeiro (PedirAjuda, PedirGravando, PedirNao, Incomodou, IncomodouNao, IncomodouFoi; Explorador ao Realizador) e também no pedido guardado (RecadosGuardado). As da Faísca já estavam assim.
- Faísca (Recado, PedirAjuda, Incomodou): "Enviar" com o ícone de enviar. `confirmar`, em `gen/lib.mjs` da Faísca, passou a aceitar o ícone.

**Algo me incomodou**
- Faísca (Incomodou): saiu "Contar falando". O app não deixa usar o microfone nesse relato, em nenhuma faixa. As quatro figuras agora são as do app: "Uma pessoa adulta", "Outra criança", "Algo que vi aqui" e "Outra coisa".
- Faísca (RecadosNao): "Preciso de ajuda" e "Algo me incomodou" continuam na tela quando a lista não vem, como no app.
- Faísca (Recados, RecadosVazio, RecadosNao): "Algo me incomodou" ganhou o mesmo escudo das outras faixas.
- Todas (IncomodouFoi): "Voltar para Recados" com seta. No Explorador os dois botões têm o mesmo tamanho.

**Me ajuda e Como fazer**
- Explorador (MeAjuda, MeAjudaT): saiu o botão "Procurar", que o app não tem.
- Explorador (AjudaBusca): o que foi achado aparece em cartões com figura e Ouvir.
- Explorador ao Realizador (AjudaVazia): textos do app.
- Explorador ao Realizador (AjudaPasso): "Falar com a equipe" com o mesmo ícone de carta das outras telas.
- Construtor ao Realizador (MeAjuda): o exemplo do campo de busca não usa mais a palavra "salvar".
- Faísca (AjudaPasso): o passo "Toque no balde." mostrava o peixe pronto. Agora mostra o balde.

## 3. Ficou, com motivo

- **"Chamar um adulto" no pedido de ajuda do Explorador**: no app só aparece em "Algo me incomodou". Ficou porque a faixa ainda conta com um adulto por perto.
- **Tipos de recado "Seu jogo", "Sua dúvida" e "Seu desenho"** em todas: são as palavras do Explorador, mais novas e mais curtas.
- **"Outro participante"** no lugar de "Outra criança", do Arquiteto em diante: ninguém nessa idade é chamado de criança.
- **"Algo me incomodou" não se repete dentro do pedido de ajuda** no Explorador: a janela abre em cima de Recados, onde o botão já está.
- **As duas dicas da Faísca** ("Quero brincar nas ilhas" e "Quero criar") viraram assuntos.
- **"Enviar" verde com o campo vazio**: é o desenho-base das telas de escrever. No app o botão só acende depois que a pessoa escreve.
- **"Voltar para Recados" amarelo** depois de contar o que incomodou: é o único próximo passo.

## 4. Peça comum e dúvida

- **O outro texto do aviso**, "O X chega na faixa Y": existe no código (K/help/help-tool-notice.tsx:58-61), mas com as ferramentas de começo de cada faixa ninguém chega nele. A equipe pode mudar essa lista na autoria, e não olhei a que está no ar. O Estúdio, o Pinta e o Molda abrem em todas, e o Pensa não espera faixa (core/src/creator-tools/learner-tools.ts:159-165). Por isso não tem tela.
- **"Abrir o jogo" pela conversa**: decidido pela Helena em 24/12/2026, vale nas sete faixas. Prancha `RecadoJogo`.
- **Arte nova na Faísca**: `assets/cv-balde-um.svg`, copiada das outras faixas. Precisa subir junto com as telas.
- **Pontinhos do passo a passo da Faísca** (#c3cede) e o fundo da espera (#deeaff) não estão na paleta.
