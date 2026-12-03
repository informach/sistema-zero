# Histórico administrativo por sujeito comprovado

Unidade da P1-02: a ficha do Admin ainda consulta certificados e avaliações por
UUID e filtra pela audiência atual do curso. Isso não distingue uma conta de um
perfil com UUID igual e não mostra as avaliações nativas já implementadas.

## Implementação

1. Exigir seleção explícita `adult_account` ou `learner_profile`, além do ID.
   A área visual selecionada não determina o namespace. Nos pais o sujeito é a
   conta; numa criança é o perfil. A opção de histórico completo mantém o sujeito.
2. Conferir a sessão regular própria da administração no Auth e os fatos atuais
   do alvo antes do SQL. Não criar Study, matrícula, prévia ou conversa fictícia.
   Guardar origem histórica e geração separadas do operador e do pagador.
3. Leitura privada em snapshot SQL, com orçamento original de até2s/JWT. Conferir
   ciclo local e proveniência; ausência de classificação não vira histórico vazio.
   Não atribuir registros legados pela audiência, nome ou coincidência de UUID.
4. Paginar por instante SQL exato e ID. Avaliações vêm da tabela nativa com
   namespace. Certificados mantêm os dados da emissão, inclusive após fim do curso.
   Mostrar pendência explícita quando houver candidatos legados sem classificação.
5. Atualizar API, BFF e ficha no mesmo corte. Provar autorização atual, namespace
   coincidente, origem A com operador diferente, paginação e prazo sob bloqueio.

Sem DDL nova, emissão, prêmio, preço, venda ou ação em produção. A interface
preserva a identidade visual administrativa. Esta unidade não resolve por
inferência a classificação histórica nem encerra sozinha a P1-02.

## Conferência da unidade preparada

- Auth+Members+Hub reais em bancos descartáveis:1teste/12asserções, sessão
  própria e papel atuais; criança/conta com UUID igual; certificado após curso
  removido; conta delegada, papel rebaixado e sessão revogada recusados.
- SQL real:4/17, incluindo proveniência, curso retirado,101avaliações/paginação
  UTC6 e expiração sob bloqueio. Cada consulta redefine o orçamento remanescente;
  a devolução após a TX também confere a janela original.
- Borda e domínio5/29; UI/contratos8/28. Interface mantém sujeito no histórico
  completo, rejeita respostas tardias de outro perfil/conta, pagina sem pedidos
  concorrentes e conserva páginas anteriores na falha, permitindo repetir cursor.
- Rotas antigas por UUID foram retiradas; novas URLs incluem subjectKind.
  Não ativado separadamente: API/BFF/UI e novos consumidores entram juntos no
  corte nativo. Tipos remotos e aceites visuais/integrados continuam obrigatórios.
