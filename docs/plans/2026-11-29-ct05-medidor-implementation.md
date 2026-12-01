# CT05 — plano de implementação

**Objetivo:** corrigir o medidor existente conforme [desenho](2026-11-29-ct05-medidor-design.md), sem liberar conteúdo ou alterar o runtime Python.

**Execução:** seguir executing-plans na sessão atual. Builds, testes, formatação automática e checagens de tipos somente no GitHub. Estação local apenas edição, Git e recibos leves.

- [x] Criar regressão no código serializado de mundoGrande.test.ts para solo presente somente em uniforms compilados. No runner, substituir mundoGrande.ts pela fonte publicada f45209fca e confirmar falha por esperado10924/recebido0.
- [x] Implementar texturas.ts, integrar como ajudante serializada de mundoGrande.ts e testar handle compartilhado, tipos, cubos, mipmaps, sombras e cobertura incompleta em texturas.test.ts. Chaves explícitas das ajudantes devem resistir à minificação.
- [x] Acrescentar cobertura opcional de leitura em member-shell/src/lib/world-measurement.ts e sua validação em routes/studio-world-measurement.ts. Contraprovar em tests/studio-world-measurement.test.ts que recibo anterior, subtotal ou cobertura contraditória não aprova o orçamento.
- [x] Executar .github/workflows/ct05-qualification.yml: RED/GREEN, Biome das fontes alteradas com patch como artefato e typechecks de Studio/MemberShell no runner. Não alegar sucesso antes de ler as conclusões.
- [ ] Qualificar no navegador remoto o mesmo mundo atual e a contagem canônica; preservar limites da LG09. Integrar por PR, CI obrigatório e promover no workflow canônico; verificar fonte/fluxo publicado e atualizar o plano central.


Evidência intermediária: a fonte4c3218888 passou os14casos do medidor, incluindo módulo minificado, e10casos de recibo/autorização/aceite, com zero falhas; os typechecks de Studio e MemberShell passaram no GitHub46319844011. O workflow falhou porque o Biome alterou a formatação das sete fontes; o patch do runner foi aplicado sem mudança funcional. Ainda exige nova rodada verde, artefato regenerado/prova no navegador, PR/CI e produção. A prova remota do artefato reaproveita somente o projeto antigo8049fdc... após hash/tamanho exatos, retira sua única cauda de medição e invoca o gerador canônico, preservando os hashes dos materiais. Não há publicação nessa etapa.


Qualificação completa 46320666839 (fonte c8b46c39b): 24 testes, dois typechecks, formatação e navegador reais no GitHub, todos verdes. Artefato novo fe7d6802324ebf0ce6e929951434d0df1664f8d9cc924e1cb2cc4b18bb409a88, 13.745.468 bytes; materiais preservados, hash 8a41b0ec460c4063da840274c29184ad8f2a5b0686012e30b6fa6a6c92afc079. Cobertura 4/4, 83.888.132 bytes lógicos ao final. O patch gerado do manifesto foi aplicado; o script de prova agora usa o insumo antigo pinado e confere a reprodução do manifesto já versionado. Ainda faltam PR/CI, entrega dos objetos/configuração e produção.
