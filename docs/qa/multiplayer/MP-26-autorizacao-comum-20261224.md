# MP-26: autorização comum em todos os players hospedados (24/12/2026)

Branch `feat/multiplayer-mp26-28-20261224`, código validado até `d788b04bfb`; CI completo no SHA final da branch
(ref `qa/multiplayer-mp26-28-20261224-c`; o commit deste recibo só acrescenta documentos).
Rodadas anteriores: run `51485805875` (ref sem sufixo, tipos reprovados e corrigidos em `e62c2711b7`
e `ad0a091a17`) e run `51491003032` (ref `-b`: tipos, `ci-pacotes`, `ci-banco`, `ci-multiplayer`
e `ci-demais` verdes; `ci-estudio` reprovou o código `PUBLICATION_CHANGED` sem texto no painel,
corrigido em `d788b04bfb`). Sem push na staging, sem deploy, sem Railway.

## O que entrou

- **Core** (`@sistemazero/core/multiplayer/hosted-play`, subpath próprio; o editor nunca importa o
  índice): o pedido S2S (`HostedPlayRequestSchema`: publicação, público, revisão exata ou `null` no
  primeiro retrato, caminho), a decisão (`allowed`, `displayState`, `binding`, `execution`,
  `artifactAccess`) e a conta pura `resolveHostedPlayRule` sobre o calendário de
  `hosting-policy` (meses UTC com o fim do mês ajustado, fim exclusivo, fontes independentes,
  compra futura não cobre o buraco de agora): `covered`, `tail` (até T + 12 meses), `dormant` e
  `ambiguous` (sem T: nunca recebe prazo inventado).
- **Members** (`HostedPlayService`, `POST /members/internal/studio/hosted-play`, só o member-shell
  com o token interno): dono pelo post visível no Hub (`play-check` agora com `authorAccountId`) e,
  na criança, pelo registro dos perfis; conta do post divergente ou perfil fora do registro = dono
  não comprovado. Fontes: todas as matrículas da conta (pendente não conta; vencida até a marca;
  revogada até a revogação) e as licenças confirmadas do perfil. Hub ou registro fora: 503.
- **BFF** (`server/studio-hosted-play.ts`, `authorizeHostedPlay`) antes de qualquer byte que execute:
  - `/jogar` clássico **com histórico** (revisão ativa) e **link antigo** (primeiro retrato, revisão
    `null`, inclusive com o serviço de versões fora do ar), Python e Pro;
  - **remix** (`?remix=1`: a cópia não sai de um jogo guardado);
  - **ambiente Python público** (antes do Members do ambiente: nenhuma autorização de execução sai);
  - **URL direta** dos arquivos Pro: o Worker pergunta ao host com o contexto tipado (MP-27) e só a
    revisão autorizada é servida, por no máximo 30 s.
  - **Visitante**: nada pede sessão; a regra é do autor. **Prévia de capa** e endereço não passam
    pela regra: não executam código e ficam no ar com o jogo guardado.
  - A jogada só conta depois do "pode" (`resolveStudioPlay(id, false)` antes, `(id, true)` depois).
- **Tela** (`PublicPlayer`, Kids e adulto): estado guardado com o mascote dormindo (Kids) ou o
  ícone (adulto) e reconferência no fim da cauda com o player aberto (`X-Studio-Hosting-Until`).

## Testes (negativos primeiro; um arquivo por processo, sandbox desligado)

| Arquivo | Resultado |
| --- | --- |
| `packages/core/src/multiplayer/hosted-play.test.ts` | 11 aprovados, 0 falhas |
| `packages/core/src/studio/artifact-authorization.test.ts` | 4 aprovados, 0 falhas |
| `packages/members/tests/unit/studio-hosted-play.test.ts` | 21 aprovados, 0 falhas |
| `packages/hub/tests/integration/showcase.test.ts -t play-check` | 1 aprovado, 0 falhas |
| `packages/member-shell/tests/studio-hosted-play.test.ts` | 14 aprovados, 0 falhas |
| `packages/member-shell/tests/studio-public-python.test.ts` | 8 aprovados, 0 falhas |
| `packages/member-shell/tests/studio-publication.test.ts` | 36 aprovados, 0 falhas |
| `packages/member-shell/tests/studio-python-publish.test.ts` | 97 aprovados, 0 falhas |
| `packages/member-shell/tests/kids-study-bff.test.ts` | 23 aprovados, 0 falhas |
| `packages/community-kids/tests/public-player.test.tsx` | 15 aprovados, 0 falhas |

O teste do plano ("falha de versões não executa snapshot sem direito") roda com os handlers reais,
o Worker de verdade em memória e um projeto com marcador único: a resposta não traz o marcador, traz
"guardado", não conta a jogada e pergunta com a revisão `null` do primeiro retrato.

Os mesmos arquivos rodaram verdes no CI (`ci-pacotes`, `ci-estudio` e typecheck de todos os pacotes).

## Decisões tomadas pela recomendação (aprovação prévia da dona)

1. Contrato novo no Core `multiplayer/hosted-play` (commits próprios).
2. **Superada no Passo 2 (24/12/2026, [PASSO2-RESTO](PASSO2-RESTO-20261224.md)):** vale o T por
   escopo do 11 §4, que a dona confirmou. O texto original segue abaixo, como histórico.
   As fontes do autor são a UNIÃO de todas as fontes dele (matrículas da conta e licenças do perfil),
   não só a do escopo da publicação: nunca adormece um jogo mais cedo do que uma regra por escopo
   faria. Revogada vale até a revogação.
3. Sem fonte nenhuma ou sem dono comprovado: ambíguo, sem prazo, continua no ar (a prévia lista).
4. O jogo guardado também não sai para remix.
5. Texto da tela: "Este jogo está guardado." e "O jogo e o link continuam salvos e voltam a abrir
   quando o acesso de quem criou voltar." Sem chamada comercial. Código `STUDIO_PLAY_DORMANT` (403).
6. A regra decide só onde o Railway chama o ambiente de `staging` (`hostedPlayRuleMode`, sem
   variável nova). Fora dele, observada: a resposta diz o que aconteceria e a falha do Members não
   muda o que o jogo fazia.
7. O jogo da criança no Estúdio livre não guarda a conta no post: o dono vem do registro dos perfis.

## Limites

- A sala online de um jogo publicado que for moderado segue com a cópia durável dela até fechar
  (a moderação apaga os pins no Worker); fechar salas por moderação é da MP-25/MP-31.
- O Mural da escola e o Molda Cenários não são players hospedados do Mural do Estúdio.
