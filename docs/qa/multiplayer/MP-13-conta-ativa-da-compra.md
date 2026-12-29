# MP-13: conta ativa da compra

Parte do checkpoint 4 da recepção, em 01/12/2026. A consulta interna existente de Auth agora informa explicitamente `status` e responde `private, no-store`, conservando os demais campos. Existência, senha definida e atividade são conceitos diferentes; a consulta não filtra ou reinterpreta estados.

O adaptador financeiro de Members usa essa mesma rota e o token existente, com um único UUID, corpo limitado a 4 KiB, timeout finito, sem redirecionamento ou cache. Somente o status explícito `active` para o UUID solicitado retorna true. Conta ausente/inativa retorna false; status omitido, conta trocada, duplicação, formato inválido e falha de transporte retornam indisponibilidade. Cancelamento encerra até fetch não cooperativo e descarta sua resposta tardia. Nenhuma conta é criada por esse adaptador.

Revisão: 343 testes Auth e dos dois adaptadores de identidade passaram, 99 ignorados pelas condições existentes, zero falhas, 18.237 verificações em 44 arquivos. Os tipos completos de Auth e Members passaram; Biome conferiu os cinco arquivos TypeScript. Testes reais de HTTP em Auth cobrem os quatro estados e preservação de identidade sem segredos; seis testes do adaptador cobrem transporte, titularidade, skew, estados e cancelamento. A primeira tentativa de testar o descarte tardio aguardava um número arbitrário de microtasks; foi substituída pela espera do próprio cancelamento observado.

O adaptador ainda não está composto na concessão. A conferência financeira posterior a Auth, a derivação do contrato de entrega e sua aplicação atômica continuam nos checkpoints seguintes. Nenhum serviço publicado.
