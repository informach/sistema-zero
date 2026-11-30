# P1-02 — aferição etária por finalidade

Este bloco acrescenta contratos, a qualificação pura e a persistência de políticas
revisadas. Não publica política real, não comprova responsabilidade parental e
não libera oferta, cadastro, social, mídia ou comunicação. O fluxo completo da
P1-02 continua em implementação.

## Regras implementadas

Cada política possui finalidade, tipo de sujeito, versão, métodos permitidos,
faixas admitidas, prazo máximo e tratamento do inconclusivo. O conteúdo é
imutável: alterações exigem outra versão. O hash cobre todas essas regras,
com ordenação canônica dos conjuntos de métodos e faixas.

Rascunho não autoriza operação. Publicação exige administrador atualmente ativo,
hash revisado e a política publicada esperada. A persistência serializa os
pedidos e o escopo de publicação, grava revisão e auditoria na mesma transação
e referencia o recibo real por FK composta. Duas publicações concorrentes com
a mesma versão esperada têm uma vencedora. A anterior fica retirada.

Retirada é terminal e auditada. Repetições conservam o pedido original e a
autoridade atual; republicar por replay uma versão retirada é recusado. Um
mesmo nonce não atravessa criação, publicação e retirada. O leitor recalcula
o hash, verifica os métodos e cruza os dados com o recibo persistido.

A declaração produz resultado inconclusivo e confiança insuficiente. Revisão
humana pode registrar um resultado verificado, mas sua suficiência operacional
depende de política revisada e vigente. Idade adulta não comprova guarda.
Somente uma política explícita de `educational_access` de perfil pode permitir
educação restrita diante do inconclusivo; isso não autoriza outras finalidades.

O qualificador reavalia finalidade, sujeito, método, versão, estado, revogação,
validade e faixa. Alterar cadastro/faixa do perfil exige regularização. A resposta
positiva dura no máximo dois segundos e não ultrapassa a validade da avaliação.
Política indisponível não vira falta de plano nem confirmação presumida.

## Persistência e operação

A `0040_late_lady_vermin` foi gerada por `bun run db:generate`. Cria sete tabelas
novas: políticas, revisões, retiradas, métodos, evidências, decisões e revogações.
Não muda tabelas ativas nem inclui backfill. Os índices pertencem às tabelas novas.
O migrador normal do Auth é o único caminho de implantação; nenhum SQL remoto foi
aplicado manualmente. Não editar SQL/snapshot/journal após publicação.

Preflight de 30/11/2026 às21:16UTC, com transação explicitamente somente leitura,
confirmou as sete tabelas ausentes em staging e produção. Consultou apenas catálogo
e os três últimos registros de migração; não leu pessoas nem alterou dados.
Registro: `evidencias/p1-02/assurance-migration-preflight.json`.

Evidência guarda sujeito, versão do cadastro quando perfil, método real, resultado,
faixa, autor, horário e resumo privado. Não copia documento bruto ou nascimento.
Estado/confiança derivam da evidência, evitando um segundo campo autorizador
editável. FK impede usar método inexistente ou de outra política; CHECK impede
promover declaração a verificação. A decisão exige período válido e a revogação
possui referência real. Remover o sujeito remove sua evidência/decisão; autores
históricos das revisões não são FK para um login que pode ser removido.

A política operacional precisa definir os procedimentos e a retenção apropriados
antes do lançamento. Os dados das provas são sintéticos. O agente não aprovou
método normativo nem publicou conteúdo operacional.

## Evidência e trabalho restante

SQL real em banco local aleatório, com todas as migrações: 9 testes/43 asserções.
Inclui CAS concorrente, idempotência, papel atual inclusive em replay, retirada,
FK contra aprovação inventada, hash adulterado, nonce entre atores/finalidades,
evidência fraca, período e exclusão do sujeito. O banco criado pelo harness é
removido ao final. Unidade do qualificador: 16 testes/35 asserções. Migrações
passaram no guard de índices; revisão independente somente leitura sem novos
achados concretos. Tipagem e SQL completos remotos ainda precisam qualificar
o SHA publicado.

As portas/repositório de política ainda estão sem DI ou rota. Faltam os casos
de uso e a persistência do registro efetivo de avaliações por ator autorizado,
o leitor atual ligado aos consumidores, interface administrativa, regularização
familiar, integração de admissão e transferência manual com duas aprovações.
O registro etário não substitui as provas próprias de guarda ou consentimento.
Reversão operacional: manter consumidores desligados e conservar o ledger;
não apagar tabelas ou publicar política alternativa para contornar falha.
