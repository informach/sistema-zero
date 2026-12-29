# Integração: concessões reais nas provas SQL do Members

O CI geral das MP-30 a MP-38 parou em 39 testes SQL do Members. As fixtures positivas inseriam ou alteravam uma linha de matrícula diretamente. Depois da qualificação da origem independente e financeira, uma linha física ativa não prova acesso, e uma alteração isolada não pode deixar a projeção anterior válida.

A correção preserva as regras de produção:

- As fixtures positivas usam o escritor real de concessão independente, que grava o original e a projeção na mesma transação. O ator Admin anterior é uma fixture explicitamente sintética. Não se afirma prova de autenticação HTTP.
- A revogação usa `ManageEntitlementService` e a unidade Admin reais, com auditoria e projeção. O prazo do baú é parte do original, em vez de ser encurtado por um UPDATE fora da autoridade.
- A unidade Admin recebe somente a capacidade SQL de que precisa, `transaction`. Isso permite compô-la numa transação real já aberta, sem casts, proxy ou API exclusiva de teste. Nenhuma instrução SQL ou política mudou.
- O cenário de concorrência conserva as barreiras e os prazos. Uma concessão nova espera a revogação pelo lock real da conta; a reserva só aceita uma licença que permaneça travada até o commit.
- O teste da Jornada cria compras pelo produtor financeiro real. O recibo de entrega é carimbado pelo PostgreSQL: uma conferência em 1985 não pode usar um recibo criado hoje. A autorização usa o relógio SQL posterior ao recibo, arredondado para cima ao converter microssegundos para milissegundos. A compra adulta histórica permanece em 1985. Expiração e cancelamento passam pela unidade financeira e pelo serviço reais, depois do período pago; Jornada e paleta precisam continuar idênticas.

## Evidência

- CI original [47408374732](https://github.com/informach/sistema-zero/actions/runs/47408374732): 39 falhas no passo SQL e um erro adicional de conexão.
- Controle negativo [71f56c129 / 47429070889](https://github.com/informach/sistema-zero/actions/runs/47429070889): arquivo original de ferramentas livres, dois casos passaram e cinco falharam.
- Rodadas intermediárias mantidas como falhas: 50ee0d5f (revogação direta recusada e RowList na comparação); 3d66d17c (relógio do recebimento financeiro e Date na fixture de autorização); 892f40f1 e a prova de diagnóstico confirmaram a razão `financial-proof-unavailable`. Não foram chamadas de aceites.
- Qualificação final [76ac29107 / 47432317247](https://github.com/informach/sistema-zero/actions/runs/47432317247): nove bancos descartáveis com as migrations reais, um arquivo por processo, **53 testes, 231 asserções, zero falhas e zero skips**.
- O typecheck completo do Members e o Biome do repositório passaram nessa mesma árvore.

Os nove arquivos finais foram comparados por blob com a qualificação antes do commit, sem diferença. O CI geral deve rodar novamente no conjunto integrado. Esta entrega não conclui nenhuma MP-30 a MP-38 e não usa staging, produção ou banco compartilhado.
