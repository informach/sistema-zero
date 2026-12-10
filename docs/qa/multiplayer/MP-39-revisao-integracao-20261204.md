# MP-39: revisão da integração local em 04/12/2026

A parte local foi conferida na base da frente principal `bc07e4767`, na branch `review/multiplayer-turtle-mp39-integracao-20261204`. Foram incorporados os 12 commits únicos da entrega até `54489218c`. O décimo terceiro já estava na base, com o mesmo patch. A branch e a worktree originais foram preservadas.

**A MP-39 continua aberta.** Esta revisão aceita o componente local corrigido, sem liberar a extensão para crianças nem publicar um runtime.

## Achados e correções

| Achado | Prova anterior | Correção |
| --- | --- | --- |
| Descarte avisava antes de revogar a ponte. Um observador que descartasse novamente recebia dois avisos; uma chamada sem proteção podia recursar. | O teste novo esperava um aviso e recebia dois. | Revogar antes de chamar os observadores. |
| A inspeção copiava a lista, mas entregava as mesmas tuplas dos pontos. Quem consultava podia alterar o desenho interno. | Alterar a cópia de `[10,20]` fazia a inspeção seguinte devolver `[999,20]`. | Copiar também cada ponto. |
| Nomes de tartarugas próximas se sobrepunham, como relatado na entrega. | O teste com quatro nomes juntos encontrava caixas sobrepostas. | Dispor os nomes em linhas sem colisão, por ordem estável de id, com fundo de contraste. |

Cada teste novo foi executado antes da correção e falhou pelo motivo registrado. Depois, passou com a correção. A captura real do Chromium foi inspecionada: os nomes dos jogadores 1 e 2 ficam em linhas distintas.

## Verificação da integração

[Rodada isolada 47298232274](https://github.com/informach/sistema-zero/actions/runs/47298232274), SHA congelado `ea3e99b5158f1324316fdfde4625b6f3d6cbda89`:

- 180 testes em 19 arquivos, um processo por arquivo, sem falhas: 104 do Turtle/canal/Python/ciclos e 76 do simulador compartilhado, incluindo as novas confirmações completas do Worker.
- Tipos completos do Estúdio e de multiplayer-client: saída zero.
- As seis conferências oficiais de arquivos gerados: saída zero, sem regeneração necessária.
- Chromium com Pyodide real: quatro casos passaram em 1,4 minuto, incluindo os cem ciclos e acessibilidade dos dois temas.
- Cem ciclos no Bun: heap caiu 9,79 MiB, RSS caiu 4,36 MiB; cinco instâncias do kernel, oito réplicas e um ouvinte por tela no fim.
- Cem ciclos no Chromium: heap de 16.408.612 para 19.701.584 bytes; nenhum quadro retido após encerrar.

O kernel foi recebido de uma qualificação reproduzível já concluída e novamente conferido contra fontes, hash e compatibility.lock nesta árvore. Não foi recompilado localmente nesta revisão. Os arquivos corrigidos foram comparados byte a byte, normalizando apenas CRLF/LF, com os do SHA qualificado.

A tentativa local de tipos do escopo foi interrompida ao crescer além da memória disponível. Ela não conta como aprovação. A prova válida dos tipos é a rodada completa do CI acima.

Evidências próprias desta revisão: `MP-39-integracao-pixels-20261204.json`, `MP-39-integracao-ciclos-20261204.json` e capturas claro/escuro com o mesmo prefixo. As evidências da outra sessão foram preservadas.

## O que ainda falta

- Registro no runner comum com cenários Turtle reais e substituição, no mesmo passo, das negativas que hoje usam esse motor como não registrado.
- MP-22: módulo `sz`, liberação explícita e ponte do interpretador. A bancada não substitui o editor integrado.
- SDK, prévias reais, servidor, direitos, reconexão, publicação e runtime Python novo; execução nativa pertence à MP-49.
- Firefox e WebKit e o gate permanente do navegador. Esta rodada isolada não altera o CI de produto.
- Revisar os dois relatos do kernel com provas específicas: geração após criação recusada e repetição de resultado após o fim. Não houve alteração de semântica do kernel nesta revisão.
- O orçamento de 32 pontos é da fixture de regras, não um novo limite do protocolo de apresentação.

Nenhum banco compartilhado, staging ou produção foi acessado; não houve deploy nem ativação comercial.
