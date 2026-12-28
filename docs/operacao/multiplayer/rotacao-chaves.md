# Multiplayer: rotação de chaves (MP-63)

Quais segredos o Multiplayer usa, quem mais guarda cada um e como trocar sem imprimir valor
nenhum. Vale para o staging hoje; na produção, depois da MP-62. Quem executa é o responsável pela
operação da plataforma ([incidentes](incidentes.md#quem-responde)).

As variáveis declaradas estão em `.railway/variables.ts` (bloco `multiplayer` e as listas dos
serviços do par). A simulação com a sala jogando roda no CI:
`packages/multiplayer/tests/integration/rotacao-e-incidente.test.ts`.

## Regras

- **Nunca imprima o valor**: nem no terminal, nem em chamado, recibo, commit ou registro. O valor
  vai de um arquivo protegido para a CLI pela entrada padrão (`--stdin`) e é conferido só pelo
  SHA-256 (os 12 primeiros caracteres bastam para comparar).
- **Um par, um valor**: quando dois serviços guardam o mesmo segredo, os dois mudam juntos, e a
  conferência compara o hash dos dois lados.
- **Gravar sem implantar, depois implantar no commit certo**: grave com `--skip-deploys` em todos
  os serviços do par e reimplante cada um no MESMO commit que já está no ar. Variável gravada num
  serviço sem branch publica a cabeça da `main`; por isso a implantação é sempre explícita.
- **Os anéis têm sobreposição; os tokens não**: o anel do diário (`MP_JOURNAL_KEYS`), o do
  bilhete do socket (`MP_SOCKET_TICKET_KEYS` + `MULTIPLAYER_SOCKET_TICKET_KEYS`) e o do registro
  dos nós (`MP_NODE_REGISTRY_KEYS`) aceitam a chave nova e a anterior ao mesmo tempo, cada uma com
  o seu `kid`. Os tokens são um valor só: entre gravar e implantar os dois lados, as chamadas
  daquele par falham fechado (recusa, nunca acesso a mais).

## As chaves

| Variável no Multiplayer | Quem mais guarda (mesmo valor) | Para quê | Durante a troca | Com a sala jogando |
| --- | --- | --- | --- | --- |
| `INTERNAL_API_TOKEN` | `MULTIPLAYER_INTERNAL_TOKEN` na borda (`api-gateway`) | Pedido da borda e entre os nós. Sem o anel do bilhete (ou com `legado` nele), também a chave do bilhete do socket e a da prova da borda | Rotas do Multiplayer na borda respondem 401 até os dois lados subirem; com o anel do bilhete SEM `legado`, o socket não depende mais deste token | Quem já está conectado segue; sem o anel do bilhete, o bilhete emitido antes (15 s, uso único) não vale mais e a tela pede admissão nova |
| `MP_SOCKET_TICKET_KEYS` (MP-59) | `MULTIPLAYER_SOCKET_TICKET_KEYS` na borda, o MESMO valor | Anel do bilhete do socket e da prova da borda (`kid:base64`, 32 bytes ou mais; `legado` = a chave derivada do `INTERNAL_API_TOKEN`; a primeira assina, todas conferem) | Sem janela, em três passos (abaixo): nenhum upgrade recusado | Quem já está conectado segue; quem volta entra pela borda de qualquer passo vizinho |
| `MP_REVOCATION_TOKEN` | `MULTIPLAYER_REVOCATION_TOKEN` no `members`, no `auth` e no `hub` | Aviso imediato de revogação e de publicação retirada | O aviso falha (`multiplayer.revocation_failed` no registro de quem avisa) | A reconferência periódica cobre (5 min na criança, 1 h no adulto) |
| `MP_MEMBERS_HOSTING_TOKEN` | `MEMBERS_MULTIPLAYER_HOSTING_TOKEN` no `members` | Pergunta "quem pode hospedar e jogar" | Sala nova recusada (`SERVICE_UNAVAILABLE`, `policy.members_unavailable`) | A sala segue até o fim do prazo guardado e pergunta de novo |
| `MP_SCHOOL_TOKEN` | `MULTIPLAYER_SCHOOL_TOKEN` no `institutions` | Turma de agora do aluno e a API interna da escola, nos dois sentidos | Salas da turma indisponíveis para entrar e para a equipe da escola | Lugar do aluno reconfere a cada 5 min |
| `MP_WORLD_MAP_SECRET` | `MULTIPLAYER_WORLD_MAP_SECRET` no studio-runtime (segredo do Worker) | Assinatura do mapa do Mundo 3D | Sala nova de Mundo 3D recusada (`OWNERSHIP_UNRESOLVED`) | Nada muda: o mapa já está na memória e na cópia durável |
| `MP_JOURNAL_KEYS` | ninguém | Anel de chaves do diário cifrado (`id:base64`, a primeira cifra) | Sem janela: a nova cifra, a anterior decifra | A sala retoma com o anel novo; tirar a chave antiga cedo demais fecha com `recovery-key-unknown` |
| `MP_NODE_REGISTRY_KEY` | ninguém (todas as réplicas) | Assinatura do anúncio de cada nó no Redis (a chave `legado` do anel abaixo) | Trocada sozinha: réplicas de chaves diferentes não se enxergam (repasse recusado). Use o anel | A sala segue no nó dono |
| `MP_NODE_REGISTRY_KEYS` (MP-59) | ninguém (todas as réplicas) | Anel do anúncio dos nós, no formato do anel do bilhete (`legado` = `MP_NODE_REGISTRY_KEY`) | Sem janela, em três passos: as réplicas velhas e novas se enxergam | A sala segue no nó dono e o repasse continua |
| `R2_ACCESS_KEY_ID` e `R2_SECRET_ACCESS_KEY` | o bucket privado `MP_CHECKPOINT_R2_BUCKET` na Cloudflare | Checkpoints e cópia das regras | Sem janela, se a credencial antiga só sai depois | Com credencial errada, `room.checkpoint_failed` e, sem durabilidade, `durability-lost` |
| `MP_DATABASE_URL` e `MP_REDIS_URL` | o Postgres e o Redis do ambiente | Banco e registro dos nós | Siga o procedimento do provedor | Veja "Banco indisponível" e "Redis indisponível" em [incidentes](incidentes.md) |

Fora do Multiplayer, mas no caminho dele: o JWT do Auth (sessões) e o `MEMBER_SHELL_HMAC_SECRET`
(o BFF que cria salas). Têm roteiro próprio dos serviços donos.

## Passo a passo de um token de par

Exemplo com o aviso imediato (`MP_REVOCATION_TOKEN`); os outros tokens seguem igual, trocando os
nomes da tabela. Rode no Git Bash, num diretório fora do repositório.

```bash
umask 077
SEGREDO="$(mktemp)"
trap 'rm -f "$SEGREDO"' EXIT

# 1. Valor novo, só no arquivo (nada na tela).
openssl rand -base64 48 | tr -d '\r\n' > "$SEGREDO"
# No Windows o openssl termina a linha com \r\n: tire os dois, senão o \r vira parte da chave
# (no fim o Railway apaga; no meio de um anel, como em `k-nova,legado`, a chave quebra).
sha256sum "$SEGREDO" | cut -c1-12          # a impressão digital, para comparar depois

# 2. Gravar em todos os serviços do par, sem implantar ainda.
railway variable set MP_REVOCATION_TOKEN --stdin --skip-deploys \
  --service multiplayer --environment staging < "$SEGREDO"
for servico in members auth hub; do
  railway variable set MULTIPLAYER_REVOCATION_TOKEN --stdin --skip-deploys \
    --service "$servico" --environment staging < "$SEGREDO"
done

# 3. Conferir pelo hash, sem imprimir o valor.
hash_de() {  # serviço, variável
  railway variable list --service "$1" --environment staging --json |
    bun -e 'const v = JSON.parse(await Bun.stdin.text())[process.argv[1]] ?? "";
            console.log(new Bun.CryptoHasher("sha256").update(v).digest("hex").slice(0, 12))' "$2"
}
hash_de multiplayer MP_REVOCATION_TOKEN
for servico in members auth hub; do hash_de "$servico" MULTIPLAYER_REVOCATION_TOKEN; done
# Os quatro hashes iguais entre si e iguais ao do passo 1.
```

4. **Implantar** o `multiplayer` e depois os outros serviços do par, cada um no commit que já está
   no ar (o SHA da staging), pelo MCP do Railway (`redeploy` com `commitSha`) ou pelo painel.
5. **Conferir o efeito**: `readyz` 200 nas réplicas; um aviso de teste chega com 200 (na staging,
   o ensaio da revogação do recibo da Etapa 5.5c); nenhum `multiplayer.revocation_failed` novo.
6. **Registrar** no recibo da rotação: data, variável, serviços, os 12 caracteres do hash (nunca o
   valor) e o commit de cada implantação.

Para o `INTERNAL_API_TOKEN`: o par é `multiplayer` + `api-gateway` (`MULTIPLAYER_INTERNAL_TOKEN`).
Implante os dois em seguida, numa hora de pouco uso. Quem lê as métricas
(`/internal/v1/metrics`) também passa a usar o valor novo.

Para o `MP_WORLD_MAP_SECRET`: o outro lado é um segredo do Worker, gravado pela entrada padrão
(`bunx wrangler secret put MULTIPLAYER_WORLD_MAP_SECRET --env staging < "$SEGREDO"`, de dentro de
`packages/studio-runtime`). O Worker publica sozinho; o `multiplayer` é implantado depois.

## Passo a passo do anel do diário (`MP_JOURNAL_KEYS`)

1. **Chave nova na frente, a anterior atrás**, montado direto no arquivo:

   ```bash
   umask 077
   ANEL="$(mktemp)"; trap 'rm -f "$ANEL"' EXIT
   {
     printf 'k-%s:' "$(date -u +%Y%m%d)"
     openssl rand -base64 32 | tr -d '\r\n'
     printf ','
     railway variable list --service multiplayer --environment staging --json |
       bun -e 'process.stdout.write(JSON.parse(await Bun.stdin.text()).MP_JOURNAL_KEYS ?? "")'
   } > "$ANEL"
   railway variable set MP_JOURNAL_KEYS --stdin --skip-deploys \
     --service multiplayer --environment staging < "$ANEL"
   ```

   Os ids precisam ser diferentes; cada chave tem 32 bytes. Implante o `multiplayer` no commit que
   está no ar: as salas abertas passam para as réplicas novas pelo diário (drenagem) e seguem.
2. **Tirar a chave anterior** só quando as duas condições valem: nenhuma sala aberta antes da
   rotação continua aberta, e já passaram 24 h (o diário das salas fechadas sai nesse prazo):

   ```sql
   select count(*) from multiplayer.rooms
    where status <> 'closed' and created_at < '<hora da rotação>';
   ```

   Com zero, monte o anel só com a chave nova (o mesmo comando, sem a parte da anterior) e
   implante.
3. Tirou cedo demais: a sala que precisar retomar fecha com `recovery-key-unknown`. Devolva a chave
   ao anel e implante de novo; as salas que ainda estiverem no prazo da retomada voltam.

Provas: `packages/multiplayer/tests/unit/room-journal.test.ts` (o anel) e
`packages/multiplayer/tests/integration/process-recovery.test.ts` (retomada com o anel girado e a
recusa com a chave fora do anel).

## Passo a passo dos anéis com `kid` (bilhete do socket e registro dos nós, MP-59)

O bilhete do socket e a prova da borda (`MP_SOCKET_TICKET_KEYS` no `multiplayer` e
`MULTIPLAYER_SOCKET_TICKET_KEYS` no `api-gateway`, o MESMO valor) e o anúncio dos nós
(`MP_NODE_REGISTRY_KEYS`, só no `multiplayer`) giram em três passos. Cada passo é gravado e
implantado em TODOS os serviços do par antes do próximo; dentro do passo, a ordem entre a borda e o
serviço não importa (os dois lados de passos vizinhos se aceitam, provado por
`packages/multiplayer/tests/unit/upgrade-ticket.test.ts` e `node-registry.test.ts`).

Formato: entradas separadas por vírgula, cada uma `kid:base64` (32 bytes ou mais; o `kid` com
letras, números, `_` ou `-`, até 32) ou a palavra `legado` (a chave de antes do anel: derivada do
`INTERNAL_API_TOKEN` no bilhete, o `MP_NODE_REGISTRY_KEY` no registro). A PRIMEIRA assina; todas
conferem. Variável ausente, vazia ou `pendente` = só `legado` (o comportamento de antes). Valor
inválido: o `multiplayer` não sobe (boot recusado) e a borda desliga o Multiplayer com aviso no
registro, sem imprimir o valor.

### Primeira vez (sair do formato sem `kid`)

Com a chave nova `k-AAAAMMDD` gerada no arquivo protegido (como no passo 1 do token; 32 bytes):

1. `legado,k-AAAAMMDD` nos dois serviços (aceita a nova, assina como antes). Implantar.
2. `k-AAAAMMDD,legado` nos dois (assina com a nova). Implantar.
3. Depois de 1 minuto (o bilhete vale 15 s e o anúncio 15 s): `k-AAAAMMDD` nos dois. Implantar.
   A partir daqui, trocar o `INTERNAL_API_TOKEN` não mexe mais no socket nem no registro.

### Girar (`k-antiga` para `k-nova`)

1. `k-antiga,k-nova` (aceita a nova). Gravar nos dois, implantar os dois.
2. `k-nova,k-antiga` (assina com a nova). Gravar nos dois, implantar os dois.
3. Depois de 1 minuto: `k-nova`. Gravar nos dois, implantar os dois.

Montar o valor direto no arquivo, sem imprimir (exemplo do passo 1 do bilhete):

```bash
umask 077
ANEL="$(mktemp)"; trap 'rm -f "$ANEL"' EXIT
{
  railway variable list --service multiplayer --environment staging --json |
    bun -e 'process.stdout.write(JSON.parse(await Bun.stdin.text()).MP_SOCKET_TICKET_KEYS || "legado")'
  printf ',k-%s:' "$(date -u +%Y%m%d)"
  openssl rand -base64 32 | tr -d '\r\n'
} > "$ANEL"
railway variable set MP_SOCKET_TICKET_KEYS --stdin --skip-deploys \
  --service multiplayer --environment staging < "$ANEL"
railway variable set MULTIPLAYER_SOCKET_TICKET_KEYS --stdin --skip-deploys \
  --service api-gateway --environment staging < "$ANEL"
```

Confira os dois hashes iguais (`hash_de multiplayer MP_SOCKET_TICKET_KEYS` e
`hash_de api-gateway MULTIPLAYER_SOCKET_TICKET_KEYS`) e implante os dois no commit que está no ar.
No registro dos nós é o mesmo, só no `multiplayer` (`MP_NODE_REGISTRY_KEYS`), com uma implantação
que troca todas as réplicas por passo.

Durante cada passo: nenhum upgrade recusado por chave (o bilhete do serviço de um passo passa na
borda do passo vizinho, e a prova da borda passa no serviço), e as réplicas velhas e novas se
enxergam no registro. Pulou um passo (por exemplo, `k-nova` sozinha num lado enquanto o outro só
conhece `k-antiga`): os upgrades daquele par recusam com `TICKET_INVALID` (falha fechada) até o
passo que faltou entrar; volte ao passo anterior nos dois lados.

## Credencial do armazenamento privado (R2)

1. Crie na Cloudflare uma credencial nova com o mesmo acesso ao bucket privado.
2. Grave `R2_ACCESS_KEY_ID` e `R2_SECRET_ACCESS_KEY` no `multiplayer` pela entrada padrão, confira
   os hashes e implante.
3. Confira que não aparece `room.checkpoint_failed` e que `readyz` responde 200.
4. Só então revogue a credencial antiga na Cloudflare.

## O que a simulação prova

`packages/multiplayer/tests/integration/rotacao-e-incidente.test.ts`, no job `ci-multiplayer`:

- com a sala jogando, o processo velho (token e anel antigos) sai e o novo (token novo, anel com a
  chave nova na frente) retoma a sala na geração seguinte; quem jogava volta no mesmo lugar e a
  partida anda;
- o bilhete que um aparelho guardava antes da rotação não abre o socket, nem com a prova da borda
  antiga nem reassinado pela nova, e nunca é consumido; uma borda que ainda não girou não leva
  ninguém, nem com bilhete novo (rotação do token SEM o anel do bilhete);
- o diário depois da rotação sai cifrado pela chave nova;
- MP-59: com o anel do bilhete, a sala jogando passa pelos três passos (`k1,k2`, `k2,k1`, `k2`)
  com duas trocas de réplica, quem joga volta pela borda do passo anterior e pela do passo novo sem
  nenhuma recusa, e o bilhete no prazo assinado pela chave que saiu (`k1`) é recusado pela borda e
  pelo processo e nunca é consumido.

A rotação real na staging pertence à MP-62; o passo a passo acima é o que ela executa.
