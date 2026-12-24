# Recibo: a sala online do jogo JavaScript do formato 2 (24/12/2026)

Branch `fix/multiplayer-formato2-sala-20261224` (worktree `D:/sz-mp-formato2-20261224`), base
`f26347a4e2` (a staging `9f8dc5b715` com a abertura da sala da escola pelo tablet), com a
`origin/staging` `0994118afb` juntada.

## O defeito

Em casa (MP-45), o jogo JavaScript com o Multiplayer não abria a sala online: o serviço de salas
recusava com `RULES_INVALID`. Na escola, a frente anterior escondeu o "Pôr o Multiplayer" no formato 2
(commit `886f4f6b87`), e o problema seguia em casa.

## A causa

O Estúdio grava todo jogo JavaScript no **formato 2** do documento: `createBlankProjectSnapshot` usa
`STUDIO_PROJECT_FORMAT_VERSION = 2` ("o escritor do JavaScript só muda depois do leitor"). Só o Python
e as fixtures dos testes nascem no formato 3. O compilador das regras
(`compileMultiplayerProject`) lia só o formato 3 (`StudioProjectDocumentSchema.parse`). O jogo
JavaScript da criança falhava no esquema, e o erro virava o diagnóstico genérico
`RULES_INVALID`, no servidor (`compileSavedMultiplayerProject`, usado pela sala da família e pelo
rascunho da aula da escola) e no laboratório do editor (`compileForLab`). Os testes e os ensaios no
navegador não pegavam: todos usavam um documento JavaScript do formato 3 com um ambiente de teste,
que o produto nunca grava.

## A correção

`packages/studio/src/official-extensions/multiplayer/compiler/document.ts` (`readCompilerDocument`):
o compilador lê o formato 3 como antes e o JavaScript do formato 2 como está. As recusas são as
mesmas da conversão oficial: ambiente (`runtime`) ou configuração Python, outra linguagem, extensão
repetida, Código sem árvore. A linguagem e o tipo ausentes valem `javascript` e `classic`, como no
leitor do editor. O mesmo leitor serve à compilação e à porta da publicação
(`compilationMatchesProject`). Nada é convertido nem gravado. A sala leva o documento como a criança
o guardou: o servidor devolve o projeto conferido pelo leitor do editor, sem ambiente nem formato
novo.

**Por que não a conversão oficial para o formato 3** (`project-migrations/multiplayer.ts`, que chama
`upgradeStudioProjectDocumentV2` do Core): ela exige a release JavaScript de um catálogo aprovado, e
nenhum catálogo tem uma (os do Members só têm o Python; a MP-31 deixou a conversão sem tela por esse
motivo). Inventar uma release só para compilar seria mentir sobre o ambiente do jogo. Ela também
recusaria o motor instalado numa versão que a release não listasse, e o compilador já confere o motor
pelo descritor do host. O compilador só lê o código, o tipo, a linguagem e as extensões, então ler o
formato 2 resolve a causa sem conversão.

Escola: com a sala do formato 2 abrindo, a aba "Jogar com a turma" volta a oferecer "Pôr o
Multiplayer" no jogo JavaScript cujo motor abre a sala, nos dois formatos. Isso desfaz a restrição de
`886f4f6b87`. Nenhuma frase nova.

## Provas (negativas primeiro)

Locais, um arquivo por vez (Bun 1.3.11):

- `studio/src/official-extensions/multiplayer/server/savedProjectRules.test.ts`: o mesmo jogo no
  formato 2 (`familyProjectFormat2`, saída do escritor real) com Jogo 2D, 2D avançado, 3D e 3D
  avançado. **Antes da correção: os quatro recusados com `rules`** ("Confira a sintaxe do
  projeto…"). Depois: compilam as mesmas regras (`rulesHash`) do formato 3 e do laboratório, a
  entrada não muda e `project` é igual ao jogo guardado. O formato 2 com Python, com ambiente ou de
  formato futuro continua recusado (`document`). Resultado: 23 testes passaram.
- `studio/src/official-extensions/multiplayer/compiler/document.test.ts`: o compilador direto,
  com as mesmas regras do formato 3 e a porta da publicação com o mesmo leitor (e outro código
  recusado). As seis recusas do formato 2 dão `RULES_INVALID`, sem mudar a entrada, e o formato 3
  segue igual. Resultado: 4 testes passaram.
- `multiplayer/tests/unit/saved-project-origin.test.ts`: a cópia selada do formato 2 no serviço de
  salas. **Antes da correção: `recusado: RULES_INVALID`** (o defeito). Depois: a origem abre com as
  mesmas regras do formato 3, e o jogo da sala é o formato 2 guardado, com código, extensões e
  materiais, sem `runtime`. Resultado: 18 testes passaram. `school-lesson-draft-origin`: 9
  passaram.
- `studio/src/components/layout/ClassicDock.test.tsx`: o jogo do formato 2 na escola. **Antes da
  correção: sem o botão** (o teste esgotava o tempo esperando a frase). Depois: ganha "Pôr o
  Multiplayer", o jogo segue no formato 2 e a sala da turma aparece. Resultado: 35 testes passaram.
- `world3d.test.ts` (7), `labCompile.test.ts` (6) e `browser-graph.test.ts` (1): todos passaram.
- Tipos dos arquivos mexidos (Estúdio e o teste do serviço de salas) conferidos num `tsc` só deles.
  Biome nos arquivos mexidos. `check:validation-profile`, `check:scene3d-runtime` e
  `check:pinta-region-runtime` passaram.

Os ensaios no navegador passaram a usar o jogo do formato 2 (`e2e/fixtures/multiplayer-editor-lab/labProject.ts`):
o laboratório das quatro telas, a sala online da família, a do Kids e a do tablet da escola. Na
escola, a autora põe o Multiplayer nesse jogo pela aba. O JavaScript do formato 3 continua coberto
pelos testes de unidade.

## CI completo

Ref `qa/multiplayer-formato2-20261224-b`, SHA `a73267713afea3ff1ed7a4da3ebdd96be82308d2`, run
`51510121872`: **todos os jobs verdes** (34; o deploy da staging pula fora da staging), com o
agregador `ci` verde.

- Na primeira tentativa, só o `multiplayer-online-browser` falhou, num caso só: WebKit, "duas
  pessoas da equipe jogam a mesma sala online do Jogo 2D". A sala do formato 2 abriu, as duas
  jogaram, a borda caiu e voltou. Depois do "Sair da sala", a tela de quem saiu ficou em "Jogando
  online" (esperava `closed`). O mesmo caso passou no Chromium e no Firefox, e os outros 14 casos
  do passo passaram.
- O mesmo job e o mesmo passo também falham no CI da `origin/staging` (run `51504454135`, SHA
  `0994118afb`), no caso do Mundo 3D no WebKit.
- A segunda tentativa só do job falho passou inteira (job `159209095253`): a sala dos motores
  JavaScript, a do Kids, a da turma no tablet da escola (a autora põe o Multiplayer no jogo do
  formato 2 e abre a sala), as telas do responsável e do Admin e as salas Python.
- Os ensaios do laboratório das quatro telas (`studio-e2e-*`) passaram com o jogo do formato 2.

A run da versão `-a` (`51509836486`, sem os ensaios no formato 2) foi cancelada e a ref foi apagada.
Os "CI focado" disparados pelos pushes (`51509777916` e `51510063095`) foram cancelados. O commit
deste recibo vem depois e só muda o recibo.

## Decisões tomadas pela recomendação (para a dona conferir)

- **O compilador lê o formato 2, sem a conversão oficial.** A conversão exige uma release
  JavaScript aprovada, que não existe. O jogo guardado não muda, e nada é gravado.
- **Escola: "Pôr o Multiplayer" também no formato 2.** A frase "Este motor ainda não abre a sala
  online." fica só para o motor que não abre a sala, como antes de `886f4f6b87`. Nenhuma frase nova.
- **Os ensaios no navegador usam o formato 2**, o formato dos jogos JavaScript reais.

## Limites

- O registro do Multiplayer no documento (`multiplayer`, MP-31) continua só no formato 3. A sala
  online não depende dele.
- O JavaScript Pro (Código) segue sem sala ("Este motor ainda não abre a sala online."), como antes.
- Uma recusa do documento (formato 2 com ambiente ou Python, que o leitor do editor já recusa) sai
  pelo caminho de antes (`OWNERSHIP_UNRESOLVED`), com a frase de sempre.
