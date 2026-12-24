# Multiplayer: dados, finalidade, prazos e exclusão

Vale para o serviço de salas (`packages/multiplayer`) desde a MP-55 (24/12/2026). Hoje o
Multiplayer roda só no staging, para a equipe; a produção está parada (MP-62). O documento descreve
o que o código faz. Ele não é parecer jurídico, e os testes não provam conformidade com a lei:
provam que o serviço faz o que está escrito aqui.

Recibo da entrega: [`docs/qa/multiplayer/MP-55-SEGURANCA-20261224.md`](../../qa/multiplayer/MP-55-SEGURANCA-20261224.md).
Riscos e controles: [`ameacas.md`](ameacas.md).

## Responsáveis

| Papel | O que faz |
| --- | --- |
| Direção do produto | Aprova os prazos e as mudanças deste documento. Os prazos abaixo foram adotados em 24/12/2026 pela recomendação do plano. |
| Operação técnica | Mantém o serviço, o banco, o armazenamento privado e os backups; roda a restauração pelo roteiro abaixo; acompanha os registros `privacy.*`. |
| Equipe de moderação | Decide denúncias e encerra salas no Admin › Conteúdo › Multiplayer. Enquanto uma denúncia está aberta, a sala dela fica guardada. |
| Equipe da escola | Encerra salas da turma e tira alunos, pelo serviço das escolas. |
| Responsável da criança | Aprova ou recusa pedidos da criança, desfaz vínculos de confiança, encerra salas e tira a criança (MP-47). Pede a exclusão da conta ou do perfil pelo Família. |

## O que o serviço guarda, para quê e por quanto tempo

A base de cada uso, em uma linha:

- **Serviço contratado:** jogar junto exige saber quem abriu a sala, quem tem lugar e o que cada um
  fez no jogo.
- **Proteção da criança:** quem entra numa sala de criança passa pelo responsável; o serviço guarda
  quem aprovou e quando.
- **Segurança e moderação:** denúncia, decisão da equipe e bloqueio precisam de registro para serem
  conferidos depois.
- **Operação:** registro técnico curto para achar falha e abuso.

| Dado | Onde | Para quê | Base | Prazo |
| --- | --- | --- | --- | --- |
| Sala aberta: ids do autor, da conta e de quem hospeda, jogo, estado, prazos | `rooms` | Rodar a partida e os limites (3 salas por autor, 1 por anfitrião) | Serviço contratado | Enquanto a sala está aberta |
| Nome de quem abriu (`host_label`) e nome do jogo (`title`) | `rooms` | Mostrar a lista de lugares e o Admin | Serviço contratado | Saem 7 dias depois do fim da sala |
| Lugares: perfil, sessão, conta da sessão, horários | `room_participants` | Quem joga, reconexão, reconferência da sessão | Serviço contratado | Saem com a sala, 90 dias depois do fim |
| Diário cifrado (checkpoints e lotes de entrada) | Armazenamento privado + `room_checkpoints`, `room_input_batches` | Retomar a sala depois de queda | Serviço contratado | 24 h depois do fim da sala |
| Comandos do jogo (hash e referência) | `room_commands` | Não repetir a mesma ação | Serviço contratado | 7 dias depois do fim da sala (o objeto cifrado sai em 24 h) |
| Convite (só o hash do código) | `room_invitations` | Pedir entrada pelo link | Serviço contratado | 24 h depois de vencer, ser revogado ou a sala fechar |
| Pedido de entrada: perfil, apelido mostrado, quem aprovou, responsável | `admission_requests` | Aprovação de quem hospeda e do responsável | Proteção da criança | Sai com a sala, 90 dias depois do fim |
| Vínculo de confiança entre crianças | `trusted_play_links` | Pular a espera do responsável que já confiou | Proteção da criança | Enquanto valer; desfeito, 90 dias se nada o cita |
| Bloqueio numa sala | `room_blocks` | Quem foi tirado não volta | Segurança | Sai com a sala |
| Denúncia (motivo pronto, sem texto livre) | `reports` | Moderação | Segurança | Aberta: até a decisão; resolvida: 90 dias |
| Decisão da equipe (motivo) | `moderation_decisions` | Conferir a moderação | Segurança | 90 dias |
| Registro da escola (quem tirou ou encerrou) | `school_room_actions` | Conferir a ação da escola | Segurança | 90 dias |
| Eventos da sala, bilhetes de socket usados, chaves de repetição | `room_events`, `upgrade_ticket_uses`, `idempotency_keys` | Diagnóstico e não repetir operação | Operação | 7 dias |
| Registros do processo | Provedor (Railway) | Diagnóstico | Operação | Janela do provedor; sem segredo, código, nome nem contato (redação automática) |
| Lápide de quem foi excluído (só ids e instantes) | `subject_purges` + cópia no armazenamento privado | Impedir que a pessoa volte por evento atrasado ou backup | Exclusão | Permanente (não tem dado pessoal além do id) |
| Números sem identificação (consumo por hora: CPU, memória, saída, diário, registros, salas recusadas) | `capacity_usage_hourly` (MP-54) | Custo e capacidade | Operação | 13 meses (396 dias; sai na gravação seguinte do consumo) |

Fontes, publicações, capa e endereço dos jogos seguem a política própria do Estúdio e do Mural: não
são apagados por a sala acabar nem por o jogo adormecer.

### Denúncia em investigação

Uma denúncia aberta segura a sala dela: a sala, os lugares e os pedidos não saem no prazo de 90
dias, e o diário cifrado não sai em 24 h. Na exclusão de quem abriu a sala, a sala fica só sem os
nomes. A guarda acaba quando a equipe decide; a decisão fica registrada (`moderation_decisions`). A
volta da retenção conta as denúncias abertas há mais de 90 dias (`heldReports` no registro
`privacy.retention_swept`) para a equipe decidir.

## Exclusão

Quem pede é o Members, nas três exclusões. O Multiplayer responde com um recibo; sem o recibo, a
exclusão do Members não termina e é repetida.

| Exclusão | Quem sai no Multiplayer | Quando o Members chama |
| --- | --- | --- |
| Conta pelo painel (purga legada) | A conta, o perfil adulto e os perfis das crianças que o painel listou | Antes de apagar os dados do Members (falhou: 503 e nada apagado). A finalização depois do prazo chama de novo. |
| Remoção adulta V2 | Só a conta adulta. As crianças da família NÃO saem | Depois da purga do Members; o recibo do par só sai com o do Multiplayer |
| Exclusão definitiva da criança | Só o perfil da criança | Depois da purga do Members, idem |

O que acontece, nesta ordem:

1. **Lápide.** Uma linha por pessoa em `subject_purges`. Dali em diante o banco recusa sala, lugar,
   convite, pedido, vínculo e bilhete novos dela, inclusive o que chegar atrasado.
2. **Cópia da lápide** no armazenamento privado (`privacy/subject-purges/`).
3. **Revogação.** As salas abertas que a pessoa abriu ou hospeda (e as abertas com a sessão da conta
   que saiu) fecham; nas salas dos outros, o lugar dela sai e a sala segue; convites, pedidos e
   vínculos de confiança dela deixam de valer.
4. **Apagamento.** Saem as salas fechadas que ela abriu (com lugares, pedidos, convites, diário e
   objetos cifrados), os pedidos, convites, bloqueios sofridos, eventos, bilhetes, chaves de
   repetição e comandos dela; o nome dela sai das salas fechadas de outras pessoas; a denúncia que
   ela fez fica anônima.
5. **Segunda varredura** 25 h depois (depois do diário das salas que ainda estavam abertas): repete
   a revogação e o apagamento.

Fica, sem nome e só pelo prazo da auditoria: a decisão da equipe e da escola, o id de quem aprovou
ou era responsável num pedido de OUTRA pessoa e o id de quem bloqueou alguém. Sala com denúncia
aberta fica sem nomes até a decisão.

Se o apagamento falhar (armazenamento fora, por exemplo), a lápide e a revogação já valem e a fila
(a própria lápide sem `first_swept_at`) tenta de novo a cada minuto.

## Backups

- **Janela:** os backups do Postgres são os do provedor. O mais antigo possível é o mensal, guardado
  por até 89 dias (diários: 6 dias; semanais: 27 dias). O armazenamento privado (R2) não tem cópia
  de restauração.
- **Restaurar o banco:** depois de restaurar, reiniciar (ou reimplantar) o serviço `multiplayer`
  antes de abrir o tráfego. Na subida, cada nó traz de volta as lápides copiadas no armazenamento
  privado e só fica pronto (`/readyz`) depois disso; a varredura apaga de novo o que o backup trouxe.
  A volta também roda a cada 6 h.
- **Limite conhecido:** sem o armazenamento privado configurado, não existe a cópia da lápide fora do
  banco. Nesse caso, a restauração exige repetir as exclusões feitas depois da data do backup (os
  pedidos ficam registrados no Members e no Auth).

## Mudar um prazo

Os prazos moram em `packages/multiplayer/src/application/privacy/retention-policy.ts`. Mudar um
prazo é mudar este documento e o recibo da mudança, com a aprovação da direção do produto.
