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

- **A cada 10 minutos**, em cada nó, com o armazenamento que lista por prefixo (o R2 privado ou o
  diretório local; nunca com o nó drenando):
  - **sala fechada há mais de 24 h:** apaga as linhas do diário (comandos, checkpoints e lotes de
    entrada) e todos os objetos privados do prefixo `rooms/{id}/`, inclusive os órfãos (objetos
    enviados cuja linha não chegou ao banco) e a cópia conferida das regras; grava a sala em
    `room_journal_purges` (migration 0015). Sobrou objeto (mais de 5.000): a volta seguinte segue;
  - **sala aberta:** guarda os dois checkpoints mais novos (o que a retomada usa e um de reserva) e
    apaga os mais antigos e os lotes que terminam até o de reserva. A linha sai antes do objeto: a
    retomada nunca aponta para objeto apagado; objeto que falhar ao apagar vira órfão e sai quando a
    sala fechar. Os comandos (deduplicação das operações) da sala aberta ficam.
- **Duas réplicas na mesma volta** só repetem apagamentos: tudo é idempotente.
- **Por que 24 h:** sala encerrada não volta (a retomada tem 60 s); o dia de folga serve só para
  investigar um incidente. Escolha minha pelo mais recomendado, para ela rever se quiser outro
  prazo (dados de jogo de criança: quanto menos tempo guardado, melhor).

## Testes

- `tests/db/room-recovery.test.ts` (banco real): compactação mantém os checkpoints 4 e 6 e os lotes
  depois do 4, a retomada lê exatamente o mesmo de antes; a sala fechada há menos de um dia fica;
  depois de um dia, linhas e objetos saem (inclusive o órfão), a sala vizinha fica, uma vez só.
- `tests/unit/file-checkpoint-store-list.test.ts`: listagem por prefixo com teto; os falsos sem
  listagem ficam fora.

## CI

- Preenchido na integração.
