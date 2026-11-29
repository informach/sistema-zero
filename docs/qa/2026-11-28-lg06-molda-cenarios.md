# LG06 — aceite do Molda Cenários e Python

Estado: **em andamento**. A aprovação técnica da candidata não equivale à abertura em produção. Builds, geração, typecheck, testes e operadores de execução foram executados exclusivamente no GitHub Actions. Local: edição, Git, consultas de configuração, transferência de artefatos e aceite leve das interfaces publicadas.

## Regra de acesso

Cenários aberto a quem já tem acesso ao Molda, com produto e faixas da Jornada conferidos pelo servidor. Sem piloto por lista. Acervo, espaço e campos de autoria/publicação do Arquipélago Vagalume exclusivos da equipe. Acesso ao Molda não concede produtos ou cursos Python. Regiões faz parte desta entrega; prévia isolada e Arquipélago V2 continuam em LG07/LG10.

## Fonte e preservação

- Candidata: `8735519b4c1469d22d6b4be393ce72f2488821a9`. [CI 13/13, tentativa 1](https://github.com/informach/sistema-zero/actions/runs/46203330050); [plano Railway aprovado](https://github.com/informach/sistema-zero/actions/runs/46203330053).
- [PR 302](https://github.com/informach/sistema-zero/pull/302), main `7fe1073a8f918782aa55369b885a5bfe5d4441fe`; árvore idêntica à candidata.
- Campanhas de `5400ea1d105390390a376444c2aecf9adc7ffa99`: 121/121 arquivos idênticos. Funnel e Referrals fora da onda LG06 de produção.
- Staging integrada preserva moderação e entregas de família/instituições até `ff10423cd`. Serviço Instituições independente preservado, sem redeploy LG06. [CI bloqueado por tipos, testes aprovados](https://github.com/informach/sistema-zero/actions/runs/46213048402), fonte `2ff66c8faa77ff58ff241c2828880d1677a12e2b`.
- [Preparação de código de produção](https://github.com/informach/sistema-zero/actions/runs/46213194827) aprovada: sete fontes exatas, saudáveis, predecessores retirados e Jornada v4 preservada, com modo desligado/regiões false e seletores anteriores. Antecipação somente das imagens já qualificadas; abertura funcional exige aceite da staging.

## Provas funcionais

| Percurso | Evidência |
| --- | --- |
| Produto/Jornada, propriedade, conta alheia, suporte e restrição do Arquipélago | [46195427017](https://github.com/informach/sistema-zero/actions/runs/46195427017), job scenarios aprovado |
| Compilador/importador reais, dados autorais e preservação de projeto/transporte/exports | Mesmo job scenarios |
| Cena completa JS Three, textura PNG real, objetos, relevo, água, caminhos, colisões, propriedades e regiões | [46202254178](https://github.com/informach/sistema-zero/actions/runs/46202254178), navegador real; três ciclos com descarte |
| Mesmo pacote no Python Raylib 3D Classic/Pro, módulo próprio preservado e regiões | Mesmo workflow; dois projetos do importador real na distribuição Linux exata |
| Pinta 2D/Phaser e publicação JS | [46197154019](https://github.com/informach/sistema-zero/actions/runs/46197154019), 32/32 |
| Python Pygame-ce, PGZero e Pinta regional | 46195427017, jobs correspondentes aprovados |
| Python Raylib 2D/3D e contraprovas de posição, forma, cor e dimensões | [46197517518](https://github.com/informach/sistema-zero/actions/runs/46197517518), 28/28, zero skip/flaky |
| 95 recibos visuais, cobertura dos blocos e metadados/export dos kits | Gallery 46195427017; [46203592670](https://github.com/informach/sistema-zero/actions/runs/46203592670) aprovou o passo oficial completo |
| Memória de mundos esparsos Pinta | [46201859064](https://github.com/informach/sistema-zero/actions/runs/46201859064), quatro repetições e suíte 3.024 aprovados/18 skip; mesmos tetos de 8 MiB/2 MiB, alocação de 12 MiB detectada |
| Fixture Kids de avisos de moderação, sem alterar produto | [46211350653](https://github.com/informach/sistema-zero/actions/runs/46211350653), erro original reproduzido; boundary 8/8 e Kids 1.792/1.792 |
| Planos/operações de aceite sem execução remota | [46206376237](https://github.com/informach/sistema-zero/actions/runs/46206376237), Node 24.22.0, preflight canônico nos dois ambientes |

Nenhum PNG/áudio de referência foi reescrito. O comparador Raylib segue a política nativa preexistente (canal 48 e até 0,5%); contraprovas confirmaram recusa das alterações visuais. A prova JS não promete equivalência de shaders entre engines ou desempenho de mundos de 2 km em aparelhos não medidos.

## Distribuição e ativação

Distribuição Linux `6c99885a25325e5abf19af70d46fbee7d91bc8fbc5904791376c987a846a9d31`, release `2026-11-28-cenarios-1`, manifesto `cd2b449386dfcc7975b29faac0a378f8ce8c4daf222ce02e6de334e721a4a07e`. Uma release ativa para novas criações em cada ambiente; anteriores somente para compatibilidade de projetos existentes.

[Upload 46200084480](https://github.com/informach/sistema-zero/actions/runs/46200084480) aprovado: 129 arquivos + marcador + catálogo, 131 objetos por ambiente, 26.482.116 bytes por distribuição, hashes/tamanhos nativos conferidos. Nenhuma ativação implícita no upload. Credencial temporária removida e ausência conferida.

| Ambiente | Política Members prevista | Catálogo Worker previsto | Situação |
| --- | --- | --- | --- |
| Staging | `293ffdef232ef5f3239d5ccf1ec918e79c386cd42ffbf181651d034ffc6e14ec` | `791b5c533b7722660ef08566beb1966050fe31ed2270f258b5bdf25701738463` | Ativação e aceite público pendentes |
| Produção | `1d2224e29fd44e80811c276ba597807017b43b3541d8763a74808719e839c38d` | `c961f52cc4f1930156871b9f52506f18f297af2360c5e698ae09159e9f97d1f5` | Código publicado e saudável; ativação e aceite público pendentes |

## Aceite publicado e limpeza

- Staging antes da nova onda: criar/editar/salvar revisão 1 e reabrir em contexto sem armazenamento local aprovados; documento idêntico. IDs e backup privados em `.cache/lg06/private-acceptance/`.
- Pendente: reconferir essa cena após a onda, usar os endpoints publicados, conferir catálogo novo e uma única opção de autoria ativa; depois limpar somente a cena/mundo próprios de QA, preservando conteúdo preexistente.
- Pendente: aceite público canônico separado para staging/produção, incluindo entrega por hash/MIME/gzip/HEAD/304/CSP, três casos de execução (inspeção, erro de sintaxe e entrada Turtle/PNG) e limpeza lógica confirmada. Não alegar descarte físico não observado.
- Pendente: produção fonte/saúde, predecessores retirados, modo aberto/regiões true, políticas/hosts/Worker alinhados e restrições da equipe.

Não foram criados posts de QA, enviados recados ou alterados cursos/progresso. A conclusão será registrada somente após os pendentes de ativação, aceite e limpeza.


**2026-11-29 03:06 UTC — tipos bloquearam a staging:** `46213048402` terminou em 12/13, sem job de deploy. Todas as suítes passaram; o typecheck encontrou incompatibilidades das entregas integradas de habilidades, moderação, uso de tempo e Instituições. Correção isolada: enum de habilidades a partir da lista canônica (sem inferir `never[]`), fixture de moderação derivado da porta real, tuplas/índices/headers tipados, linhas SQL comparadas como valores, quiz completo tipado pelo esquema e validação real do quiz importado. O caso intencionalmente inválido de habilidades continua negativo e explícito. Nenhuma regra de acesso, asserção ou deadline removida. Conferir tipos dos seis pacotes afetados, HTTP/fixtures e SQL descartável no GitHub antes da próxima rodada oficial. Produção continua saudável, com catálogo anterior e Cenários fechado.


**2026-11-29 03:14 UTC — correções de tipos aprovadas:** workflow `46218849492`, fonte da prova `9a0109f62`, correção `ec352fada`. Tipos dos seis pacotes aprovados; 177 testes aprovados, zero falhas, incluindo HTTP e PostgreSQL real de Members (107) e Instituições (11). Biome conferiu os nove arquivos sem modificações; seus SHA-256 são idênticos aos efetivamente executados no runner. Retomar o CI oficial dos 16 serviços com esses contratos corrigidos. Nenhuma implantação ou ativação feita pela prova.
