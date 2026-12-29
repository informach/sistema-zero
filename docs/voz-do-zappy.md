# Voz do Zappy no Kids e no Família

## Regra vigente desde 17/12/2026

A narração automática da plataforma, das bibliotecas e dos cursos usa a voz oficial
do Zappy no ElevenLabs. Os vídeos mantêm o áudio original. O identificador da voz,
o modelo e o formato são definidos em `packages/core/src/learning/scene/voz-sintese.ts`.
Os serviços usam esse identificador mesmo se houver uma configuração de voz antiga.

O Admin gera a narração na autoria. O player confere a assinatura dos arquivos
antes de aproveitá-los. Quando falta uma fala ou o arquivo é de outra voz, o player
pede o áudio atual a `POST /api/voz-zappy/falas`. O servidor consulta o R2 antes de
sintetizar. Os trechos de textos longos respeitam o limite de 300 caracteres e
seguem a ordem da leitura. Os limites de geração valem por perfil e por processo.
Uma falha mantém o texto disponível. Em produção a narração automática não
troca para a voz do navegador.

**Contingência temporária em staging** • Os layouts do Kids e do Família habilitam
a voz em português do navegador quando a fila do Zappy está incompleta antes de
começar a reprodução. Uma fila já iniciada não troca de voz. Depois da reposição
da cota, desative a opção `fallbackNavegador` nos dois layouts e confira o cache
e uma fala nova. A autorização de voz da sessão continua obrigatória.

Em staging, Admin, Kids e Família precisam de `ELEVENLABS_API_KEY` e acesso ao
mesmo armazenamento de mídia. Use referência protegida para a chave. Para validar,
confira a assinatura do áudio, a reprodução, a interrupção e uma segunda leitura
sem nova geração. Uma sessão de suporte não pode gerar fala.

O Início do Kids e do Família usa um catálogo editorial de saudações com 24 primeiros
nomes. O aplicativo escolhe a entrada a partir do primeiro nome, e a rota pública
resolve a frase pela entrada fechada do catálogo. Cada combinação de nome e saudação
é gerada somente quando pedida e reaproveitada no R2. Um nome fora da lista é lido
pelo aparelho. O catálogo fica em `packages/member-shell/src/lib/zappy-greeting.ts`.

O texto do quadro e das histórias do Pensa usa `POST /api/voice/narrate`. O botão
salva o quadro antes de pedir a fala pela referência do cartão e sua revisão. O
servidor relê o quadro no perfil autenticado, reserva os caracteres e guarda o MP3
no R2 privado. Repetir a fala reaproveita o áudio mesmo após uma edição em outro
cartão. Uma edição de texto só gera outro áudio quando ele for ouvido. Os limites
da narração privada por conta também valem para o quadro. Os logs registram
síntese, reaproveitamento, caracteres e tempo do servidor sem registrar o texto.
Dados pessoais identificados e indisponibilidade mantêm a leitura pelo aparelho.
Recados e ditado livre continuam na voz do aparelho.

## Histórico de implementação até 16/12/2026

Os registros abaixo documentam versões anteriores. As orientações antigas de
substituir a voz pelo navegador ou trocar o narrador por variável de ambiente
foram revogadas pela regra acima.

Decidido em 17/09/2026; roteiro de pronúncia implementado em 18/09/2026; voz própria adotada em 08/10/2026.

**O Zappy tem uma voz própria**, criada no ElevenLabs com o nome `Zappy`, id
`uj19ZrP8mFHr1twXk7aq`. Ela substitui a voz do André nas novas gerações. Para trocar a voz,
atualize `ELEVENLABS_VOICE_ID` no Admin de cada ambiente e reinicie o serviço. O id entra no
hash do arquivo, então as novas gerações usam arquivos próprios. Os áudios já publicados
continuam com a voz em que foram gerados até que sejam gerados novamente e a aula seja republicada.

## A ideia em uma frase

**O texto da aula é fixo; quem muda é a criança que ouve.** Então o áudio é gerado UMA vez, na
autoria, no admin — e o que chega no navegador da criança é um MP3 no R2, como qualquer outra mídia
de aula.

O que isso compra:

- **Custo**: paga-se por FRASE, não por clique. Trezentas crianças ouvindo a mesma instrução é uma
  geração só. **Medido nos 27 manifestos v6**: 91 balões do Zappy e 38 cenas dão **129 falas
  únicas e ~19 mil caracteres**; somando as perguntas herdadas do catálogo, algo perto de **31 mil**.
  A base inteira cabe com folga num mês do menor plano pago do ElevenLabs — e só se paga uma vez.
- **Desempenho**: a criança espera o CDN da Cloudflare, não a síntese (que leva 1 a 2 segundos).
- **Segurança**: nas aulas, a chave do ElevenLabs vive só no admin. (O Kids também tem a chave,
  para a narração do Pensa e do tutor e, desde 11/12/2026, para o "Ouvir" da plataforma: ver
  "A voz do Zappy na plataforma", abaixo.)
- **Resiliência**: o ElevenLabs fora do ar não derruba a aula. Nem o áudio faltando derruba: sem
  ele, o "Ouvir" volta para a voz do navegador, como sempre foi.

## Ligar (uma vez por ambiente)

Duas envs no serviço **admin** (para a voz das aulas; a voz da plataforma usa as do Kids, ver
"A voz do Zappy na plataforma"):

```
ELEVENLABS_API_KEY=<a chave>
ELEVENLABS_VOICE_ID=uj19ZrP8mFHr1twXk7aq   # opcional: o código já usa esta voz
```

⚠️ Localmente a chave vai no `.env`; **nunca** commitada. ⚠️ `KEY=` vazio quebra o boot (o Zod trata
ausente ≠ vazio) — deixe COMENTADA quando não for usar. Sem a chave, o botão responde 503 e as aulas
continuam na voz do navegador: nada quebra, só não gera.

A licença do ElevenLabs precisa permitir uso comercial e distribuição do áudio gerado.

## Usar (o dia a dia)

No editor da aula, ao lado de "Revisar para publicar", há o botão **"Gerar a voz do Zappy"**. Ele
diz quantos blocos estão sem voz; quando está tudo em dia, diz "Voz do Zappy: em dia".

Um clique cuida da aula inteira: **o que já tem voz é reaproveitado, o que teve o texto ou o roteiro
alterado é gerado de novo, e o que ainda não tem é gerado.** Não é preciso saber o que mudou, e
rodar duas vezes seguidas não custa nada na segunda.

O que ganha voz:

| Bloco | O que é falado |
| --- | --- |
| Fala do Zappy (`dialogue`) | o balão inteiro |
| Experimentação e demonstração | a instrução, a pergunta do palpite com as opções, a pergunta do fim |
| Quiz (`quiz`) | cada pergunta com as alternativas ("Letra A: …"), e a explicação de cada questão |

Depois de gerar, **publique a aula**: o dicionário viaja no bloco, como qualquer outro conteúdo.

## A orientação para assistir ao vídeo (08/10/2026)

No Kids, o aviso **Primeiro, assista ao vídeo** também tem **Ouvir**, abaixo da explicação.
Ele usa a voz própria do Zappy, só começa por toque e muda para **Parar** durante a fala.
Ouvir não libera a atividade. O vídeo e a orientação compartilham o foco de áudio: um
interrompe o outro. Trocar de parte ou liberar a atividade também encerra a orientação.

Essa frase pertence à interface, e sua gravação acompanha o app em
`community-kids/public/zappy/assista-ao-video-v1.mp3`; não depende de republicar cada aula.
O texto, a voz, o modelo e o formato usados estão em `packages/member-shell/src/lib/zappy-video-gate-voice.json`
do Kids. Ao mudar a frase ou a voz, gere outro MP3 e use um nome novo, pois os arquivos em
`/zappy/` têm cache prolongado. As falas autoradas das aulas continuam pelo Admin.

## O quiz (07/10/2026)

O quiz é o único lugar da aula em que a criança precisa ler sozinha para seguir. Quem ainda lê com
dificuldade travava ali, e o quiz media leitura em vez do conteúdo. Agora:

- **A pergunta e as alternativas** ganham "Ouvir". As alternativas mostram uma LETRA na tela (o Kids
  já tinha; o player adulto ganhou) e a voz diz a mesma letra: "Qual bloco faz o Dino pular? Letra
  A: Pular. Letra B: Girar." Com quatro opções, um "ou… ou… ou…" não diz qual botão é qual.
- **A explicação da correção** também ganha "Ouvir", depois de a criança responder.
- No Kids, a pergunta virou uma fala do Zappy: o enunciado mora no balão, com a boca andando junto
  do áudio. No adulto, o "Ouvir" fica ao lado do enunciado.
- O markdown da autoria (negrito, imagem, link, código) é limpo antes de virar fala
  (`textoDoMarkdownParaFala`). Alternativa só de imagem vira "Letra A: a imagem.", ou o texto
  alternativo da imagem quando ela tem um.
- Sem MP3, o "Ouvir" usa a voz do navegador, como na instrução da cena: aqui ele é muleta de quem
  ainda não lê, e qualquer voz serve.

⚠️⚠️ **A explicação é GABARITO.** O dicionário do bloco guarda o MP3 dela, mas o GET da aula só leva
as falas das perguntas (`vozesPublicasDoQuiz`). O endereço do MP3 da explicação chega na resposta do
envio (`explanationAudioUrl`, calculado por `gradeLearningQuiz`), junto da correção, como o texto
dela sempre chegou. A pronúncia ajustada da explicação também não sai no GET.

O painel de pronúncia do quiz fica dentro de cada pergunta, em "Voz do Zappy (pronúncia)", com uma
linha para a pergunta e outra para a explicação. O botão "Gerar a voz do Zappy" pula a questão
pela metade (enunciado ou alternativa em branco). O dicionário do quiz aceita até 60 falas (30
questões × 2).

## Ajustar uma pronúncia

Em cada cena e balão há o painel **Como o Zappy fala**. Ele mostra duas colunas:

- **A criança lê**: a frase editorial, sempre a fonte pedagógica e com a grafia correta.
- **Como o Zappy fala**: o roteiro enviado ao ElevenLabs. Ele só deve mudar quando a prévia mostrar
  uma pronúncia ruim, uma letra isolada ou quando a frase pedir uma pausa.

Use **Gerar e ouvir** para conferir a voz real. Essa prévia chama a mesma rota e o mesmo cache do
botão da aula, portanto não há uma voz de teste diferente da voz final. Quando a prévia fica boa,
ela já entra no dicionário daquele bloco e pode ser publicada. Clique em **Gerar a voz do Zappy**
quando quiser completar, de uma vez, as outras falas que ainda não foram geradas.

O campo aceita texto normal e apenas pausas curtas neste formato:

```
Pense um pouco.<break time="0.5s" />Agora tente.
```

São aceitas pausas de 0,1 a 3 segundos. Não há HTML nem SSML livre no campo.

O perfil padrão já lê **X** como “xis” e **Y** como “ípsilon” quando são letras isoladas. Inglês e
palavras cuja pronúncia depende da frase ficam no roteiro daquela fala, depois de ouvir a prévia.
Use **Restaurar padrão** para apagar uma exceção. Se o texto que a criança vê mudar, o ajuste antigo
é descartado automaticamente: uma pronúncia não pode escapar de uma frase para outra.

## Como o áudio casa com o texto

⚠️⚠️ **A chave do dicionário é o roteiro efetivo do Zappy, com a versão do perfil de pronúncia**,
nunca um id de bloco. A frase visível fica para a criança ler e para a contingência do navegador;
o roteiro é o que encontra o MP3. Assim, corrigir uma instrução ou a pronúncia dela não encontra o
áudio antigo: até gerar de novo, a cena inteira cai para a voz do navegador em vez de misturar duas
vozes.

Essa escolha acontece antes de a fala começar. Se um MP3 falhar no meio por uma queda de rede, ela
para e o botão volta a **Ouvir**; o navegador não completa apenas o restante com outra voz.

O arquivo no R2 também incorpora voz, modelo, versão do perfil e roteiro. Pelo mesmo motivo o botão
sabe sozinho o que está desatualizado, sem guardar nenhum controle.

### Primeira geração depois desta mudança

O formato anterior do dicionário não é aceito pelo player novo. Como as aulas interativas ainda não
foram publicadas para alunos, não há migração nem compatibilidade legada: abra cada aula que tenha
voz, clique **Gerar a voz do Zappy** e publique. Os MP3 que coincidirem no cache são reaproveitados;
as falas cujo roteiro mudou serão sintetizadas de novo.

## O que NÃO ganha voz do Zappy, e por quê

- **A pista que a criança pede**, a legenda "Parte N" da demonstração e a frase de situação: o motor
  monta esses textos na hora, a partir do estado da cena. Não dá para pré-gerar.
- **O retorno da resposta** ("Certo! …" com a explicação) e a frase do palpite retomado também são
  montados na hora, com a escolha da criança dentro.
- Quando uma fala inclui um desses trechos, **a fala inteira** sai na voz do navegador — nunca
  metade em cada voz. Uma leitura em que o Zappy diz a instrução e a voz robótica emenda a pergunta
  seria pior que qualquer uma das duas sozinha. Na prática o Zappy cobre o caminho principal
  (abrir a cena, ouvir a instrução, ouvir a pergunta que trava o palco) e sai de cena quando a
  criança pede ajuda ou já respondeu.
- Na **demonstração** ele fala na parte 1, onde a legenda é a própria instrução do professor; das
  partes seguintes em diante a legenda passa a ser montada pelo motor e a voz volta à do navegador.
- **A cena do leitor de tela** fala a frase que a criança acabou de escrever. Além de impossível de
  pré-gerar, ali a voz robótica é didaticamente certa: a cena ensina o que um leitor de tela faz, e
  leitor de tela de verdade usa exatamente essa voz.
- No **balão do Zappy** não há queda para a voz do navegador: sem áudio, o botão simplesmente não
  aparece. Na instrução da cena o botão é muleta de quem ainda não lê e qualquer voz serve; no balão
  ele é a voz do personagem, e a voz do sistema seria outro personagem falando no lugar dele.

## Reimportar um manifesto apaga a voz daquela aula

O manifesto não carrega o dicionário: a voz é gerada depois, no admin. Reimportar reescreve os
blocos e leva o dicionário junto. **Basta clicar no botão de novo** — o áudio continua no R2 e é
reaproveitado, então a regeração não custa crédito nenhum. (A ordem de importação e o resto do
procedimento estão em `aulas-interativas/raio-x-implantacao.md`.)

## Quando alguma coisa não fala

1. **O botão não aparece na aula**: a aula não tem bloco de fala do Zappy nem cena.
2. **O botão responde "indisponível"**: falta `ELEVENLABS_API_KEY` no admin (503), ou a cota do
   ElevenLabs acabou. O detalhe do erro fica no log do admin.
3. **O botão diz "em dia" mas a criança não ouve o Zappy**: confira primeiro se a aula foi gerada
   depois da mudança de roteiro. Se foi, aquela fala provavelmente inclui um trecho dinâmico (pista
   pedida, legenda de parte) — é o comportamento esperado, descrito acima.
4. **A pronúncia saiu errada**: abra **Como o Zappy fala**, escreva a pronúncia como ela deve soar,
   use pontuação ou uma pausa curta se ajudar, clique **Gerar e ouvir**, salve o bloco e publique a
   aula.
5. **A prévia toca, mas a aula ainda usa a voz do navegador**: confira se o bloco foi salvo antes
   de publicar. Se outras falas também estiverem pendentes, clique em **Gerar a voz do Zappy**.
6. **Algumas frases não saíram**: o toast diz quantas. Uma frase que falha não derruba as outras;
   clique de novo e só as que faltam são tentadas.
7. **A voz parou no meio**: tente **Ouvir** outra vez. Se continuar, confira o MP3 no R2/rede; a
   fala não é completada pela voz do navegador para não trocar de personagem no meio da instrução.
8. **O Zappy fica parado enquanto o áudio toca**: ele cai no desenho estático quando o aparelho
   pediu menos movimento (`prefers-reduced-motion`), quando a economia de dados está ligada ou se o
   Rive não subiu. Com o Rive no ar, a boca anda em laço do primeiro ao último segundo do áudio.
9. **O Zappy se mexe sem ninguém apertar nada**: é o esperado nos balões SEM botão "Ouvir" (pista,
   retorno da resposta, instrução sem voz gravada) e nos balões em que a autora escolheu outra cara
   que não "falando". A voz rege só a boca da pose "falando".

## A voz do Zappy na plataforma (11/12/2026)

Os textos da PLATAFORMA do Kids (o cabeçalho de uma página, a fala da Faísca, o título da trilha
e do curso, "Vamos continuar?") não passam pela autoria e não têm MP3 no dicionário. Até aqui o
"Ouvir" deles lia na voz do navegador. Agora eles também saem na voz do Zappy, gerada sob demanda
no BFF do Kids e guardada no mesmo cache das aulas.

**Como funciona**

1. A criança aperta **Ouvir** (`ZappyOuvirButton`). Se a fala tem MP3 no dicionário, toca como
   sempre. Se não tem, o botão manda TODOS os trechos da fala numa chamada a
   `POST /api/voz-zappy/falas` (`{ textos }`, até 8 por pedido; o botão divide acima disso) e
   mostra **Carregando…** (um toque cancela).
2. A rota devolve `{ audios }`: a URL pública do MP3 de cada texto, ou `null`.
3. Com todas as URLs, o botão toca os MP3 em sequência. Com algum `null`, com a rota fora do ar ou
   sem a chave, **a fala inteira** vai para a voz do navegador — a mesma regra das aulas: nunca
   metade em cada voz.
4. O que foi resolvido fica na memória da página: o próximo toque na mesma fala toca na hora.
   Depois de uma falha da rota, o botão passa um minuto sem perguntar (vai direto ao navegador).

**O iPhone.** O Safari só deixa tocar áudio dentro do gesto. Por isso o clique toca um silêncio de
dois quadros no MESMO elemento de áudio que vai tocar a fala (`prepararAudio` no
`useSceneVoice`) e só depois espera a rota. Se mesmo assim o aparelho recusar, o botão volta a
"Ouvir" e o segundo toque toca na hora, já com a URL na memória. A voz do navegador depois da espera
segue a mesma lógica.

**Custo.** O MP3 vai para o bucket R2 **público**, em `aulas/voz/<hash>.mp3`, com a MESMA key da
autoria: o hash de voz + modelo + versão do perfil de pronúncia + roteiro, montado pelas funções do
core (`learning/scene/voz-sintese.ts`), que o admin também usa. Antes de gerar, a rota faz um HEAD:
a fala que o admin (ou outra criança) já gerou não volta ao ElevenLabs. Mesma voz, modelo e formato
do admin (`ELEVENLABS_VOICE_ID` ou a voz própria do Zappy, `eleven_multilingual_v2`,
`mp3_44100_64`). Como o nome da criança sai antes (abaixo), a mesma frase serve a todas as
crianças: depois dos primeiros dias, quase nada é gerado.

**A cota.** Só a fala NOVA (gerada agora) conta: **40 por perfil por dia** e **400 por dia no
serviço inteiro** (disjuntor de custo). Fala acima de **300 caracteres** ou depois da cota volta
`null` e vai para a voz do navegador. A cota mora em memória no processo do Kids
(`InMemoryRateLimiter` em `globalThis`, o mesmo padrão da fala da criança em `routes/voice.ts`):
zera quando o serviço reinicia e não é dividida entre réplicas (o Kids tem uma). É um teto de
gasto, não um extrato. A narração privada guarda a cota dela no members, mas lá cada áudio é
privado, de um perfil e de um projeto; aqui o áudio é público e compartilhado. Os números são
constantes no topo de `routes/voz-zappy-plataforma.ts`.

**Privacidade (proteção do menor).** O texto vem do navegador, então a rota não confia nele:

- **O nome da criança nunca vai ao ElevenLabs.** Antes de tudo, a rota tira o nome do perfil, o
  primeiro nome e o nome completo da sessão (`semNomeDaCrianca`, em
  `member-shell/src/lib/voz-zappy-plataforma.ts`): "Oi, Lia!" é gerado como "Oi!". O MP3 público
  nunca diz o nome de ninguém.
- Depois, a régua do tutor (`redactZappySensitiveText`: e-mail, telefone, documento, "meu nome
  é…"). Se ela mudou o texto, é o texto LIMPO que é gerado.
- Os logs levam só contagens e o nome do erro, nunca o texto.
- **Texto livre não vai à rota.** O "Ouvir o que eu falei" (a fala da criança) e o "Ouvir o recado"
  usam `textoLivre` e ficam na voz do navegador. Ao pôr um "Ouvir" novo em texto escrito por uma
  pessoa (criança, família, equipe), passe `textoLivre`.

**Quem pode.** Só a sessão Kids de perfil de criança, ou a equipe numa sessão própria. O suporte em
leitura (`act`, `kids.support`) e o crachá da escola recebem 403; o Família e o Escola não têm a
rota (fora do Kids ela responde 404) nem ligam a voz da plataforma. Sem `ELEVENLABS_API_KEY` no
serviço do Kids, 503, e o layout nem liga a voz (o botão fica no navegador sem pedir nada).

**O que não muda.** O balão do Zappy (`dialogue-block.tsx`) continua sem queda: sem MP3, sem botão.
As aulas continuam gerando a voz pelo admin.

**As falas da Cena Viva no Estúdio (16/12/2026).** Pedido dela: "As vozes tem que ser no Zappy do
elevenlabs." As falas FIXAS da Cena Viva usam esta mesma rota: segurar um bloco ou uma gaveta,
segurar um item do menu, o "Comece pela bandeira", "Qual cenário?", "Quem vai entrar?", a janela
de novo projeto e o "Ouvir" do "Uma mudança, um teste". O Estúdio não conhece a rota: ele tem um
encaixe (`setStudioZappyVoice`, em `packages/studio/src/core/deviceSpeech.ts`, subpath
`@sistemazero/studio/zappy-voice`) e o Kids o liga com `VozDoZappyNoEstudio`
(`member-shell/src/components/creator/studio-zappy-voice.tsx`), montado no Estúdio livre e no
Estúdio da aula, só quando o provedor da plataforma está ligado. O resto é o que já vale aqui: a
memória da página, um minuto sem perguntar depois de uma falha, a fala inteira na voz do aparelho
quando falta um trecho (ou com a resposta passando de 4 s), e o silêncio tocado no gesto para o
iPhone (`primeSpeech`).

- **Fala que cita um nome do projeto fica INTEIRA na voz do aparelho.** O nome de um desenho ou de
  um som (por exemplo "ceu-do-pinta") foi a criança que escreveu, e texto escrito por uma pessoa
  nunca vai à rota. A régua: `cenaBlockSpeechIsFixed` (o bloco só é fixo quando todo valor da fala
  é do catálogo: figura pronta, direção, número, pose), `isCenaPlatformWord` (o item do menu) e
  `isCenaPlatformName` (a miniatura do painel de arrumação). O Zappy e as outras figuras prontas
  vão para o Zappy.
- Família, Escola, tablet, Arquipélago e o playground não têm o provedor: tudo segue na voz do
  aparelho, como antes.
- A cota é a mesma (40 falas NOVAS por perfil por dia). As frases da Cena Viva são poucas e iguais
  para todas as crianças: depois da primeira vez, o HEAD acha o MP3 e nada é gerado.

**Ligar no ambiente.** O serviço `community-kids` já declara `ELEVENLABS_API_KEY`,
`ELEVENLABS_VOICE_ID` e as `R2_*` em `.railway/variables.ts` (Pensa v2 e avatar). Para funcionar,
o painel precisa ter `ELEVENLABS_API_KEY` e as variáveis do bucket público (`R2_ACCOUNT_ID`,
`R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL`) com os **mesmos valores
do admin** (mesmo bucket, mesma URL pública) e a credencial do R2 com permissão de escrita. Para
reaproveitar o que a autoria gerou, `ELEVENLABS_VOICE_ID` tem de ser igual nos dois serviços (ou
ausente nos dois).

## Onde mora o quê

| Peça | Arquivo |
| --- | --- |
| A chave, a fila e o extrator de textos (puros, testados) | `packages/core/src/learning/scene/voz.ts` |
| A fala do quiz, as letras e o que sai no GET | `packages/core/src/learning/scene/voz-quiz.ts` |
| O "Ouvir" fora do balão (quiz adulto, explicação) | `packages/member-shell/src/components/zappy-ouvir-button.tsx` |
| A geração (ElevenLabs + R2) | `packages/admin/src/server/voz-zappy.ts` |
| A rota | `packages/admin/src/app/api/media/voz-zappy/route.ts` |
| O botão | `packages/admin/src/components/editor/voz-zappy-button.tsx` |
| O painel de pronúncia | `packages/admin/src/components/editor/zappy-speech-editor.tsx` |
| O "Ouvir" da cena | `packages/member-shell/src/components/use-scene-voice.ts` |
| O balão que fala | `packages/member-shell/src/components/dialogue-block.tsx` |
| A boca do Zappy (contexto) | `packages/member-shell/src/components/zappy-fala-context.tsx` |
| O mascote animado | `packages/community-kids/src/components/kids/mascot-rive*.tsx` + `public/zappy/fala.riv` |
| O pedido de síntese e a key do MP3 (admin e plataforma) | `packages/core/src/learning/scene/voz-sintese.ts` |
| A rota da voz da plataforma (cota, nome, cache) | `packages/member-shell/src/routes/voz-zappy-plataforma.ts` |
| Os tetos da plataforma e a retirada do nome | `packages/member-shell/src/lib/voz-zappy-plataforma.ts` |
| O lado do navegador (memória, provedor) | `packages/member-shell/src/components/voz-zappy-plataforma.tsx` |
| O atalho da rota no Kids | `packages/community-kids/src/app/api/voz-zappy/falas/route.ts` |
| Onde o Kids liga a voz da plataforma | `packages/community-kids/src/app/(app)/layout.tsx` |
| O encaixe da voz no Estúdio (falas fixas e livres, iPhone) | `packages/studio/src/core/deviceSpeech.ts` |
| Quem liga o encaixe no Kids | `packages/member-shell/src/components/creator/studio-zappy-voice.tsx` |

Os MP3 ficam no bucket R2 **público**, em `aulas/voz/<hash>.mp3`, com cache imutável. O hash cobre o
roteiro efetivo, o perfil, a voz e o modelo: trocar qualquer um deles não quebra nada no ar — os
arquivos antigos continuam existindo e as novas falas nascem em arquivo próprio.

## Full review (correções) — 17/09/2026

Revisão do lote logo depois de escrevê-lo, medindo em vez de argumentar. Nove achados, todos
corrigidos; a maioria só apareceu porque a medição foi feita em estados que o caminho feliz não
visita.

- ⭐⭐ **O teto da chave reprovaria a PUBLICAÇÃO de um bloco legítimo (ALTO).** `VOZ_LIMITS.chave`
  nasceu em 600, mas a autoria aceita pergunta de **5000** caracteres e a fala dela soma o rótulo e
  todas as opções. Um dicionário acima do teto faz o guard da atividade devolver falso, e a
  mensagem que sobra na publicação é "Configure a atividade e sua verificação" — castigando quem
  escreveu uma pergunta longa por causa do áudio. O teto do VALIDADOR passou a acompanhar a
  autoria (6000); quem decide o que vale a pena GRAVAR é o admin, com teto próprio (1200) e um
  recado que diz quantas falas ficaram de fora e que elas seguem na voz do navegador.
- ⭐⭐ **Áudio inválido derrubava a CENA INTEIRA (ALTO).** O `isPublicInteractiveBlock` roda no
  navegador, contra o core que o app tem; com o members um deploy à frente (a ordem de deploy manda
  members primeiro), um teto novo faria o kids antigo recusar a atividade e mostrar "esta atividade
  precisa de uma configuração válida" no lugar do palco. É a mesma arapuca já documentada para o
  `revealOn`. Agora `sceneActivityForReading` DESCARTA o dicionário inválido e a cena abre igual.
- ⭐⭐ **A geração sequencial flertava com o 524 do Cloudflare (ALTO).** Uma aula com 20 falas novas
  a ~3 s cada passava de um minuto numa requisição só — o modo de falha exato do incidente do livro
  3D. Agora são 8 em paralelo (`mapPool`), 24 falas por pedido e 20 s de teto por frase: ~60 s no
  pior caso, abaixo do corte de ~100 s.
- ⭐ **O botão loteava de 60 em 60 contra uma rota que aceitava 24 (ALTO, introduzido pela correção
  acima).** A constante estava duplicada entre cliente e servidor, e toda aula grande responderia
  400 antes de gerar uma frase. O número virou fonte única em `lib/voz-zappy-limites.ts` (fora do
  `server-only`, que é o motivo de a duplicata ter existido).
- ⭐ **Faltava a prova de que o gerador e o player casam (ALTO, cobertura).** A chave é o texto
  falado, então os dois lados precisam produzir a MESMA string — e nada avisa quando divergem: o
  dicionário simplesmente não responde e a fala cai na voz do navegador, o que parece "não foi
  gerado". `community-kids/tests/lesson-voz-zappy.test.tsx` monta o dicionário com a mesma função do
  botão do admin e prova que o clique toca o MP3, com a voz do navegador CALADA como anti-vácuo.
- **Evento de áudio atrasado atropelava a fala seguinte (MÉDIO).** O elemento é reaproveitado e o
  `error` que o próprio "parar" provoca chega depois de a próxima fala começar. Um contador de
  geração invalida os callbacks das falas mortas.
- **Um bloco de rascunho inválido derrubava o editor (MÉDIO).** `falasDaAula` roda no RENDER, sobre
  o rascunho — que guarda estado inválido de propósito. Uma cena com id fora do catálogo faz os
  resolvedores do core lançarem, e a exceção subia no render do editor inteiro. Agora o bloco torto
  fica de fora até a autora terminar.
- **A mensagem de erro culpava o ElevenLabs (MÉDIO).** O R2 fora do ar derruba tudo do mesmo jeito,
  e mandar conferir a cota de um serviço saudável é a pista errada que custa uma tarde.
- **O botão do balão ficaria chapado no kids (MÉDIO).** O kids dá relevo 3D por um seletor que casa
  `button[data-slot="button"]`; o `<button>` cru seria o único controle sem relevo dentro do balão.

**Uma hipótese minha que estava ERRADA, e vale registrar:** eu concluí que a demonstração nunca
falaria na voz do Zappy, porque o "Ouvir" lê a legenda da parte e não a instrução do professor. O
teste provou o contrário — na parte 1 a legenda É a instrução do professor (a legenda da parte só
entra depois de ela tocar, porque descreve o resultado), então a demonstração fala justamente no
momento em que a criança pergunta o que vai acontecer. O teste que eu tinha escrito para
"documentar a limitação" virou o teste que prova o comportamento.
