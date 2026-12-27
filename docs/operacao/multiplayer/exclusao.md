# Multiplayer: exclusão de dados (MP-63)

O roteiro da operação para um pedido de exclusão que toca as salas de jogo. O que o serviço guarda,
por quanto tempo e a ordem exata da exclusão estão em
[privacidade e retenção](privacidade-retencao.md#exclusão) (MP-55); aqui fica o que a operação
confere e faz. Recibo da entrega: [`MP-55-SEGURANCA-20261224.md`](../../qa/multiplayer/MP-55-SEGURANCA-20261224.md).

## Quem pede e como chega

- A família pede pelo Família (a conta inteira, a conta adulta pela remoção V2 ou o perfil de uma
  criança). O suporte nunca apaga nada à mão: orienta o caminho do Família ([suporte](suporte.md)).
- O Members chama o Multiplayer (`POST /internal/v1/privacy/purge`, token do aviso
  `MP_REVOCATION_TOKEN`) e só termina a exclusão com o recibo. Sem recibo, o Members repete.
- Na escola, a saída do aluno segue a regra da escola; as salas da turma guardam só o que a
  [retenção](privacidade-retencao.md) prevê.

## O que a operação confere

```sql
-- A lápide da pessoa (sem nome; só o id e os instantes).
select subject_id, scope, source, fenced_at, first_swept_at, second_sweep_due, second_swept_at
  from multiplayer.subject_purges where subject_id = '<id do perfil ou da conta>';

-- Nada aberto dela depois da revogação.
select id, status, close_reason from multiplayer.rooms
 where (author_profile_id = '<id>' or host_profile_id = '<id>') and status <> 'closed';
```

- `first_swept_at` preenchido: revogação e apagamento feitos. Vazio por mais de alguns minutos:
  veja `privacy.purge_sweep_failed` (armazenamento privado fora, por exemplo); a fila repete a cada
  minuto sozinha.
- `second_swept_at` aparece 25 h depois (depois do diário das salas que ainda estavam abertas).
- As salas abertas da pessoa fecham com `account-purged`; nas salas dos outros, só o lugar dela
  sai.

## Casos

- **A exclusão do Members não termina.** O Multiplayer não respondeu com recibo. Confira a saúde
  do serviço (`readyz`), o token do aviso nos dois lados ([rotação de chaves](rotacao-chaves.md)) e
  os registros `privacy.*`. O Members repete; não force o fim no Members.
- **Denúncia aberta na sala da pessoa.** A sala fica sem os nomes até a decisão da equipe de
  moderação; o resto sai. A denúncia que a pessoa fez fica anônima.
- **Backup restaurado.** Reinicie o `multiplayer` antes de abrir o tráfego: cada nó traz as lápides
  de volta do armazenamento privado e só fica pronto depois disso; a varredura apaga de novo o que
  o backup trouxe ([backups](privacidade-retencao.md#backups)). Sem armazenamento privado, repita
  as exclusões feitas depois da data do backup.
- **Pedido de cópia ou de correção de dados de partida.** Suba à direção do produto; o serviço não
  tem exportação própria.

## Nunca

- Apagar linha do banco do Multiplayer à mão (os gatilhos recusam e a lápide nunca sai).
- Mudar prazo de retenção sem mudar `packages/multiplayer/src/application/privacy/retention-policy.ts`
  e [privacidade e retenção](privacidade-retencao.md#mudar-um-prazo), com a aprovação da direção do
  produto.
- Copiar id, nome ou apelido de criança em chamado aberto ou em canal fora da equipe.

## Fica para a MP-62

Rodar de novo a exclusão e o abuso no ambiente da abertura (produção), como registrado na matriz
para a MP-55.
