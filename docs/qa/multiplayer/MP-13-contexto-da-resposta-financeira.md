# MP-13: contexto da resposta financeira

01/12/2026. Pré-requisito do polling no bloco 3 da primeira entrega. Não encerra o bloco, não habilita o consumidor público e não foi publicado.

Payments devolve `x-payments-source-consumer-id` nas duas consultas privadas bem-sucedidas, usando o consumidor autenticado pelo token interno e HMAC. O valor não vem do corpo ou do header de entrada. O Gateway remove a entrada forjada, assina com seu consumidor financeiro real e preserva o contexto da resposta privada. Não há segredo, variável, migration ou formato financeiro novo.

O cliente do Funil separa esse contexto do JSON e só o expõe nas consultas financeiras limitadas, em respostas 200. Ausência não inventa identidade. Header vazio ou acima de 1.024 caracteres cancela o corpo e produz erro 502, inclusive quando o cancelamento não coopera. Chamadas comuns não expõem essa autoridade. A futura ligação do polling deve exigir o contexto, conferir o corpo contra ele e manter o mesmo consumidor na segunda consulta depois de Auth.

Verificação e revisão:

- Payments, Funil e Gateway: 2.153 testes passaram, 396 pulados, zero falhas, 234.463 asserções em 214 arquivos. Os testes SQL que exigem harness não foram exercitados por esse comando.
- Três arquivos das bordas: 122 testes passaram, zero falhas, 550 asserções. Cobrem header de entrada forjado, identidade do corpo diferente, autenticação e preservação da resposta.
- Transporte final após ajuste de tipos: 16 testes passaram, zero falhas, 51 asserções.
- Tipos completos de Payments e Gateway passaram. Astro: 485 arquivos, zero erros/avisos e 12 sugestões. A revisão corrigiu uma chamada ao erro compartilhado que passava argumento a um construtor sem parâmetros.
- Biome dos seis arquivos e `git diff --check` passaram.

Recibos `.cache/mp13-financial-response-peer-{boundaries,regression,final,payments-types,gateway-types,funnel-types}.log`. Os testes vermelhos anteriores demonstraram ausência do contexto nas duas extremidades. Nenhuma alteração em staging, produção ou no provedor financeiro.
