# Critério de revisão: entregar a proposta comercial por fase

Direção reafirmada em01/12/2026: o alvo é a implementação da proposta comercial.
Código, especificação e plano são os meios de cumprir essa oferta, respeitando
o escopo de cada fase. Uma implementação tecnicamente consistente pode continuar
incompleta se não entregar a experiência, os direitos ou as condições prometidas.

## Fontes de aceite

- Comercial, revisão7: `C:/Users/tocha/projects/sistema-zero/output/proposta-familias-escolas-2026-11-29/`.
  Ler01-manual-interno.html, a página do público,05-diretrizes-bibliotecas.html e
  tabela-precos-proposta.json; os exemplos JSON não são conteúdo publicado.
- Técnica, versão1.5: `C:/Users/tocha/projects/sistema-zero/output/proposta-tecnica-familias-escolas-2026-11-29/`.
  especificacao-completa.md e index.html reúnem requisitos/contratos e o adendo
  das quatro fases; fontes editáveis estão em docs/familias-e-escolas.
- [Manifesto dos artefatos](fontes-propostas-aceite.json) registra nomes/tamanhos/
  hashes consultados. É rastreabilidade de requisito, não prova de entrega.
- [Plano diretor das fases](../../superpowers/plans/2026-11-29-implantacao-por-publico.md)
  e [plano completo da fase1](../../superpowers/plans/2026-11-29-fase-1-familias.md)
  distribuem o trabalho; execução usa a staging atual por decisão posterior.

Precedência: diretrizes atuais explícitas da direção; promessa comercial
aplicável ao público/fase; especificação técnica; plano e código existente.
Código antigo ou conveniência de implementação não retiram uma promessa.
Se houver ambiguidade material, registrar a divergência e sua consequência;
não decidir silenciosamente por reduzir a oferta. Requisitos técnicos de
isolamento, segurança, dados e consistência continuam obrigatórios.

## Como cada revisão demonstra aderência

Para cada fluxo entregue, registrar: promessa/trecho comercial; fase/etapa e
requisito Rxx/Txx correspondente; caminho real de UI/API/persistência; caso de
sucesso e falha/retomada; evidência e pendências. Relacionar cada achado ao
efeito percebido pelo público, além da linha do código.

Exemplo: se a biblioteca anual vira fonte sem fim, o problema é permitir um
direito diferente da vigência comprada. Se a seleção tardia de dois perfis salva
um e falha no outro sem estado recuperável, a família não consegue concluir a
compra com previsibilidade. Tipos, unitários e CI verdes não substituem essa
conferência do resultado comercial.

Separar preparação, implementação, integração, implantação e aceite. Falha de
dependência mantém a etapa aberta; não criar permissões, pagamento ou conteúdo
fictícios para aprovar um probe. Publicação de WIP solicitada pela direção não
equivale a entrega utilizável ou autorização de venda.

As duas implementadoras entregam a implementação geral e seguem à próxima tarefa.
A coordenadora assume integralmente revisões, correções e ajustes de aderência;
não encaminha a elas a execução de achados. Isso muda o responsável pelos ajustes,
sem reduzir a exigência de provas ou confundir entrega inicial com aceite final.

## Recorte atual e responsabilidades

| Frente/etapa | Resultado comercial a sustentar | Verificação essencial |
|---|---|---|
| P1-02, sessão antes P1-10 | Família independente, criança com identidade/história estáveis, responsáveis com permissões e admissão por fonte | Convite/aceite/revogação reais; preservar criança com B após saída de A; capacidade concorrente; ingresso válido sem exigir plano familiar; área dos pais e dados existentes preservados |
| P1-05, sessão comercial | Compra com componentes, vigências e financiamentos próprios; entrega e escolha posterior recuperáveis | Mesmo comando não muda termos/perfis nem duplica entrega/cobrança; mensal+anual+oficina mantêm calendários; pagamento confirmado e Members indisponível recuperam; crédito100% sem payment.paid fictício |
| P1-10, preservada para retomar | Biblioteca é construir/completar/adaptar e depois jogar, com autoria central e conteúdo adequado | Não virar coleção fixa de seis, jogo pronto genérico ou catálogo apenas nominal; publicação, instrução, solução, apoios e ensaio qualificados |
| Coordenação | Coerência da entrega familiar inteira F1 | Revisar deltas e integração, corrigir achados, cobrar aceites, manter rastreabilidade; full review e gate final antes da liberação |

Não cobrar de uma etapa isolada a UI que pertence a outra, nem considerar toda
a fase pronta porque a sua infraestrutura existe. Antes da liberação F1, todos
os fluxos familiares e conteúdos prometidos precisam estar completos. A fase4
não recebe obrigações vendidas incompletas de F1/F2/F3.

## Pontos da oferta que não podem se perder no código

- Família direta completa: hipótese deR$97/mês ouR$970/12meses, até dois perfis,
  criação livre e Arquipélago incluídos. Bibliotecas e oficinas são adicionais.
  Recurso já incluído não pode exigir compra duplicada. Os preços continuam
  hipóteses explícitas não publicadas; implementar configuração/cotação/aceite
  não transforma hipótese em preço ativo automaticamente.
- Avatar e quarto são nativos do perfil admitido, sem SKU. Ferramenta dentro
  da aula não concede editor livre. Bolsa e ingresso não fingem pagamento externo.
- Biblioteca contratada cobre seu catálogo aplicável e novas publicações na
  vigência; sem limite seis ou promessa de frequência de lançamento. Uma
  biblioteca não libera a outra. Exemplos de concepção não contam como aulas prontas.
- Oficinas oficiais são compradas à parte, com uso local do conteúdo/ferramentas.
  Autoria de cursos/atividades é Sistema Zero; instituições selecionam/conduzem
  nas fases próprias. Presencial privilegia tablet e layout conforme a tarefa.
- Um perfil pode ter vínculos simultâneos. Ajuda segue origem da atividade e
  principal para assunto geral; fontes e dados não se misturam. Família avulsa
  tem primeira linha Sistema Zero; denúncias/privacidade/financeiro têm seus canais.
- Encerramento de uma fonte não apaga outra válida nem a história da criança.
  Continuidade30/90 não prolonga licença geral; revogação de segurança não a gera.
  Compra antecipada, restituição e crédito respeitam valor pago e fontes reais;
  pedido de restituição não é confirmação de liquidação.
- Acompanhamento descreve atividade/habilidade treinada; não promete aquisição
  humana ou resultado clínico garantido. Formação para responsáveis, suporte,
  moderação e identidade visual também fazem parte do produto.

Ofertas institucionais e escolares orientam os contratos futuros, mas seus
fluxos só são exigidos integralmente nas fases2/3. Não reintroduzir encontro
semanal obrigatório ou substituir vínculos simultâneos por um plano único.
