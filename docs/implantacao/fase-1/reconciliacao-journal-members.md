# Gate de produção: reconciliar o histórico Members

Preflight somente leitura de01/12/2026 às00:19UTC confirmou a tabela nova de
cancelamentos ausente nos dois ambientes. As três dependências de capacidade
(access_grant_sources, access_rights_operations, profile_allocations) existem no
staging8ad e ainda não existem na produção d726. Evidência:
evidencias/p1-02/source-cancellation-migration-preflight.json.

A produção recebeu pela main a177_certificate_workload, com marca1796067137600.
As migrations178–184 da staging possuem marcas anteriores a esse valor. O migrador
padrão usa a maior marca aplicada; uma promoção direta pode pular essas dependências
e tentar a FK de185 sem as tabelas anteriores. Isso não é resolvido por mudar o
nome/índice da próxima migration nem por reexecutar o mesmo comando.

**Produção permanece fechada para essa cadeia.** Antes da promoção da fase1,
reconciliar o delta atual da main com o histórico real dos dois ambientes; conferir
hashes e equivalência da migration de certificado e ensaiar a cadeia completa em
banco isolado representando produção. O plano de implantação precisa explicitar
como aplicar os efeitos ainda ausentes sem repetir DDL já aplicado, com evidência
das tabelas/constraints e da retomada idempotente.

Não editar migrations/snapshots/carimbos publicados, não inserir hashes fictícios
no journal, não apagar histórico e não executar reparo oculto no boot. A solução
precisa respeitar geração oficial e revisão operacional da migração antes de
qualquer escrita em produção. Esse gate pertence à reconciliação/implantação da
fase1; não impede desenvolver e qualificar o produtor no staging, cuja cadeia
contém as dependências. A evidência atual não qualifica uma migração de produção.
