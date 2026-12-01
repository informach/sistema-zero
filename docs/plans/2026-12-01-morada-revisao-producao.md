# Morada e troféus — revisão para produção

Pedido: integrar o editor do quarto, completar os arquivos privados no R2 e publicar os ajustes do quarto sem promover o mundo Arquipélago V2.

- [x] Catálogo de `claude/morada-trofeus`, commit `2ef1fcd8857938b4a82e75e32626a77a91fc72fb`, reproduzido no GitHub com a arte `3b870ed773f71399ddcf5796cb588453f18a47bb`.
- [x] SHA-256 do catálogo idêntico: `ce7fa06ccdd919addd692a1b288fb654504251c5782f7a9b51e6a3f873c0c63d`.
- [x] Workflow [46705622416](https://github.com/informach/sistema-zero/actions/runs/46705622416): 6.693 arquivos conferidos em cada bucket privado; 10 novos em cada um; novos bytes confirmados por leitura e hash. Nenhuma chave existente sobrescrita.
- [x] Vitrine vazia integrada à `main` de artes-3d pelo [PR 1](https://github.com/informach/artes-3d/pull/1), merge `3f9f28ce47ad8220c1f233e22b8c01e6605fac54`.
- [x] Chave SSH temporária, dois secrets do envio e cópia privada local revogados/removidos após o envio.
- [x] Review identificou quatro tipos de troféu com cópias já guardadas nas casas de produção. A candidata preserva essas instâncias ao ler, mover e salvar; a API recusa novas cópias comparando suas identidades com a revisão persistida.
- [x] Primeira prova remota de regras: 155 testes, zero falhas. A checagem de tipos identificou a dependência do novo renderizador compartilhado `avatar-quarto/morada/editor`; ele foi incorporado à candidata junto com seus testes.
- [ ] Concluir tipos, testes ampliados e prova no navegador com os modelos privados reais, exclusivamente em workflows do GitHub.
- [ ] Conciliar a staging com o código de produção, preservando Famílias/Escolas e a linhagem de migrations da staging; integrar o quarto após a disponibilidade comprovada no R2.
- [ ] Aprovar CI completo e plano canônico, promover para produção e conferir leitura, escrita e continuidade das casas.

Não há deploy desta candidata até este checkpoint. A limpeza de cenas sem manifesto continua no plano `2026-12-01-limpeza-de-cenas.md`.
