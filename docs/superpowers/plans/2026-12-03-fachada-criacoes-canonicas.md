# Fachada canônica das criações — fechamento U2

Recorte da coordenação na P1-02, ainda sem aceite da etapa. Reutilizar o SQL de
criações existente; exigir `LearningCreationContext` nominal na fachada canônica,
conferir a geração Auth original em cada transação e conservar o latch até o
resultado. A fachada antiga de classificação permanece separada, sem fallback.

- [ ] Trocar a entrada canônica JSON pelo contexto nominal, sem duplicar o motor.
- [ ] Qualificar a âncora imutável antes de cada leitura/escrita, na ordem de locks existente.
- [ ] Preservar ferramentas, paletas, Estúdio, paginação e recuperação de obras.
- [ ] Integrar chaves exatas e proteção de promoção/retirada nos escritores.
- [ ] Conservar o orçamento antes de cada SQL e através de R2/confirmar.
- [ ] Provar namespace igual, origem A diferente de B, geração divergente e rollback.
- [ ] Integrar licença V1 real e classificação/cópia de bytes antes do corte único.

Este bloco não liga DI ou fonte canônica enquanto os gates de arquivos e licença
não estiverem concluídos. Testes SQL usam banco descartável e fontes sintéticas
declaradas; o aceite de identidade exige também os produtores Auth reais.
