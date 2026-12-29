# MP-30: instalação real no interpretador

Estado: componente revisado e qualificado. O editor ainda não transfere a capacidade ao Worker; C2, a composição Multiplayer em Pyodide e a aprovação da release continuam abertas. Não conclui MP-30 a MP-38.

## Composição

O interpretador pode receber o dono protegido Turtle como argumento transitório, fora do documento/snapshot. Aguarda sua confirmação real antes de instalar referências, controlador e namespace. Recusa um complemento sem dono, dono sem complemento, versão diferente, outro motor e mais de um motor. O caminho normal conserva o limite anterior. O namespace só recebe o backend estreito e dados primitivos; não recebe portas ou o dono. O início do SDK suporta handlers registrados pelo programa, inclusive em um laço no código principal. Eventos ociosos possuem entrada serializada por `callPromising`, sem reentrar no Python em execução. Preparação concorrente ou substituição não descarta o dono vigente, e falhas de preparação liberam a capacidade recebida.

A instalação carrega o Turtle fornecido depois de conferir a resolução normal do import. Um `turtle.py` ou pacote do autor é recusado antes de ser executado em Multiplayer; continua tendo prioridade em execução individual. Nenhuma Screen é criada durante a preparação. Referências e controlador são compilados em namespaces separados, não registrados como módulos importáveis do autor. Encerramento, erro e `bye` revogam o controlador pelo dono existente.

## Dois achados da integração, corrigidos

1. O controlador qualificado isoladamente retornava `True` em `synchronize`; o contrato do interpretador exige `None`. O teste combinado mostrou que o callback parava depois do vínculo. Agora a sincronização pura cumpre o contrato, e referência encerrada é recusada.
2. `Screen().bye()` podia perder sua última referência antes da próxima checagem. O conjunto fraco ficava vazio e parecia que nenhuma tela havia existido, permitindo um callback pendente depois do fechamento. A definição capturada conserva o fato de ter visto uma tela. O fim dessa tela não volta a parecer preparação sem tela.

Restaurar cada componente anterior faz o teste correspondente de integração falhar; logs locais `.cache/turtle-installer-wait-contract-red.log` e `.cache/turtle-installer-closed-screen-red.log`. As fontes foram restauradas em `finally` antes da qualificação.

## Evidências e limites

Fonte `f3e0ea84c4739605dda4125e0196b5ba88d70744`, execução `47524286173`: todos os três jobs aprovados; sete blobs comparados exatamente antes da incorporação.

- Dez testes CPython do interpretador e controlador reais, com FFI/SDK explicitamente dobrados. O programa usa import real, constrói tartarugas, despacha no laço principal e recebe a posição confirmada antes de continuar o callback. Também cobre import sombreado, modo individual, preparo não admitido, substituição, dono indisponível, `bye` e erro do programa. Não prova a transferência pelo bootstrap.
- Grupo Turtle/SDK: 165 casos Bun, mais 82 regressões do cliente, sem falhas; inclui os wrappers CPython de referências/controlador/instalador e portas nativas. Tipos completos Estúdio/cliente, Biome global (22.691 arquivos) e cinco checks oficiais aprovados.
- Build da imagem exata do sandbox de produção, sem publicação. Distribuição Python fixada construída com hash `1e3e7d8d432a4ae5eb2b29849b494743582806a8520f050617d23784d2522d25`, 129 arquivos. As 33 missões existentes e quatro casos de saúde passaram com Pyodide real e a imagem sem rede. Os casos negativos mantiveram as recusas esperadas.

Essas regressões Pyodide comprovam preservação da execução individual na nova distribuição. Não comprovam Multiplayer instalado em quatro janelas. Faltam a transferência Frame/Worker pelo fluxo real, o ciclo de vida tipado, a composição de quatro participantes, os demais motores Python e a aprovação/ativação da distribuição no catálogo de runtime. Não houve deploy, banco compartilhado nem merge em staging/main.
