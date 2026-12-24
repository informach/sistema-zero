# MP-50: exportação web com Multiplayer (JavaScript, Python e Pro), 24/12/2026

Segue a MP-50 do subplano
[`07-produto-desktop-e-conteudo.md`](../../superpowers/plans/2026-11-29-multiplayer-completo/07-produto-desktop-e-conteudo.md)
e a linha MP-50 da [matriz](../../superpowers/plans/2026-11-29-multiplayer-completo/09-matriz-de-cobertura.md).

- **Onde:** worktree `D:/sz-mp-mp50-20261224`, branch `feat/multiplayer-mp50-export-20261224`, base
  `41c5da762b` (staging com a MP-44), com a origin/staging `c9ac7a4d74` juntada por merge.
- **Commits:** `c94355e910` (lançador), `17899dc60f` (cópia exportada, diálogo, testes e e2e),
  `16683c1d43` (alvo `web-export` do harness e saídas do runner), `f5183a3350` (CLAUDE.md do
  Estúdio), `d67ce8ad0e` (merge da staging), `3d46ee07bd` (tabela das cópias do Pro regenerada
  depois do merge), `6bbe19aebe` (tipo do teste e e2e com cabeçalho), `8e3b28aac9` (e2e do quadro
  sem pop-up) e o commit deste recibo.
- **CI completo:** run 51537114854 verde no commit `8e3b28aac9` (ver "CI" abaixo).
- **Core:** nenhuma mudança. **Migration:** nenhuma. **Variável nova:** nenhuma. Nada foi
  implantado, nenhuma PR foi aberta e a staging não recebeu push.

## O que ficou pronto

### A cópia exportada nunca fala com o servidor das salas

"Baixar para publicar" e "Baixar o código", no clássico e no Pro, trocam SÓ NA CÓPIA o runtime do
Multiplayer da plataforma (`official-extensions/multiplayer/runtime.ts`) pelo runtime da cópia
(`official-extensions/multiplayer/exportCopy.ts`). Ele cumpre o mesmo contrato
(`SZMultiplayer.attachRun` e um `mp` que o código do aluno não troca) e:

- qualquer `mp.*` para com o aviso "Esta cópia do jogo não abre a partida online. Seus blocos e o
  seu código continuam guardados." (erro `MultiplayerUnavailable`), sem fingir partida;
- mostra, fora do código editável do jogo, um aviso fixo e acessível (região com nome, botões de
  44 px) com a dependência online, o botão "Abrir no Sistema Zero" e o caminho do teste local;
- não chama `fetch`, socket, `XMLHttpRequest`, `EventSource`, `sendBeacon` nem worker, e não escuta
  `message`. Não leva bilhete, sala, convite, segredo nem endereço da borda.

### O lançador (`multiplayer-client/src/export-launcher.ts`)

- `OFFICIAL_PLAY_ORIGINS`: as quatro origens dos players oficiais (Kids e Família, produção e
  staging), sem curinga, porta ou caminho. `officialPlayTarget(origem, id)` só devolve
  `https://<origem oficial>/jogar/<id>` quando a origem está na lista e o id é de publicação.
- `exportLauncherSource()`: o texto de `openAuthorizedSession(target, win)` que vai dentro da
  cópia. Ele confere de novo o endereço gravado contra as origens oficiais (URL trocada no arquivo,
  com callback ou de outra origem, é recusada sem abrir janela), abre a janela nova e corta o
  `opener`. Janela bloqueada (ou quadro sem permissão de pop-up) devolve `popup-blocked`, e a cópia
  mostra o endereço para abrir à mão (`rel="noopener noreferrer"`).
- Quem autentica é o player oficial, com a sessão da plataforma, e quem decide se o jogo abre é a
  regra de hospedagem de AGORA (MP-26): jogo guardado mostra "Este jogo está guardado.". A cópia
  não recebe nada de volta.

O Estúdio grava o player só quando a origem do app em que ele está aberto é oficial
(`platformOrigin`, passado pelo `ExportDialog` e pela `Topbar`) e o jogo tem post no Mural (o id
vem do `status` do Compartilhar; o clássico JavaScript não guarda o link no projeto, e no Pro vale
o link local quando o host não disse). Sem isso, o aviso diz para publicar no Mural e jogar por lá.

### O que a cópia leva

- As fontes como estão: o `script.js` do aluno (com as chamadas `mp.*`) e, no Pro, a árvore inteira.
  No Pro, só a cópia INTACTA da plataforma (`public/sz-ext/multiplayer.js` ou
  `src/converted/sz-ext/multiplayer.js`) é trocada; uma cópia alterada pelo aluno vai como está,
  com aviso. O projeto não muda e o descritor da MP-44 continua valendo.
- `sz-multiplayer/manifesto.json`: o registro conferido do projeto (motor, mínimo de jogadores,
  `rulesHash` e o manifesto da compilação, com o `kernelHash`) e o player oficial. Nada de regra
  em texto livre, nada de dado de quem joga.
- `sz-multiplayer/LEIA-ME.txt`: a dependência online, o endereço do player e o laboratório.
- O PWA da cópia conhece os arquivos novos (`sw.js`).

A cópia não vira publicação, não chama o Compartilhar, o Mural nem o serviço de salas, e não mexe
na cota de quem criou: ela só abre uma página pública da plataforma.

### Python

A cópia web de um jogo Python com Multiplayer é **recusada**, com a frase "A cópia web de um jogo
Python com Multiplayer ainda não roda fora do Sistema Zero. Para jogar junto, use o Sistema Zero;
para guardar o código, use Baixar fonte." (o botão do diálogo fica desligado e `exportProject`
recusa também). Antes, o pacote era gerado e parava ao abrir: o executor do ambiente Python recusa
o Multiplayer sem a ponte da plataforma (`interpreter.ts`, companion sem dono admitido), e o `sz`
não existe fora dela.

### Harness `--target=web-export`

`tests/multiplayer/webExportTarget.ts`, chamado por `verifyAdapter(engine, modo, 'web-export')`. Não
roda cenários: a partida online de uma cópia é a do player oficial, que é o alvo `browser`. Para
cada motor JavaScript e modo, com o projeto da família compilado pelo compilador real:

| Checagem | O que confere |
| --- | --- |
| `export-manifest` | motor, modo e `rulesHash` da compilação; player oficial |
| `export-source` | `script.js` igual ao do projeto; o projeto não muda |
| `export-copy` | motor igual ao da exportação sem o complemento; Multiplayer = runtime da cópia |
| `export-offline` | origem HTTPS de outra pessoa: zero rede, `mp.*` para com o aviso, um aviso, sem escuta de `message`, uma janela só para o player, `opener` cortado |
| `export-popup-blocked` | arquivo local (`null`) com janela bloqueada: endereço à mão, zero rede |
| `export-no-secret` | nada de bilhete, token, segredo, sala, convite, `ws(s)://`, `/api/` ou API de rede no que a cópia acrescenta |
| `export-pro` | o projeto convertido para o Pro pela conversão real, exportado: descritor intacto, motor copiado igual, só a cópia da plataforma trocada, mesma fonte e mesmo manifesto, e a cópia offline |

Nos motores Python, `export-python-refused` (a recusa com a frase, sem pacote).

Runner local (Bun 1.3.11), dez motores, três modos cada; saídas em
`MP-50-web-export-<motor>-20261224.json`, ao lado deste recibo:

| Motor | cooperative | turn-based | competitive-action |
| --- | --- | --- | --- |
| game-2d | 9/9 | 9/9 | 9/9 |
| game-2d-advanced | 9/9 | 9/9 | 9/9 |
| game-3d | 9/9 | 9/9 | 9/9 |
| game-3d-advanced | 9/9 | 9/9 | 9/9 |
| world-3d | 9/9 | 9/9 | 9/9 |
| python-turtle | 3/3 (recusa) | 3/3 (recusa) | 3/3 (recusa) |
| python-pgzero | 3/3 (recusa) | 3/3 (recusa) | 3/3 (recusa) |
| python-pygame | 3/3 (recusa) | 3/3 (recusa) | 3/3 (recusa) |
| python-raylib-2d | 3/3 (recusa) | 3/3 (recusa) | 3/3 (recusa) |
| python-raylib-3d | 3/3 (recusa) | 3/3 (recusa) | 3/3 (recusa) |

As 9 checagens dos motores JavaScript incluem `target-supported` e `checks-complete`; as 3 dos
Python também.

## Testes (negativos primeiro; um arquivo por processo, sandbox desligado)

| Arquivo | Resultado |
| --- | --- |
| `packages/multiplayer-client/tests/export-launcher.test.ts` (novo) | 7 aprovados |
| `packages/studio/src/export/multiplayerWeb.test.ts` (novo) | 10 aprovados |
| `packages/studio/tests/multiplayer/adapter-harness-web-export.test.ts` (novo) | 6 aprovados |
| `packages/studio/src/export/__tests__/exportProject.test.ts` | 4 aprovados |
| `packages/studio/src/export/__tests__/sourceExport.test.ts` | 6 aprovados |
| `packages/studio/src/export/__tests__/sourceDownload.test.ts` | 5 aprovados |
| `packages/studio/src/export/__tests__/fileMap.test.ts` | 22 aprovados |
| `packages/studio/src/state/convertToPro.test.ts` | 18 aprovados |
| `packages/studio/src/modes/pro/multiplayerDescriptor.test.ts` | 14 aprovados (depois do merge) |
| `packages/studio/src/components/layout/Topbar.test.tsx` | 43 aprovados |
| `packages/studio/src/core/i18n/index.test.ts` | 7 aprovados |
| `packages/studio/e2e/export-multiplayer.spec.ts` (novo) | só no CI: Chromium, Firefox e WebKit |
| `packages/studio/tests/multiplayer/adapter-harness.test.ts -t fronteiras` | só no CI (precisa do kernel qualificado) |

O teste do plano está em `multiplayerWeb.test.ts`:

```ts
test('export guardado não fornece execução online sem autorização atual', async () => {
  const f = await webExportFixture({ authorHostingExpired: true })
  await f.openOnExternalOrigin()
  expect(await f.multiplayerConnectionCount()).toBe(0)
  expect(await f.sourceFilesPreserved()).toBe(true)
  expect(f.platformDecisions).toEqual(['dormant'])
  ...
})
```

A cópia sai do `exportProject` de verdade (zip aberto pelo `fflate`), roda numa janela de
`https://exemplo.github.io` com cada porta de rede contada, o código do aluno para na primeira
chamada `mp.*`, o clique abre só o player oficial e a "plataforma" do outro lado decide pela
`resolveHostedPlayRule` real da MP-26 (autor vencido há mais de doze meses: `dormant`). Outro caso
prova que a cópia não leva direito: autor em dia e autor vencido dão os mesmos bytes.

O e2e abre a cópia minificada (terser) numa origem HTTPS de outra pessoa (o player oficial
responde com COOP `same-origin`; a janela aberta tem `opener` nulo), num quadro `sandbox` sem
`allow-popups` (o navegador bloqueia a janela de verdade e o endereço aparece) e num arquivo local
(`file://`), sempre sem pedido fora da própria origem e sem socket.

## Comandos

```bash
bun install
bun test tests/export-launcher.test.ts                         # multiplayer-client
bun run --filter @sistemazero/multiplayer-client typecheck
bun test src/export/multiplayerWeb.test.ts                     # studio
bun test ./tests/multiplayer/adapter-harness-web-export.test.ts
bun run --cwd packages/studio test:multiplayer-adapters -- --engine=<id> --all-modes --target=web-export --out=...   # dez motores
bun scripts/gen-pro-engine-copies.ts                           # depois do merge da staging
bun run --cwd packages/studio check:pro-engine-copies
bun run --cwd packages/studio check:pro-runtime-declarations
bun run --cwd packages/studio check:multiplayer-bootstrap
bun run --cwd packages/studio check:scene3d-runtime
bun run --cwd packages/studio check:pinta-region-runtime
bun run --cwd packages/studio-runtime check:validation-profile
bunx biome check <arquivos mexidos>
```

Nenhum passo novo de CI: os testes novos entram nas suítes que já rodam (`ci-estudio`, a do
multiplayer-client) e o e2e entra nos três projetos do Playwright do Estúdio
(`playwright.config.ts`).

## CI

Run completo [51537114854](https://github.com/informach/sistema-zero/actions/runs/51537114854)
na ref `qa/multiplayer-mp50-20261224-c`, commit `8e3b28aac9` (todo o código da MP-50, sem este
recibo): **verde na primeira tentativa**, 34 jobs aprovados e o `deploy-staging` pulado fora da
staging. O e2e `export-multiplayer.spec.ts` passou nos três casos no Chromium, no Firefox e no
WebKit; `multiplayerWeb.test.ts` e `adapter-harness-web-export.test.ts` no `ci-estudio`;
`export-launcher.test.ts` no `ci-multiplayer`; os quatro runners de tipos verdes.

Rodadas anteriores, superadas e canceladas:

- `qa/multiplayer-mp50-20261224-a`, run 51527782643 (`3d46ee07bd`): `typecheck-0` reprovou o
  import de `@sistemazero/core/multiplayer/hosting-policy` no teste (não é subcaminho exportado;
  o tipo vem de `hosted-play`), e o e2e reprovou nos três navegadores porque a página de teste não
  tinha `<head>`: o `script.js` do aluno rodava antes da cópia do Multiplayer. Corrigido em
  `6bbe19aebe`.
- `qa/multiplayer-mp50-20261224-b`, run 51531628317 (`6bbe19aebe`): o caso do quadro sem pop-up
  reprovou só no Firefox (o quadro de outro site fica num processo que o `route` do Playwright não
  alcança); o portal passou para a mesma origem em `8e3b28aac9`. No mesmo run, `ci-banco`
  (tempo de espera de 5 s em dois testes de Postgres do Members) e `phaser-scenes.flow.ts`
  (`studio-e2e-chromium-1`, animação da água) reprovaram fora do que a MP-50 toca; no run `-c`
  os dois passaram.

O commit deste recibo (só documentação) roda num CI completo próprio, na ref
`qa/multiplayer-mp50-20261224-d`.

## Decisões tomadas pela recomendação

1. **Nenhuma mudança no Core.** As origens oficiais moram no `multiplayer-client`, ao lado do
   lançador; nenhum serviço precisa delas.
2. **A partida online de uma cópia acontece no player oficial da publicação**, não na página
   exportada. A proposta já dizia: "Na primeira versão, as partidas online são iniciadas pelos
   players autorizados da plataforma." Levar a sala para a página exportada mandaria o estado
   confirmado e os lugares de crianças para uma origem qualquer e faria a plataforma confiar num
   código que não é o da revisão publicada.
3. **O "canal restrito" é nenhum canal de volta.** Os apps Kids e Família mandam COOP
   `same-origin`, que já corta a ligação entre a janela da plataforma e uma página de outra origem;
   o lançador corta o `opener` também. Abrir um canal pedia baixar a COOP de uma página da
   plataforma, e o que ele levaria (aberto, guardado) a própria página da plataforma já mostra. Sem
   canal, não há mensagem a autenticar: a validação de origem fica no endereço (lista fixa e
   caminho exato) e a cópia não escuta `message`. Por isso não há nonce.
4. **A origem gravada é a do app em que o Estúdio está aberto, só se for oficial**, e o id é o do
   post no Mural (o `status` do Compartilhar, ou o link local do Pro e do Python clássico). O
   projeto nunca escolhe URL.
5. **"Teste local" é o laboratório do Estúdio** (quatro telas com o kernel real); o aviso da cópia
   aponta para ele. A cópia não simula partida, como o runtime da plataforma já não simulava.
6. **"SDK e kernel pinados"**: a cópia leva o manifesto conferido (com `rulesHash` e `kernelHash`),
   não o SDK nem o kernel, porque ela não roda partida; quem roda é o player oficial, com os
   artefatos da revisão (MP-27).
7. **Retomada**: abrir de novo leva ao mesmo player; a sessão e a volta à sala são da plataforma
   (MP-21 e MP-45). A cópia não guarda código de sala nem convite.
8. **Python com Multiplayer: recusa** em vez de um pacote que para ao abrir (ver "O que falta").
9. **Pro: só a cópia intacta da plataforma é trocada**; a alterada vai como está, com aviso.
10. **"Baixar o código" também leva a cópia exportada**, porque também roda fora da plataforma. A
    conversão para o Pro recusa a opção (ela precisa da cópia da plataforma, conferida pelo hash).
11. **Harness `web-export` sem cenários**, com checagens próprias (`export-*`), fora da exigência
    de cobertura dos cenários do alvo browser.
12. **Frases de tela novas** (todas sem chamada comercial):
    - Diálogo (`export.multiplayerNote`), pt-BR: "Este jogo usa o Multiplayer. A cópia baixada abre
      sem a partida online e mostra um aviso com o caminho para jogar junto no Sistema Zero."; en:
      "This game uses Multiplayer. The downloaded copy opens without the online match and shows a
      notice with the way to play together on Sistema Zero."
    - Diálogo (`export.pythonMultiplayer`), pt-BR: "A cópia web de um jogo Python com Multiplayer
      ainda não roda fora do Sistema Zero. Para jogar junto, use o Sistema Zero; para guardar o
      código, use Baixar fonte."; en: "The web copy of a Python game with Multiplayer does not run
      outside Sistema Zero yet. To play together, use Sistema Zero; to keep the code, use Download
      source."
    - Na cópia (só pt-BR, como o runtime da plataforma): "Jogo para jogar junto"; "Esta cópia do
      jogo abre sem a partida online. Para jogar junto com outras pessoas, abra o jogo no Sistema
      Zero."; "Esta cópia do jogo abre sem a partida online. Para jogar junto, publique o jogo no
      Mural do Sistema Zero e jogue por lá."; "Abrir no Sistema Zero"; "O navegador não abriu a
      janela. Abra este endereço:"; "Para testar com quatro telas no mesmo computador, use o
      laboratório do Multiplayer no Estúdio."; "Fechar aviso"; "Esta cópia do jogo não abre a
      partida online. Seus blocos e o seu código continuam guardados."
    - Avisos da exportação: "A cópia do Multiplayer em "{caminho}" foi alterada no projeto e foi
      levada como está. Ela não mostra o aviso de que a partida online acontece no Sistema Zero.",
      "Este projeto Pro não tem a cópia do Multiplayer que o Estúdio escreve. A cópia exportada não
      mostra o aviso de que a partida online acontece no Sistema Zero." e "O arquivo "{caminho}" do
      projeto foi mantido e a cópia ficou sem o {manifesto|leia-me} do Multiplayer."
    - O `LEIA-ME.txt` da pasta `sz-multiplayer/`.
13. **A tabela das cópias do Pro (MP-44) foi regenerada** depois do merge da staging, que mudou o
    orçamento de quadros dos motores 3D.

## O que fica de mentira nos ensaios

- Os testes do Bun e o harness abrem a cópia numa janela falsa (DOM mínimo, portas de rede
  contadas), sem navegador. O e2e usa navegadores de verdade, com as origens servidas pelo
  `route` do Playwright (sem DNS) e o player oficial trocado por uma página com a COOP dos apps.
- A "plataforma" do teste do plano é a `resolveHostedPlayRule` real da MP-26, sem BFF, Members nem
  Hub.
- O `kernelHash` do projeto da família no harness é um valor de teste (`c` × 64): a checagem é que
  a cópia leva o registro do projeto como ele está.
- O bloqueio de janela do harness é simulado (`window.open` devolve nulo); no e2e ele é real (quadro
  `sandbox` sem `allow-popups`).

## O que falta (a caixa da MP-50 na matriz fica aberta)

- **Sala a partir do player da publicação (MP-45).** O lançador leva ao `/jogar/<id>` oficial, que
  hoje toca o jogo com o runtime da plataforma ("O jogo online ainda não está pronto"): criar,
  convidar e entrar numa sala a partir do player é a MP-45. Quando ela entrar, a cópia não muda.
- **Cópia web Python.** Precisa de uma release do ambiente Python com o `sz` da cópia (o mesmo
  contrato: aviso, parada em `sz.*`, lançador) e do deploy do studio-runtime, que não cabem nesta
  noite (o deploy não é desta frente). Até lá, a recusa.
- **Ponte do Pro com o host (ponto aberto da MP-44).** Não coube. O que falta, em ordem:
  1. prévia do Pro com Multiplayer: no build da prévia (WebContainer ou compilador remoto), trocar
     a cópia do motor pela variante da porta nativa (`multiplayerRuntimeFor`) e a cópia do
     Multiplayer pelo bootstrap do motor (`*Bootstrap.generated.json`), sem mudar a árvore, e ligar
     o quadro pela ponte (`bindLoadedMultiplayerFrame`);
  2. laboratório: trocar a recusa `lab.problem.pro` pela sessão de quatro telas com esse build;
  3. sala online: o jogo da sala do Pro é um build por revisão (hoje `presentOnlineRoomGame` monta
     documentos do clássico), servido pelo studio-runtime com a regra da MP-27;
  4. publicação do Pro com o SDK real: o mesmo build com as cópias trocadas no Worker, o que pede
     deploy do studio-runtime.
  O jogo Pro continua rodando com a cópia da plataforma que fecha com o aviso, e a cópia exportada
  do Pro já leva o aviso e o lançador desta MP.
- **Revogação:** a cópia não guarda autorização, então não há o que revogar nela; a revogação vale
  no player e na sala (MP-25 e MP-26).
- **"Baixar fonte" do Python (MP-49):** outra frente.
