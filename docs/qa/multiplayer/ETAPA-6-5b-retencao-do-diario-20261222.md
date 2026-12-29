# Etapa 6.5b: retenção do diário (órfãos e compactação, MP-23), 22/12/2026

Pendência da 6.5 ([`ETAPA-6-5-recuperacao-20261210.md`](ETAPA-6-5-recuperacao-20261210.md)) e da
6.6: "coletor de objetos órfãos e compactação do diário depois do checkpoint: os objetos de uma
sala ficam no armazenamento depois que ela fecha". O plano (subplano 03) pede: "só compactar
journal após commit, limpar órfãos com atraso e preservar último checkpoint bom em falha de
upload".

- **Onde:** branch `feat/multiplayer-etapa6-diario-retencao-20261222` (em cima da 5.5d), worktree
  `D:/sz-mp-servidor-20261207`.
- **Core:** sem mudança.

## O que funciona

- **Depois de cada checkpoint**, o nó dono compacta a própria sala (abaixo). A varredura periódica
  é a rede de segurança (as abertas mais lotadas primeiro).
- **A cada 10 minutos**, em cada nó, com o armazenamento que lista por prefixo (o R2 privado ou o
  diretório local; nunca com o nó drenando):
  - **sala fechada há mais de 24 h e sem denúncia aberta** (a denúncia aberta guarda o diário até a
    equipe fechá-la): apaga as linhas do diário (comandos, checkpoints e lotes de
    entrada) e todos os objetos privados do prefixo `rooms/{id}/`, inclusive os órfãos (objetos
    enviados cuja linha não chegou ao banco) e a cópia conferida das regras; grava a sala em
    `room_journal_purges` (migration 0015). Sobrou objeto (mais de 5.000): a volta seguinte segue;
  - **sala aberta:** guarda os dois checkpoints mais novos (a retomada usa o mais novo; o segundo é
    folga contra corrida, não uma volta automática) e
    apaga os mais antigos e os lotes que terminam até o de reserva. A linha sai antes do objeto: a
    retomada nunca aponta para objeto apagado; objeto que falhar ao apagar vira órfão e sai quando a
    sala fechar. Os comandos (deduplicação das operações) da sala aberta ficam.
- **Duas réplicas na mesma volta** só repetem apagamentos: tudo é idempotente.
- **Por que 24 h:** sala encerrada não volta (a retomada tem 60 s); o dia de folga serve só para
  investigar um incidente. Escolha minha pelo mais recomendado, para ela rever se quiser outro
  prazo (dados de jogo de criança: quanto menos tempo guardado, melhor).

## Revisão independente

| Achado | Severidade | Situação |
| --- | --- | --- |
| Teste de banco no banco compartilhado (as salas dos outros testes entravam) | média | banco isolado |
| Compactação com teto de 20 salas sem ordem deixava salas de fora; muitos apagamentos por volta | média | compacta no nó dono depois de cada checkpoint; varredura pelas mais lotadas; 8 apagamentos por vez |
| Limpeza das fechadas atrasava e repetia trabalho entre réplicas | média/baixa | prazo de 2 min por volta, compactação antes; repetição entre réplicas segue idempotente |
| Limpava sala com denúncia aberta | média/baixa | sala com denúncia aberta fica até a equipe fechar |
| Sala que falha sempre travava a fila | baixa | espera 1 h antes de tentar de novo |
| "Checkpoint de reserva" prometia volta que a retomada não faz | baixa | texto corrigido |
| Consulta das fechadas sem índice | baixa | índice parcial `rooms_closed_at_idx` na 0015 |

## Testes

- `tests/db/room-recovery.test.ts` (banco real): compactação mantém os checkpoints 4 e 6 e os lotes
  depois do 4, a retomada lê exatamente o mesmo de antes; a sala fechada há menos de um dia fica;
  com denúncia aberta, fica; denúncia fechada, linhas e objetos saem (inclusive o órfão), a sala
  vizinha fica, uma vez só. Banco isolado.
- `tests/unit/file-checkpoint-store-list.test.ts`: listagem por prefixo com teto; os falsos sem
  listagem ficam fora.

## CI

- CI completo `50939889374` verde sobre `d6e96c8a9b`; integrado na origin/staging em `189d2581a0`
  (22/12), junto com a 5.5d e a correção das rotas do aviso.
