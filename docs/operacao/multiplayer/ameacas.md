# Multiplayer: ameaças, controles e o que fica

Revisão da MP-55 (24/12/2026), sobre o código da branch da MP-55 a partir da staging `e633732370`.
Cada linha diz o risco, o controle que já está no código, a prova automática e o que fica de fora.
Dados, prazos e exclusão: [`privacidade-retencao.md`](privacidade-retencao.md).

## Fronteiras

- O navegador fala com a **borda** (`api-gateway`): HTTP pelo BFF do Família/Kids (JWT da pessoa e
  HMAC do BFF) e o socket direto, com bilhete de 30 s assinado pelo serviço.
- O **serviço de salas** só aceita a borda (`x-internal-token`), os outros nós (token interno), o
  Members e o Auth (token do aviso, que também pede a exclusão) e o serviço das escolas (token do
  par). A identidade vem só dos cabeçalhos `x-auth-*` da borda.
- O **kernel** (WebAssembly) roda num processo filho sem as variáveis do serviço. Código do aluno
  (JavaScript, Python) nunca roda no serviço.

## Riscos

| Risco | Controle | Prova | O que fica |
| --- | --- | --- | --- |
| **Adulto desconhecido em sala de criança** | Adulto de outra conta é recusado (`other_family_adult`); criança de outra família só com apelido público e aprovação do responsável DELA (`guardian_pending`); convidado gratuito sempre como outra família; sala da turma só para a mesma escola e turma. | `tests/db/invitations-other-family.test.ts`, `school-rooms.test.ts`, `guardian-rooms.test.ts` | Quem hospeda vê o apelido público, não o nome. |
| **Criança vendo dado de outra família** | Lista de lugares com nome só para a família da sala; de fora, apelido público. Sem chat livre, voz, câmera ou lista pública de salas; reações prontas, 1 a cada 2 s. | `invitations-cancel-roster.test.ts`, `room-protocol-budget.test.ts` | — |
| **IDOR (pedir sala, pedido ou criança de outro)** | Toda rota confere dono, lugar ou guarda no serviço; o que não é seu responde igual a não existir (`INVITE_INVALID`); responsável conferido no Members a cada pedido. | `tests/unit/supervision-api.test.ts`, `tests/db/guardian-rooms.test.ts`, `admin-rooms.test.ts` | — |
| **Convite adivinhado** | Código de 256 bits (32 bytes, base64url), só o hash no banco; vale 24 h (até 7 dias com uso); código só deixa PEDIR, quem hospeda aprova. Borda: 20 consultas e 10 pedidos por minuto por pessoa. Serviço: 30 por 10 min por CONTA (MP-55). Convite inválido sai em 24 h. | `tests/unit/privacy-http.test.ts`, `tests/db/invitations.test.ts`, `tests/db/privacy-retention.test.ts` | O teto por conta é por processo (N réplicas = até N vezes). |
| **Token, bilhete ou código em registro** | Todo registro do serviço passa pela redação (nome do campo e forma do valor: JWT, código de convite, bilhete, e-mail, URL com query). A borda não registra query e o Sentry da borda reduz o evento do socket. | `tests/unit/log-redaction.test.ts` | Registros de outros serviços seguem as regras deles. |
| **Inundação pelo socket** | Borda: quadro até 4 KiB, 60 mensagens/s, 30 aberturas/min por pessoa e 120 por IP, 2 sockets por pessoa, fila de 256 KiB. Sala: 30 controles/s (rajada 10) e 5 ações/s por conexão; abuso continuado derruba. | `api-gateway/tests/multiplayer-wss.test.ts`, `tests/unit/room-protocol-budget.test.ts` | — |
| **Inundação HTTP** | Borda: teto por pessoa em cada rota; teto global por IP para anônimo. Serviço (MP-55): orçamento por conta (a família inteira) e por sala para abrir sala, lugar, convite, código, denúncia e moderação (`RATE_LIMITED`). | `tests/unit/privacy-http.test.ts` | O IP do HTTP chega ao serviço como o do BFF; por IP, só na borda. |
| **Bomba de corpo ou de buffer** | Corpo HTTP lido em pedaços com teto (4 KiB; criação 256 KiB) e prazo de 5 s; tamanho declarado mentiroso e UTF-8 inválido recusados. Quadro do kernel com tamanho na frente e teto (64 KiB o passo, 4 MiB a retomada) recusado antes de juntar. Checkpoint até 2 MiB. O serviço não descompacta arquivo enviado. | `tests/unit/abuse-fuzz.test.ts`, `tests/unit/http-api.test.ts` | — |
| **Regras ou manifesto enormes** | Regras até 256 KiB, 40 000 nós, profundidade 64; orçamento de regras (`RULES_BUDGET_EXCEEDED`); manifesto até 4 KiB no banco; esquemas estritos. | `core` (`rules.test.ts`, `limits.test.ts`), `tests/unit/abuse-fuzz.test.ts` | — |
| **JavaScript ou Python malicioso** | Nunca roda no serviço: o servidor compila regras declarativas; Python só pelo analisador da árvore; a foto do Mundo 3D roda no studio-runtime, assinada. O kernel roda em processo filho, sem variáveis, com prazo por passo e sem importar nada do host. | `tests/unit/abuse-fuzz.test.ts` (artefato que importa do host é recusado), `tests/integration/kernel-pool.test.ts`, `world3d-map.test.ts` | — |
| **Mensagem malformada na sala** | Analisador estrito por tipo (chaves exatas, inteiros seguros, ids do kernel); fora do formato conta como violação. | `tests/unit/abuse-fuzz.test.ts` (semente fixa; 20 000 voltas no CI) | — |
| **Cadeia de dependências** | Lockfile congelado, versões fixas (sem `latest`), kernel reconstruído duas vezes e comparado por hash (`compatibility.lock.json`), Python da paridade com `--require-hashes`, imagens de ensaio por digest. | Job `multiplayer-kernel` e `bun install --frozen-lockfile` no CI | Atualização de dependência passa por revisão humana. |
| **Conta excluída abrindo sala na corrida** | Lápide gravada com trava exclusiva por pessoa; os gatilhos esperam a trava e recusam (`subject_purged`); a exclusão fecha o que nasceu antes. | `tests/integration/privacy-purge.test.ts` (corrida em 8 voltas) | — |
| **Evento atrasado ou backup ressuscitando a pessoa** | A lápide nunca sai; cópia fora do banco volta antes de o nó ficar pronto; a varredura apaga de novo. | `tests/integration/privacy-purge.test.ts` | Sem armazenamento privado, não há cópia fora do banco. |
| **Apagar a criança errada** | A conta cobre só o perfil adulto e as sessões dela; criança só quando listada. | `tests/integration/privacy-purge.test.ts` | — |
| **Teste misturado aos números reais** | O uso do Admin tira as contas de teste; as salas de ensaio usam bancos descartáveis. | `tests/db/admin-rooms.test.ts` | O agregado da MP-54 segue a mesma regra. |

## Fuzz

`packages/multiplayer/tests/unit/abuse-fuzz.test.ts`, semente fixa (`MP_FUZZ_SEED`), cobre: mensagem
do socket da sala, quadros do processo do kernel (pedaços aleatórios e lixo), esquemas do kernel,
corpo HTTP, bilhete e prova do socket, contratos do aviso e da exclusão e o artefato da ABI. A volta
curta roda com as suítes; o passo "Multiplayer (fuzz longo dos analisadores de entrada)" do
`ci-multiplayer` roda 20 000 voltas.
