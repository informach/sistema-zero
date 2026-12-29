# Multiplayer, Etapa 5: direitos (quem abre sala e quem entra)

> Aplicar `executing-plans` e `no-workarounds`. Segue a ordem decidida em 07/12: servidor online
> primeiro (Etapa 6, no ar na staging desde 11/12), depois os direitos, depois um motor por vez.

**Objetivo:** trocar a trava da construção (`ConstructionTeamPolicy`, só a equipe) pela regra de
verdade, pela mesma porta `HostingPolicy`, sem mudar o acesso de nenhuma matrícula antiga.

## O que o levantamento de 11/12 encontrou na origin/staging

- **A autoridade que vale hoje** para criar no Estúdio Completo é a do editor:
  `FreeStudioAccessService`, com o guard antigo (`AccessCheckService`, refs `estudio-completo`) e a
  faixa (`ToolAccessService.capabilitiesOf`). O `executeQualified` já devolve `nextChangeAt`, o
  próximo instante em que o acesso muda.
- **O modelo novo de direitos** da Família (`core/access-rights`, `AccessDecisionService`,
  `/members/internal/access/decisions`) existe e roda em **sombra** nas telas das ferramentas do
  Kids. Ninguém de fora o consome como autoridade ainda.
- **Os controles dos pais** (`core/parent-controls`) não têm chave de Multiplayer.
- **O financeiro V2 das MP-09 a MP-13** continua só na branch antiga, porque mudaria matrículas
  antigas (`unregistered` → `review`). Os produtores novos de fontes (compra, bolsa, ingresso) já
  existem na Família.
- **A borda** repassa ao Multiplayer o usuário, o papel e a conta do responsável. Não repassa o id
  da sessão (`x-auth-kids-session-id`, `x-auth-regular-session-id`).

## Decisões de desenho

1. **Uma fonte de direito, a do editor.** Quem pode abrir uma sala do próprio projeto salvo é quem
   pode criar no Estúdio Completo agora, pela mesma regra do editor. Assim nenhuma matrícula antiga
   muda e o Multiplayer não vira compra à parte. A sombra compara com o modelo novo. Quando a
   Família trocar a autoridade, a troca acontece num lugar só, dentro do Members.
2. **O financeiro da branch antiga não entra.** As MP-09 a MP-13 são requalificadas como
   "consome a autoridade vigente". A branch fica como histórico, e o código dela não é apagado.
3. **O prazo T é o `nextChangeAt`.** A sala guarda esse instante. Ao chegar nele, o servidor
   pergunta de novo:
   - continua aberta se houve renovação;
   - fecha se não houve.

   Também há uma reconferência periódica para as revogações (controles dos pais, conta desativada).
   O prazo nunca é ampliado no consumidor.
4. **Participar não é comprar.** Quem entra na sala de outra pessoa precisa de três coisas:
   - identidade pronta;
   - a chave dos pais ligada;
   - convite válido.

   Licença não é exigida. O convidado sem assinatura ocupa vaga da sala, não vaga de aprendizagem.
5. **A Escola fica desligada.** Sessão de escola é recusada até o aceite escolar próprio. Vínculo
   escolar não cria direito nem guarda.

## Mudanças no Core (precisam do aprovo dela antes do commit)

| Arquivo | Mudança | Lote |
| --- | --- | --- |
| `core/src/multiplayer/hosting-decision.ts` (novo subpath) | Contrato S2S Members↔Multiplayer. **Pedido:** ator, sessão, finalidade (`host` ou `participate`) e origem. **Resposta:** permitido ou motivo, `recheckAt`, `policyVersion` e `rightsEpoch`. | 5.1 |
| `core/src/parent-controls/index.ts` | Duas chaves: `multiplayerParticipar` e `multiplayerHospedar`, desligadas por padrão no Kids. Leitores aceitam a ausência como desligada. | 5.2 |
| `core/src/multiplayer/invitation.ts` (novo subpath) | Convite fechado, aprovação do anfitrião e do responsável, reações prontas. Não há chat. | 5.3 |
| `core/src/family-identity` (purpose `sponsored-play`) | Perfil gratuito de convidado, até três por responsável. | 5.4 |

Nada no Core é importado pelo índice `@sistemazero/core/multiplayer` no editor.

## Lotes

### 5.1 · Autor abre sala pelo direito do editor (MP-17 política, MP-11 requalificada)

- **Members:** `POST /members/internal/multiplayer/hosting-decisions`, com token próprio, sem rota
  no gateway.
  - Para `host`, usa o `FreeStudioAccessService` (`creation`, na linguagem do manifesto) do
    autor do projeto salvo e devolve `recheckAt = nextChangeAt`.
  - **Ajuste da implementação:** a identidade é a que a borda injetou (os `x-auth-*` de
    identidade, repassados pelo Multiplayer no corpo), com o mesmo `resolveStudioFreeActor` do
    editor. A prova da sessão no Auth a cada pergunta fica para a 5.5 (revogações), junto com o
    repasse do id da sessão pelo gateway.
  - Recusa conta inativa, suporte, computador, perfil que não é o autor e Escola.
  - Os três motivos do editor (produto, faixa, curso) viram um só, `editor_rights`: o erro do
    editor não tem código, e o texto não é contrato. O editor continua mostrando o motivo exato.
- **Multiplayer:** `MembersHostingPolicy` substitui a `ConstructionTeamPolicy` atrás de uma
  variável (`MP_HOSTING_POLICY=members`; padrão `construction`).
  - A sala guarda `recheckAt` (`access_end`). Reconfere um minuto antes, de 15 em 15 s, grava o
    prazo novo e fecha no prazo sem renovação confirmada.
  - Depois do prazo, ninguém novo entra nem recebe o jogo da sala.
  - Members fora do ar é indisponível, nunca liberado.
  - Lugares na 5.1: o anfitrião autorizado e a equipe. Os outros entram com a 5.2 e a 5.3.
- **Correção da revisão independente (11/12):** o `nextChangeAt` não é o fim do direito. No perfil
  do modelo novo é a janela de leitura (~2 s): a criança não conseguiria nem entrar na própria sala.
  No modelo antigo é o vencimento de QUALQUER matrícula: um presente de curso vencendo fecharia a
  partida. Agora são duas datas:
  - **`accessEnd`** é o fim da UNIÃO das fontes que dão o Estúdio Completo. Vem do `coverage` do
    `executeQualified`, nos dois caminhos. É o que fecha a sala.
  - **`recheckAt`** é a próxima reconferência, com teto de 1 h (revogação, reembolso). Sem
    resposta nela, a sala segue até o fim.

  A coluna `rights_recheck_at` (migration 0009) guarda a reconferência para a retomada. A prévia da
  equipe não reconfere, porque sem sessão não seria reconhecida.
- **Fica para a 5.5 (achado da revisão):** a reconferência sem sessão não confere a situação da conta.
  Uma conta suspensa que mantém a matrícula segue hospedando até a sala esvaziar ou a fonte sair.
  A prova da sessão e da conta no Auth entra com as revogações.
- **Testes negativos primeiro:**
  - sem licença;
  - licença vencendo no meio da sala;
  - renovação mantém a sala;
  - suporte;
  - Escola;
  - Members fora;
  - sessão trocada;
  - projeto de outro perfil.

### 5.2 · Chaves dos pais (MP-14, aceite familiar)

**Desenho detalhado (11/12, depois do 5.1):**
- **Core `parent-controls`:** as chaves `multiplayerParticipate` e `multiplayerHost`, desligadas no
  `DEFAULT_PARENT_CONTROLS` (como as falas gravadas). Sem linha guardada, a criança não joga online.
- **Members:**
  - duas colunas `boolean not null default false` em `parent_controls`, com migration gerada pelo
    `db:generate`, sem `when` à mão;
  - repositório e DTO.
- **Core `hosting-decision`:**
  - a finalidade `participate` (participante tipado, sem licença);
  - os motivos `guardian` (chave desligada) e `daily_limit`.
- **Members, na decisão:**
  - **Criança anfitriã:** `multiplayerHost` e o limite do dia (`usage.today(...).blocked`), além da
    regra do editor.
  - **Criança participante:** `multiplayerParticipate` e o limite do dia.
  - **Adulto:** sem chave.
  - **Prazo:** na criança, `recheckAt = agora + 5 min` (o `accessEnd` continua o fim da cobertura).
    Desligar uma chave ou estourar o limite vale em no máximo 5 minutos. A 5.5 torna o efeito
    imediato, com o aviso do Members ao Multiplayer.
- **Multiplayer:**
  - o lugar de quem não é anfitrião pergunta `participate`, além de anfitrião ou equipe até os
    convites da 5.3;
  - cada lugar de criança guarda o próprio prazo e é reconferido. Negado tira só aquela pessoa, sem
    congelar os colegas;
  - na sala, negado para o anfitrião fecha a sala;
  - a `RightsWatch` passa a sempre respeitar o intervalo entre tentativas, para que prazos curtos
    e seguidos não virem pergunta a cada segundo.
- **Família:** a seção "Jogar com outras pessoas" na aba Limites, com os dois `LimitSwitch`.
  - Ela só aparece quando o Multiplayer estiver aberto para as famílias, por variável do app
    (ligada só na staging).
  - **Textos:**
    - "Deixar {nome} entrar nas salas de jogo de outras pessoas";
    - "Deixar {nome} abrir salas com os jogos que criou".

- **As duas chaves e o efeito de cada uma:**
  - desligar "participar" tira só a criança;
  - desligar "hospedar" fecha as salas das criações dela.
- **Onde ficam:** na tela de controles da Família, no mesmo padrão da chave do Clube.
  - Os dois responsáveis confirmados podem mudar.
  - O limite diário vale no servidor, sem congelar os colegas.
- **Revogação:** evento consumido pelo Multiplayer.
- **Testes:**
  - dois adultos;
  - terceiro responsável sem vaga;
  - adulto sem vínculo;
  - saída de responsável;
  - limite diário durante a partida.

**Feito no 5.2 (11/12):** as chaves no Core e no Members (migration 0319), a decisão `participate` e as chaves na decisão `host` (criança: chave e limite do dia, reconferência em 5 min), a seção na Família atrás de `MULTIPLAYER_FAMILY_CONTROLS` (desligada até a 5.3, porque o texto promete convite). **Vai para a 5.3:** a conferência `participate` em cada lugar e a reconferência por lugar no Multiplayer. Hoje só a equipe e o anfitrião ocupam lugar; criança de fora só entra pelo convite.

**Revisão independente da 5.2 (11/12), corrigido:**
- **Renovação antecipada:** no modelo novo, a licença que começa no fim da atual agora continua a cobertura (`chainedEnd`). Nas matrículas antigas, a renovação já conta como ativa.
- **Fim da criança:** passa a ser o menor entre a cobertura, o tempo que resta no dia e 15 min de prova. Com o Members fora do ar, a sala da criança acaba sozinha.

**Registrado, sem código agora:**
- **Ordem de publicação:** o contrato S2S é estrito nos dois lados. O Members e o Multiplayer saem na mesma onda; um lado sozinho só deixa salas sem abrir, sem liberar nada.
- **Salas de antes da 0009:** nunca houve sala na regra do editor, e as da construção têm `access_end` nulo.
- **Textos da Família:** a rota aceita as chaves mesmo com a seção escondida. O texto "tira da partida em até 5 minutos" só vale com a conferência por lugar da 5.3; a variável só liga depois dela.

### 5.3 · Convites e moderação (MP-19)

- **Convite:**
  - é fechado, de uso limitado e com prazo;
  - o anfitrião aprova;
  - para criança, o responsável aprova.
- **Moderação:**
  - reações prontas, sem chat, voz ou câmera;
  - denunciar e bloquear.
- **Privacidade do projeto:** quem tem lugar recebe só o que a sala precisa para rodar. Isso revê a
  decisão provisória da 6.4 de entregar o `/artifact` inteiro.
- **Proteção:** o convite não enumera crianças nem leva escola, localização ou nome completo.

**Divisão da 5.3 (11/12):**
- **5.3a, feita:**
  - **Contrato no Core:** `@sistemazero/core/multiplayer/invitation`. O código tem 32 bytes em base64url e só o hash fica guardado. O convite dura 24 h sem uso e no máximo 7 dias. O pedido espera 10 min, com no máximo 8 pedidos esperando por sala.
  - **Serviço:** `InvitationService` com issue, resolve, request, status, pending e decide.
    - Só quem hospeda gera e decide; gerar outro convite revoga o anterior.
    - A consulta responde igual quando o código é inválido, vencido ou de sala fechada.
    - Pede só quem é da MESMA conta da sala (a família).
    - O nome que quem hospeda vê vem da sessão; a migration 0010 cria `display_label`.
  - **No lugar:** o `admitted` vai à `HostingPolicy`. Quem tem o pedido aprovado entra pela decisão `participate` de agora (chave dos pais e limite do dia). A equipe continua entrando direto até a 5.5.
  - **Borda:** seis rotas novas, só da equipe enquanto durar a trava.
- **5.3b:**
  - outra família e convidado: o apelido público do Auth no lugar do nome, a aprovação do responsável daquela criança (por pedido) ou o vínculo de confiança (`trusted_play_links`, revogável);
  - a tela do responsável vai com a proposta das telas (MP-46).
- **5.3b, servidor feito (22/12, Core aprovado por ela):** o pedido de outra família espera o
  responsável daquela criança (`guardian_pending`), quem hospeda vê só o apelido público, o
  responsável aprova ou recusa e pode marcar a criança amiga (vínculo de confiança, desfeito na
  hora com reconferência dos lugares). Members responde o apelido e a guarda pela rota privada
  `play-people`. Borda e BFF do Família com a trava da equipe mantida. Adulto de outra conta segue
  recusado. Ficam para depois: as telas (proposta), os convidados gratuitos (5.4) e a saída da
  trava (5.5).
- **5.3c:**
  - expulsar com bloqueio na sala e giro do convite;
  - reações prontas e silenciar;
  - denúncias limitadas;
  - troca de anfitrião por `(joinedAt, profileId)`;
  - reconferência por lugar (tira só a pessoa).
- **Telas do editor e do laboratório (equipe):** gerar o código, pedir e aprovar, num lote de interface próprio.

### 5.4 · Convidados gratuitos (MP-15)

- **Identidade:** o purpose `sponsored-play` no Auth cria até três perfis por responsável, com
  apelido controlado.
- **O que o token do convidado alcança:**
  - o próprio perfil;
  - o convite;
  - a sala.
- **O que ele não alcança:**
  - curso;
  - editor;
  - publicação;
  - recompensas;
  - compras.
- **Testes:**
  - replay de consentimento;
  - retirada do vínculo;
  - reenvio de convite;
  - exclusão de dados.

- **5.4, servidor feito (22/12, Core aprovado por ela; telas aprovadas no canvas, ficam para
  depois):**
  - **Core** (`core/family-identity/sponsored-play`): até 3 convidados por responsável, apelido
    montado de listas fechadas (bicho + cor concordando + número 1 a 99, "Raposa Roxa 14"; lista
    inicial, a equipe pedagógica revisa), código de 32 bytes (só o hash, uso único, 24 h), a
    claim `guest` (`core/security/guest-session`) e, no Multiplayer, `audience`/sessão `guest` no
    `participate` e no `subject-standing` (o autor continua sem `guest`).
  - **Auth** (migration 0065): criar/listar/apagar e gerar o código pela sessão regular própria do
    responsável; troca pública do código (limite por IP no Auth e na borda) pela sessão de
    convidado, que vale até o fim do código; validação a cada pedido pela borda; prova S2S da
    sessão para o Members; apagar revoga códigos e sessões e avisa o Multiplayer
    (`profile_archived`).
  - **Borda:** o token do convidado só alcança `GET /auth/guest/me`, o convite (consultar, pedir,
    ver o pedido) e a sala (lugar, conexão, jogo, denúncia); testes negativos de curso, editor,
    publicação, recompensas, compras, área dos pais e abrir/mandar na sala. Cabeçalho novo
    `x-auth-guest-session-id`.
  - **Members:** o convidado participa sem licença nem chave dos pais enquanto existe e a sessão
    vale; nunca hospeda; reconfere como a criança. A guarda do convidado é da conta que o criou.
  - **Multiplayer** (migration 0018): pede sempre como outra família (`guardian_pending`), o
    rótulo é o apelido do token, nunca hospeda nem recebe a vez de anfitrião.
  - **BFF do Família:** `/api/multiplayer/responsavel/convidados[/:guestId[/codigo]]`, com a
    conferência da 5.3b (`readParentSession`, `x-sz-session` nas escritas) e a trava da equipe.
  - **Fica para depois:** as telas (do responsável e a entrada do convidado), a saída da trava
    (5.5) e os testes de replay de consentimento e reenvio de convite do plano original (o
    convidado não tem consentimento próprio nesta etapa: quem cria é o responsável, na sessão
    dele).

### 5.5 · Corte e revogações (MP-25) e fim da trava da equipe

- **O que derruba uma sala ou uma participação:**
  - conta desativada;
  - guarda retirada;
  - chave dos pais;
  - fim do direito em T, inclusive com a sala aberta.
- **Sala encerrada não volta.**
- **5.5b (21/12, Core aprovado por ela, inclusive a rota nova do Auth):** antes, a reconferência não
  conferia conta suspensa, sessão encerrada nem guarda retirada. Agora a SALA confere a condição do
  autor sem sessão (`core/multiplayer/subject-standing`, rota nova no Auth), para sair da conta não
  fechar a sala dos outros; cada LUGAR confere a sessão de quem o ocupa (campo `session` no
  `hosting-decision`, com a conta dona dela). O adulto participante passa a reconferir a cada 1 h.
- **5.5c (aprovada, feita em 21/12):** aviso imediato `profile-revocation` de quem grava a mudança
  (Members: chaves dos pais, matrícula revogada ou vencida; Auth: suspensão ou bloqueio, perfil
  arquivado, guarda retirada) ao Multiplayer, que manda reconferir na hora as salas e os lugares
  dessas pessoas. Variáveis: `MP_REVOCATION_TOKEN` no multiplayer e `MULTIPLAYER_REVOCATION_URL` +
  `MULTIPLAYER_REVOCATION_TOKEN` no members e no auth. 5.5d: também ao sair da conta e na exclusão
  pelo Admin.
- **5.5e (22/12):** a confirmação da remoção adulta V2 (que bloqueia a conta) avisa com
  `account_removed`; trocar ou redefinir a senha (que derruba todas as sessões) avisa com
  `session_ended`. Na abertura e na entrada fora da sessão de estudo (o adulto e a prévia da
  equipe, sempre pela conta adulta), o Members pergunta ao Auth a condição da conta
  (`subject-standing`), em paralelo com a regra do editor, porque o token da borda continua
  válido até 15 min depois do bloqueio e quem a reconferência tirou voltava por ele. A sessão de
  estudo da criança a borda já confere no Auth a cada pedido. O fim de assinatura e a saída antecipada do comércio da
  Família mexem só nas fontes do modelo novo de direitos (`access_grant_sources`), que ainda
  roda em sombra: não mudam o direito do editor e não pedem aviso. Quando o modelo novo passar a
  decidir o editor, `FulfillPurchasedComponentsService.endSubscription` e `endLicenseEarly`
  passam a avisar pela conta da compra.
- **A trava sai:** a `TEAM_ROLES` deixa as rotas `/multiplayer/*` do gateway, e a `HostingPolicy`
  vira a única regra.
- **Antes de a trava sair (achado da revisão da 5.3c parte 2):** a sala sem anfitrião grava esse
  estado no banco, e a reserva de lugar passa a recusar gente nova enquanto ele durar. **Feito na
  5.5a (21/12):** coluna `rooms.hostless_since` (migration 0013); a reserva recusa com
  `INVITE_INVALID`; a troca e a volta de quem hospedava apagam; a sala retomada continua o prazo.
- **A extensão no editor continua só para admin** até as telas (MP-45 a MP-48).

### MP-16 · Aparelho `studio-play`: retirada

**Correção de 11/12:** a MP-16 NÃO vai para nenhuma "etapa do desktop". O plano não tem desktop desde 07/12, e o projeto baixado não fala com a plataforma. A MP-16 foi retirada (nota na seção dela, no subplano 02). O que está abaixo era a proposta errada, guardada como histórico.


- **Para onde vai:** para a Etapa 8, junto com o desktop (MP-49), que é o único consumidor.
  - No navegador, o Kids já usa a sessão do aparelho autorizado.
  - Fazer agora criaria um fluxo de aprovação sem nenhum app que o use.

## Fechamento de cada lote

O fechamento segue a regra da frente:
1. testes negativos primeiro;
2. CI na ref `qa/...` do SHA exato;
3. revisão independente;
4. recibo em `docs/qa/multiplayer/ETAPA-5-x-*.md`;
5. integração na staging;
6. conferência na staging com a conta da equipe e com uma conta Kids de teste.

**Trava da equipe retirada (22/12/2026, pedido dela de fechar o passo 2):** com a 5.3b e a 5.4
prontas e revisadas, as rotas `/multiplayer/*` e as de convidado na borda exigem só conta ativa, e
o BFF não confere mais o papel da equipe. Quem abre ou joga é só a `HostingPolicy`
(`MP_HOSTING_POLICY=members` na staging). Nada abre para as crianças por isso: as chaves dos pais
nascem desligadas e só aparecem com `MULTIPLAYER_FAMILY_CONTROLS=on`, e a extensão no editor
continua só para a equipe até as telas da criança (MP-45). A produção continua sem `MULTIPLAYER_URL`.
