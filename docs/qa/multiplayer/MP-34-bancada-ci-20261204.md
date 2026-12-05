# MP-34: servidor próprio da bancada no CI

Em 04/12/2026, o CI normal do c9c4fad8a encontrou uma falha de integração da prova de documento Classic. A configuração normal do Playwright descobre o spec, mas usa o servidor do playground. As URLs relativas da bancada recebiam o HTML do playground, inclusive na consulta que esperava JSON.

A bancada agora abre seu próprio servidor HTTP numa porta disponível. O spec obtém os documentos pelo mesmo construtor Bun, com o kernel real, usando a origem efetivamente aberta. Todas as consultas usam essa origem. O servidor fecha ao terminar a bateria. A configuração dedicada não abre outro servidor. Não houve exclusão de teste, aumento de prazo nem alteração de produto.

Provas sobre os três arquivos finais, comparados por blob antes do commit:

- [Falha original no CI normal](https://github.com/informach/sistema-zero/actions/runs/47416612022/job/145336808182): documento errado e resposta HTML no lugar de JSON.
- [Qualificação 71f56c129](https://github.com/informach/sistema-zero/actions/runs/47429070889): dois testes pela configuração normal, com o playground real também aberto, passaram no Chromium em 27,1 s.
- Pela configuração dedicada, os seis casos passaram em Chromium, Firefox e WebKit em 13,5 s.
- O typecheck completo do Estúdio e o Biome passaram nessa mesma qualificação.

O job de diagnóstico SQL dessa execução falhou deliberadamente ao reproduzir cinco falhas anteriores do Members. A execução inteira, portanto, não está verde. As correções de SQL têm revisão e provas separadas.

Esta entrega fecha somente a integração da bancada de empacotamento com o CI. As MP-30 a MP-38 continuam abertas. A prova de quatro participações conectadas pela fábrica da prévia montada continua pendente. Nenhum deploy ou banco compartilhado foi utilizado.
