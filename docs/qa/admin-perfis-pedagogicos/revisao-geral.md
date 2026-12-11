# Revisão geral — Admin e Escola por perfis pedagógicos

Revisão de 11/12/2026, após os seis lotes. Preservada a identidade visual existente dos dois aplicativos e das quatro ferramentas.

## Integração das frentes

Incorporada a staging até `1ffdd2a3a9045bcfdaf48b1188849e4a8608a69f`, incluindo o novo acervo das primeiras faixas, mural, comentários, anotações da aula e registro de exportações. As migrations desta frente ainda não publicadas foram regeneradas após as migrations oficiais 0321/0322/0323: Members `0324_admin_pedagogical_profiles` reúne política, observações, eventos e metadados pendentes do Pinta; `0325_pedagogical_history_immutability` mantém as duas proteções contra UPDATE. Os números anteriores nos relatórios dos lotes descrevem os checkpoints locais, não migrations que devam ser aplicadas. Institutions conserva 0040–0043. A exclusão infantil passa a `members-learner-v10`, reunindo as duas frentes; recibos históricos continuam reconhecidos.

## Achados corrigidos

- Imagem implantável: incluído o comando do backfill factual do Pensa na lista explícita do Dockerfile; ele não roda no build nem no startup.
- CSS do Admin: imports das ferramentas precedem os `@source`; lint completo passou sem mudar os tokens.
- Precisão temporal: a comparação de snapshots usa PostgreSQL e UTC6. Um snapshot um microssegundo posterior ao evento permanece desconhecido. A falha foi reproduzida antes da correção; a suíte do Pensa passou depois dela. A data original do snapshot é preservada com sua precisão.
- Tipos do mural recebidos da staging: conservar o objeto refinado em uma constante permite decorar o primeiro comentário sem perder a validação estrutural. Mantida a redação de nomes, links e avatares. Os 29 testes do módulo passaram.
- Os seletores dos probes do Pensa foram atualizados para o rótulo real da Faísca, “Guardar uma ideia”, introduzido pela outra frente. A edição segue restrita à memória da prévia.

## Evidências após a integração

- 142 testes após a última conciliação das migrations: protocolos, novos desenhos da aula e cobertura de exclusão/junção; zero falhas.
- 154 testes de protocolo, progresso da equipe, exclusão e cobertura de junção; zero falhas.
- 10 testes das fábricas e critérios nativos: os sete formatos vazios do Pinta permanecem sem conteúdo criado; pintura por índice, Molda e código do Estúdio também verificados.
- 10 testes PostgreSQL do Pensa, incluindo a regressão UTC6; zero falhas.
- 11 cenários PostgreSQL de indicadores canônicos e proteção de pequenos grupos; zero falhas.
- 75 testes PostgreSQL da Escola: 859 asserções, isolamento, autoridade e agregação; zero falhas.
- 82 testes de contratos, autorização, BFFs, apoios e gateway; zero falhas.
- Chromium: 28 combinações ferramenta × faixa, zero erros de página e zero chamadas `/api/`. Interações confirmaram edição temporária do Pensa, renderização nativa do Molda e troca para extensão avançada no Estúdio.
- Indicadores Admin e Escola em 390/1440 px: filtros completos, objetivo/conteúdo, recuperação de erro e teclado, sem erros ou rolagem horizontal.

Os relatórios de cada lote detalham as verificações anteriores. Os probes de interface locais usam dados controlados e não substituem autenticação real em staging. A contagem de uso não constitui evidência de domínio; a faixa atual não reclassifica fatos históricos; ausências permanecem desconhecidas. O piso de dez pessoas e a supressão complementar são aplicados no serviço e validados no contrato de saída.

## Entrega operacional

Código integrado à staging local e remota em `4352daa67950f0807c467fe005f2d5ad80107114`. CI: https://github.com/informach/sistema-zero/actions/runs/48841811326 (aguardava a execução anterior na integração). O registro final deve considerar os commits posteriores de revisão.

Tipos após integração, CI completo, implantação, backfill factual do Pensa e conferência autenticada: em execução. Registrar os resultados e o SHA verificado antes de encerrar a entrega.
