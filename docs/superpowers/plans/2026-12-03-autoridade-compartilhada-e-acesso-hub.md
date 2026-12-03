# Autoridade compartilhada e consulta de acesso do Hub

A fonte atual Hub qualifica sessão, sujeito, origem, geração e janela de Auth.
O acesso geral ainda consulta a conta do navegador, que pode ser B em vez do
pagador histórico C. Fato de identidade e licença permanecem decisões distintas.

1. Extrair o qualificador puro existente Hub para Core/current-actor, com portas
   de relógio e construção de erros. Hub mantém seus códigos/assinatura através
   de wrapper. Sem I/O no qualificador, cópia de predicados ou concessão nova.
2. Members usa o mesmo qualificador e seus produtores Auth reais para derivar
   sujeito/A/B/C, em vez de confiar em IDs de cobrança vindos do Hub.
3. POST privado /members/internal/hub-access-check exige ator original e refs
   explícitas. Role/versões/geração/finanças e resposta correlacionada <=2s,
   incluindo fim real das matrículas. Clube é controle do perfil P; financeiro
   C não vira dono das preferências. Cnull conhecido não assume A/B.
4. Preservar V1 com sombra no Clube/Mural conforme decisão P1-03. Nenhum campo
   de privilégio vem do navegador. Responder somente as referências pedidas;
   falta/timeout é indisponível, não uma negativa comercial conhecida.
5. Hub conserva a janela original até SQL e compara projeção factual integral,
   sem cache de30s por conta. Conta/Studio/Family/entitlements não são simulados.
6. Provar Core/wrapper sem alteração de semântica; Auth+Members+Hub reais para
   A/P/B/C, privado, Cnull, papel revogado, controle parental e expiração de fonte.

Sem novo direito, preço, DDL ou fase2 institucional. Nenhum corte parcial em
staging até os consumidores/recibos/arquivos e a integração completa passarem.
