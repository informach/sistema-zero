# Kids e Família • Verificação de navegação em staging

20 de dezembro de 2026 • [Deploy do PR 595](https://github.com/informach/sistema-zero/actions/runs/50642254786) • Chromium com contas fictícias autenticadas

Foram 50 aberturas no Kids e 82 no Família. Todas apresentaram conteúdo com HTTP 200 e sem transbordamento horizontal do documento ou tela de falha detectada. A lista exclui a área interna de medição de mundos. O teste cobre a chegada à página. A resposta inicial não comprova todas as operações que o usuário pode fazer nela.

## Primeira abertura

Medições em contextos separados, sem reaproveitar cache e sem o teste de estresse local. Cada valor é o tempo até o evento de carga do documento. O primeiro conteúdo pode surgir antes ou depois desse evento. O tempo de interação com o editor 3D precisa de medição própria.

| Aplicativo | Tela | Largura | Aberturas | Carga mínima | Carga máxima | Primeiro conteúdo na mais lenta |
| --- | --- | --- | --- | --- | --- | --- |
| Família | /estudio | 360 | 2 | 1,17 s | 3,21 s | 1,23 s |
| Família | /estudio | 1366 | 2 | 3,17 s | 3,27 s | 1,20 s |
| Família | /quarto | 360 | 2 | 2,17 s | 2,25 s | 1,03 s |
| Família | /quarto | 1366 | 2 | 1,92 s | 1,95 s | 0,90 s |
| Kids | /estudio | 360 | 4 | 2,49 s | 3,05 s | 1,04 s |
| Kids | /estudio | 1366 | 4 | 2,50 s | 5,26 s | 1,24 s |
| Kids | /quarto | 360 | 4 | 2,22 s | 5,56 s | 4,44 s |
| Kids | /quarto | 1366 | 4 | 2,05 s | 6,10 s | 1,48 s |

Em uma abertura de 5,56 s do Quarto do Kids, o pacote de JavaScript com o catálogo de modelos da Morada chegou em 5,53 s. Foram 572 KB transferidos e 3,40 MB descomprimidos. Outros arquivos chegaram quase ao mesmo tempo. Há variação de rede e a amostra não permite atribuir toda a demora ao catálogo.

## Navegação na mesma sessão

A tabela registra uma passagem por endereço e largura, com cache compartilhado por aplicativo. Os tempos incluem a rede de testes. As observações de HTTP 404 e 422 são de requisições secundárias registradas durante a passagem. Uma chamada iniciada na tela anterior pode terminar após a troca de página. O fluxo de assinatura usou conta já assinante. Não houve compra nem envio de mensagens nesta verificação.

| Aplicativo | Endereço inicial | 360 px | 1.366 px | Destino ou observação |
| --- | --- | --- | --- | --- |
| Kids | / | 1,53 s | 1,00 s | OK |
| Kids | /atividades | 0,98 s | 0,92 s | OK |
| Kids | /bibliotecas | 1,27 s | 0,91 s | /trilhas |
| Kids | /certificados | 1,05 s | 0,91 s | OK |
| Kids | /clube-dos-criadores | 1,42 s | 1,11 s | OK |
| Kids | /como-fazer | 1,14 s | 0,88 s | OK |
| Kids | /comunidade | 0,91 s | 0,95 s | OK |
| Kids | /comunidade/turma | 1,14 s | 0,94 s | OK |
| Kids | /criar | 1,11 s | 0,89 s | OK |
| Kids | /cursos | 1,14 s | 0,91 s | /trilhas |
| Kids | /estudio | 3,17 s | 1,15 s | OK |
| Kids | /maestrias | 0,90 s | 0,92 s | /trilhas |
| Kids | /meu-avatar | 2,39 s | 0,97 s | OK |
| Kids | /molda | 1,37 s | 1,19 s | HTTP 404 em download do Pinta |
| Kids | /molda/cenarios | 1,91 s | 1,69 s | OK |
| Kids | /mural-dos-criadores | 1,23 s | 1,58 s | OK |
| Kids | /oficinas | 1,43 s | 0,91 s | OK |
| Kids | /pensa | 0,98 s | 1,89 s | OK |
| Kids | /perfil | 0,93 s | 2,51 s | OK |
| Kids | /pinta | 2,66 s | 1,42 s | HTTP 404 em download do Pinta |
| Kids | /quarto | 1,39 s | 1,55 s | OK |
| Kids | /ranking | 1,26 s | 0,97 s | OK |
| Kids | /recados | 0,92 s | 0,88 s | OK |
| Kids | /trilhas | 1,58 s | 1,14 s | OK |
| Kids | /trilhas/desafio | 1,01 s | 0,93 s | /trilhas |
| Família | / | 1,28 s | 1,18 s | OK |
| Família | /ajuda | 2,21 s | 0,78 s | OK |
| Família | /aprender | 0,83 s | 0,75 s | OK |
| Família | /aprender/bibliotecas | 2,48 s | 0,96 s | OK |
| Família | /aprender/bibliotecas/experimentar | 2,09 s | 0,81 s | OK |
| Família | /aprender/certificados | 0,81 s | 0,83 s | OK |
| Família | /como-fazer | 0,91 s | 0,77 s | OK |
| Família | /comunidade | 0,86 s | 0,74 s | OK |
| Família | /comunidade/mural | 1,07 s | 0,77 s | OK |
| Família | /conta | 0,82 s | 0,78 s | OK |
| Família | /conta/assinar | 1,05 s | 0,69 s | HTTP 422 em cotação |
| Família | /conta/biblioteca | 0,81 s | 0,80 s | HTTP 422 em cotação |
| Família | /conta/compras | 1,24 s | 0,94 s | OK |
| Família | /conta/oficina | 0,84 s | 0,76 s | OK |
| Família | /convite/oficina | 1,08 s | 1,14 s | OK |
| Família | /criar | 0,87 s | 0,79 s | OK |
| Família | /desafios | 1,10 s | 0,74 s | /comunidade/tema-do-mes |
| Família | /estudio | 1,68 s | 0,58 s | OK |
| Família | /mais | 0,78 s | 0,75 s | OK |
| Família | /meu-avatar | 0,75 s | 0,54 s | OK |
| Família | /minha-familia | 0,76 s | 0,74 s | OK |
| Família | /minha-familia/acompanhamento | 0,84 s | 0,79 s | /minha-familia/crianca/0d692dfe-cac9-44a8-945c-0a14d455dd07 |
| Família | /minha-familia/confirmar | 0,77 s | 0,76 s | OK |
| Família | /minha-familia/criancas | 0,93 s | 0,73 s | OK |
| Família | /minha-familia/criancas/nova | 0,82 s | 0,73 s | OK |
| Família | /minha-familia/duplas | 1,66 s | 0,97 s | /minha-familia/fazer-junto |
| Família | /minha-familia/nova-crianca | 1,07 s | 0,78 s | /minha-familia/criancas/nova |
| Família | /minha-familia/oficinas | 1,39 s | 1,19 s | /minha-familia/fazer-junto |
| Família | /minha-familia/recados | 1,14 s | 0,75 s | /recados |
| Família | /minha-familia/responsaveis | 0,76 s | 0,77 s | OK |
| Família | /minha-familia/responsaveis/convite | 0,79 s | 0,77 s | OK |
| Família | /molda | 1,17 s | 0,51 s | HTTP 404 em download do Pinta |
| Família | /molda/cenarios | 0,84 s | 0,55 s | OK |
| Família | /oficinas | 1,07 s | 0,79 s | /aprender/oficinas, HTTP 404 em download do Pinta |
| Família | /pacote | 0,83 s | 0,77 s | OK |
| Família | /pensa | 0,82 s | 0,55 s | OK |
| Família | /pinta | 0,88 s | 0,49 s | HTTP 404 em download do Pinta |
| Família | /progresso | 1,12 s | 0,78 s | /aprender/percurso, HTTP 404 em download do Pinta |
| Família | /quarto | 1,04 s | 0,76 s | OK |
| Família | /ranking | 0,79 s | 0,95 s | OK |
| Família | /recados | 0,75 s | 0,80 s | OK |

[Histórico das verificações no repositório](https://github.com/informach/sistema-zero/blob/staging/docs/qa/2026-12-20-catalogos-kids-familia.md)
