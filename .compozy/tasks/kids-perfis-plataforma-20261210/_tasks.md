# Lotes

1. Contexto privado e preferências persistidas (implementado e revisado; Core/Members tipos e SQL aprovados)
2. Início com fontes completas e estados reais (implementado, review3/3 resolvidos; testes dirigidos aprovados)
3. Aprender e trilhas com mapa/lista (implementado, review independente sem novos achados; testes dirigidos aprovados)
4. Páginas internas, apoios e avisos por faixa (implementado, review1/1 resolvido; testes dirigidos aprovados)
5. Integração dos commits publicados dos editores e contratos de acervo (implementado, reviews004/005 resolvidos, SQL/Core e tiposMembers aprovados)
6. Realizador na autoria e restrições SQL (implementado; review independente sem novos achados; testes Core/Admin/Members, SQL e tipos aprovados)
7. Mural/Clube únicos com filtro atual por faixa, participação mediada e portfólio vitalício (implementado, reviews006/007 resolvidos, SQL e testes dirigidos aprovados)
8. Ranking existente em todas as faixas, controles dos pais e separação adulto/menor (implementado; review0083/3 resolvidos; SQL, UI e tipos aprovados)
9. Navegador, SQL, desempenho, CI e full review (CI completo033ebb2127:31gates; PR342/a61; CI/deploy48669828649:32jobs aprovados; sete serviços e migradores conferidos. Navegação publicada Faísca/Inventor desktop/celular concluída, hash comercial preservado,25achados resolvidos/16rodadas. Comparação equivalente48702961457 concluída,48medições; regressão fria de Criar+65–66ms em investigação48704114248 e consolidação documental final pendente; não há impedimento de autenticação.)

Revisões devem ser estritamente limitadas ao lote informado. Pendências dos lotes futuros são conhecidas e não representam conclusão falsa do lote em revisão. A implantação fica bloqueada até a revisão final e a qualificação integrada do lote9.


## Correção explícita do usuário sobre ranking

Preservar a regra existente, confirmada no código: ranking mensal de XP por faixa, liga semanal por faixa/divisão, controle dos pais por filho. Ranking false tira dos placares mas preserva XP; true permite em qualquer faixa; null usa padrão pessoal (Faísca e idade desconhecida desligados, outras conhecidas ligadas). Não há corte aos11 e não acrescentar opt-in obrigatório da criança. O lote8 remove o corte introduzido na proposta e qualifica o fluxo atual, preservando XP, histórico e separação adulto/menor.
