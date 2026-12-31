# Estúdio · Tempo para verificar objetivos Python

A [prova hospedada da publicação](https://github.com/informach/sistema-zero/actions/runs/52869318456) mediu 109,3 s para o projeto correto e 113,8 s para o incorreto. Em [staging](https://github.com/informach/sistema-zero/actions/runs/52866927374), a rodada registrou 132,8 s e 133,4 s. O relógio abrange a chamada a `PythonProjectCheckerService.grade`, inclusive a liberação das sessões. A medição não descreve o botão Rodar, os quadros por segundo de um jogo nem a espera de um aluno autenticado.

## Comparação de desenvolvimento em 31/12/2026

O teste usou o código do Members na máquina de desenvolvimento, primeiro na base `43d088c5c8` e depois com a otimização do coordenador. Nos dois casos, usou o mesmo executor hospedado de staging. Um projeto sintético de soma correta e outro de subtração imitam a troca de nomes de módulo e função da prova de publicação. A identidade e a permissão são sintéticas. Os serviços de compilação, curadoria e execução são reais. Não houve escrita de progresso nem leitura de dados de alunos.

| Medida por verificação | Correto antes | Correto depois | Incorreto antes | Incorreto depois |
|---|---:|---:|---:|---:|
| Avaliação completa | 126,43 s | 100,03 s | 120,95 s | 94,03 s |
| Análise das fontes | 35,96 s | 29,61 s | 27,80 s | 22,27 s |
| Curadorias do SDK, descontada a sobreposição | 34,73 s | 23,49 s | 31,14 s | 22,45 s |
| Consultas a comprovantes | 132 | 113 | 132 | 113 |
| Execução remota da missão | 21,25 s | 22,53 s | 28,38 s | 24,17 s |
| Resultado | Aceito | Aceito | Recusado | Recusado |

As durações por etapa vão até os cabeçalhos HTTP. O total inclui também os corpos, os envios, as admissões, as verificações e a limpeza. As quatro verificações encerraram seus executores sem erro de limpeza. Há uma amostra por caso e versão. A variação da análise das fontes ocorreu com o mesmo executor remoto e não pode ser atribuída à alteração do Worker.

## O que verificar na próxima publicação

1. Na prova hospedada, conferir os dois resultados e o encerramento. Em `outcomes[].untilHeaders`, `calls` conta as chamadas e `wallMs` conta a união dos intervalos de espera em cada etapa. A prova só registra categorias fixas. Em falha do avaliador, procurar `[hosted-timings]`.
2. As primeiras duas curadorias independentes podem começar juntas se o conjunto de sessões estiver vazio e os pedidos verificados forem distintos. O modelo inicial e a solução idênticos continuam usando uma única sessão. Cada verificação consulta novamente a fonte e cada sessão distinta. A descoberta de novas importações e a substituição de sessões permanecem sequenciais.
3. O compilador privado passa a copiar até três arquivos imutáveis por lote, com até 16 MiB somados. Um arquivo maior vai sozinho. O manifesto de staging medido tinha 114 arquivos lógicos em 38 lotes. Os arquivos privados continuam em ordem. Validar a mudança no executor publicado por meio do fluxo de qualificação da imagem, com atenção a erros de transferência, cancelamento, duração de `sourceAnalysis` e descarte dos contêineres.
4. Comparar várias rodadas no mesmo ambiente e separar inicializações a frio de repetições. Manter os limites de tempo e as verificações de segurança. Registrar falhas junto com os tempos das verificações concluídas.

## Testes de regressão

A suíte local focada passou em 213 testes. Ela inclui a recusa do projeto incorreto, o limite de transferências, o descarte após falha, o compartilhamento de uma sessão apenas para pedidos idênticos, a renovação dos comprovantes e a contagem de chamadas simultâneas. Para reproduzir os testes diretamente relacionados às mudanças, execute na raiz do repositório.

```powershell
bun --no-env-file test packages/members/tests/unit/python-objective-source-analysis.test.ts packages/members/tests/unit/python-project-checker.test.ts
bun --no-env-file test --cwd packages/studio-runtime tests/python-inspection.test.ts tests/python-source-isolation.test.ts tests/hosted-python-timings.test.ts
```

Os testes nativos `python-source-job.test.ts` e `python-sdk-job.test.ts` exigem o [workflow do serviço Python](../../.github/workflows/objectives-python-source-service.yml). As duas execuções locais pararam na verificação do ambiente. A prova com o executor novo e o aceite desses dois testes na CI seguem pendentes.
