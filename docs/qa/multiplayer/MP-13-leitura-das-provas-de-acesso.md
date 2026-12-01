# MP-13: provas correntes dos acessos

Checkpoint local de 01/12/2026. O cálculo da janela e os consumidores efetivos ainda estão em implementação.

A migration customizada 0206 acrescenta uma consulta estável e limitada aos metadados correntes. O leitor privado confere dono, cabeça/histórico, versão do normalizador, recibo físico, expiração natural, auditoria própria e definições seladas. Não materializa capturas financeiras nem os corpos canônicos dos períodos. Não altera a matrícula ou o relógio da evidência financeira.

A licença usa a versão/input-hash corrente da fonte e seu contrato original. O manual usa a própria auditoria e conserva sua independência quando o financeiro estiver em revisão. `licensed_current` e `manual_current` são atualidade de prova, não uma permissão ou um prazo. Ausência de registro financeiro requer qualificação da autoridade original; não produz fallback positivo.

O transporte SQL privado aceita até 4.096 IDs e 4 MiB de metadados, normaliza UUIDs, recusa duplicações, copia o relógio antes do await e só retorna depois de conferir o lote inteiro. Os valores são imutáveis. A consulta não autentica um usuário por receber um UUID; o chamador continua responsável pelo contexto autorizado.

Evidência: 108 testes SQL passaram, com 576 verificações; tipos completos de Members e dos testes de Multiplayer, Biome e diff passaram. Os casos incluem dono diferente, recibo/fonte ainda não reconciliados, campos físicos ativos com auditoria desconhecida, exclusão, natural expiry, manual independente sob advertência real do provedor e observação de curso depois do lease de hospedagem. O lote de 4.096 pedidos, com uma matrícula própria e 4.095 ausentes, levou 158 ms. O custo de milhares de fontes positivas e das agregações permanece pendente.

O modelo imutável de leitura foi conferido separadamente em 200 testes de domínio, com 5.842 verificações. As portas produtivas ainda não o usam. Próximo: predicado booleano e união contínua com períodos indexados, depois serviços, mappers e SQL direto. O consumidor público financeiro continua fechado. Nenhum ambiente externo foi alterado.

## União por curso e recibos imutáveis

Continuação de 01/12: migrations customizadas 0207/0208, porta de leitura por conta e implementação SQL. O predicado atual consulta os períodos comprovados; a união contínua segue vizinhos indexados, sem atravessar lacunas. O recurso pode usar várias compras e uma chave da audiência. A decisão conserva a matrícula primária e suas datas originais, com uma janela separada para o curso. Três compras reais consecutivas resultam em acesso contínuo até maio de 2028, enquanto o primeiro recibo continua vencendo em maio de 2027. No início da terceira compra, a matrícula primária muda por relógio, sem job.

O leitor recebe original e resolução no mesmo statement MVCC. IDs estrangeiros/ausentes retornam null; matrícula própria sem prova retorna revisão. Não há atualização de fonte, RPC ou renovação de lease na leitura. A leitura de corpos possui orçamento de 16 MiB, com conferência no servidor antes da transferência; um corpo excessivo ou um conjunto excessivo não retorna resultados parciais. O limite de 4.096 candidatos por curso é verificado antes da qualificação. A concessão histórica manual ainda requer qualificação de sua autoridade original; esse caminho projetado não presume permissão por ausência de cabeça financeira.

Passaram 119 ensaios SQL em quatro arquivos, com 670 verificações, em 78,18 s. Cobrem leitura imutável, propriedade, auditoria desconhecida, exclusão, expiração, manual independente sob advertência financeira real, ambas as chaves de público, origem própria indisponível com outra compra válida, futuro empilhado, orçamento e entradas inválidas. O conjunto de 4.097 candidatos foi recusado em 5 ms. Os 128 produtos foram commitados em 4.123 ms desde a observação original, ainda sujeitos ao lease produtivo de 15 s. O timeout externo desse teste foi alinhado para 20 s, com asserção explícita do prazo original menor que 15 s: o timeout padrão de 5 s abortava um fluxo válido e deixava a transação em andamento durante o teardown. Nenhum prazo financeiro foi ampliado.

Os testes matemáticos anteriores passaram em nove cenários SQL e 325 verificações, incluindo 8.192 definições e recusa indivisível de uma cadeia acima do limite. Tipos completos de Members e do grafo de testes de Multiplayer passaram. A última verificação incremental desse grafo levou 11,13 s. Recibos: `.cache/mp13-resource-workflow-optimized-sql.log`, `.cache/mp13-resource-model-final-types.log`, `.cache/mp13-workflow-final-test-types.log` e `.cache/mp13-access-component-capacity-sql.log`.

## Eficiência da execução

O levantamento encontrou 4.216 arquivos comuns aos grafos de tipos de Members (5.315 arquivos) e dos testes Multiplayer (4.757 antes do novo teste de histórico). A validação durante o ciclo passa a usar o grafo pertinente, com conferência completa no fechamento do lote. Não havia espera por CI do GitHub nesta frente local.

O preparo SQL repetia uma transação por migration em cada arquivo, inclusive no banco já atualizado. Agora verifica uma vez o prefixo completo de hashes e datas, usando uma transação e oito comandos em 26 ms no replay medido. Somente migrations ausentes são aplicadas; cada uma mantém seu commit e sua conferência sob lock, incluindo avanço concorrente. Os testes reais cobrem dois executores, retomada do prefixo anterior à hospedagem, histórico inalterado e rejeição de hash antigo, timestamp e sufixo adulterados. O guard do ambiente descartável permanece obrigatório.

Este lote não encerra o item 4 dos leitores: ainda faltam os consumidores produtivos, mappers e SQL direto, além da qualificação histórica e do consumidor financeiro completo. A abertura pública continua fechada. MP-29 foi reservada à sessão do editor, em worktree própria. Nenhum push, deploy ou banco real foi utilizado.
