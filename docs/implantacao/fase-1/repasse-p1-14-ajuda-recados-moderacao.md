# Repasse — P1-14: ajuda familiar, recados e moderação

## Direção de execução

A usuária determinou que a coordenação termine a implementação, revisão,
integração e entrega de P1-02, P1-03, P1-05 e P1-09. Informou também que uma
sessão já está na P1-10 e pediu outra tarefa para uma nova sessão. Esta frente
assume a **P1-14**; não assume nenhuma das cinco etapas citadas.

Usar checkout próprio atualizado da `origin/staging`, preservando commits de
terceiros. Antes de editar, ler as regras do repositório, os CLAUDE.md dos
pacotes envolvidos e registrar a reserva de arquivos na coordenação.

## Fontes obrigatórias

- Plano: `docs/superpowers/plans/2026-11-29-fase-1-familias.md`, seção P1-14.
- Proposta comercial: `C:/Users/tocha/projects/sistema-zero/output/proposta-familias-escolas-2026-11-29`.
- Proposta técnica: `C:/Users/tocha/projects/sistema-zero/output/proposta-tecnica-familias-escolas-2026-11-29`.
- Fontes canônicas: `docs/familias-e-escolas/proposta-recomendada/` e
  `docs/familias-e-escolas/proposta-tecnica/`, especialmente comunicação,
  autorização, privacidade e operação.
- Coordenação: `docs/implantacao/fase-1/coordenacao-frentes.md`.

O alvo é cumprir a proposta comercial no recorte da fase 1. Instituições e
escolas futuras têm contratos e políticas preparados; não criar destinatários
fictícios nem ativar a fase 2.

## Entrega funcional

1. Unificar a entrada **Preciso de ajuda** com origem confiável de aula,
   atividade ou oficina. O servidor resolve destinatário, contexto e acesso;
   criança não escolhe nem adultera destinatário no payload.
2. Conservar recados pedagógicos no Members e atendimento formal adulto no
   Helpdesk. Reutilizar Hub para moderação. Não criar terceira caixa de mensagens.
3. Família independente recebe atendimento geral do Sistema Zero. Ajuda
   contextual segue o educador da origem. Vínculos simultâneos são permitidos;
   dúvidas gerais seguem a principal válida escolhida pela família. Havendo
   vínculos e nenhuma principal válida, manter o pedido privado em
   `route_pending` até resolução, sem envio arbitrário ao Sistema Zero.
4. Conversa pedagógica é visível ao responsável autorizado. Denúncia protegida,
   privacidade, cobrança e cancelamento conservam canais próprios, inclusive
   antes de criar um perfil infantil. Denúncia contra um responsável não pode
   ser enviada a ele nem aparecer na caixa pedagógica por uma ACL genérica.
5. Moderação segue o dono do espaço, independentemente da instituição principal
   de ajuda. Thread privada não vira publicação na comunidade. Respeitar
   consentimento e alternativa privada quando a atividade dispensa publicação.
6. Ligar casos de uso, persistência, APIs, Gateway/BFF e telas reais; estados
   vazio, pendente, erro, retomada, histórico de roteamento e ACL devem funcionar.
   Manter a identidade visual existente de cada espaço, acessibilidade e boa
   apresentação em computador, tablet e celular.
7. Documentar responsável e prazo operacional de triagem, recuperação e alertas
   sem inventar promessa comercial de resposta não prevista na proposta.

## Fronteira com as outras frentes

P1-14 depende de P1-02/P1-03 e do contexto de execução da P1-11. Aproveitar os
contratos e serviços reais já publicados; não construir cadastro, autorização,
ledger financeiro ou identidade paralelos. Se uma integração ainda não existir,
registrar precisamente a porta, contrato, consumidor e cenário faltante; não
substituir autorização por permissões constantes ou resposta fabricada. O aceite
integrado fica pendente até a dependência real existir e passar no teste.

Reservar preferencialmente módulos de suporte/threads no Members, rotas e casos
de uso do Helpdesk, moderação no Hub, componentes de ajuda no member-shell/Kids
e `core/support-routing`, com testes próprios. Conferir os caminhos atuais:
os caminhos do plano são uma referência da main congelada, não autorização
para duplicar módulos existentes.

**Não editar** os módulos de identidade/guarda/remoção/classificação da P1-02,
direitos P1-03, checkout/Payments/crédito da P1-05, bolsas P1-09 ou autoria de
bibliotecas P1-10. Para arquivos compartilhados (composition-root, schema,
Gateway config, exportações Core, menus e journals), anunciar primeiro a
alteração mínima na coordenação e conferir a reserva atual. Gerar qualquer
migration pelo comando oficial após atualizar o journal; nunca reescrever
migrations publicadas nem fazer backfill de destinatário sem evidência.

## Verificação e repasse

Provar, além dos cenários do plano:

- financeiro antes do primeiro perfil;
- criança tentando trocar destinatário/contexto;
- guardião autorizado lendo ajuda pedagógica e terceiro recusado;
- denúncia contra guardião isolada dos canais que ele pode ler;
- pedido privado sem principal não enviado nem publicado;
- origem escolar/clínica/oficina sem vazamento entre contextos;
- falha de dependência e repetição sem envio duplicado.

Usar operações reais e PostgreSQL isolado onde houver persistência,
concorrência ou idempotência; dublês devem ser identificados e não contam como
aceite de integração. Testes dirigidos durante a implementação; tipos, build
e browser pesados no GitHub, conforme a política de eficiência da fase 1.
Não dispensar gates nem considerar teste pulado como prova. Fazer revisão da
entrega e corrigir os achados antes do repasse.

Entregar SHAs, resumo funcional, arquivos, migrations, testes e resultados,
evidências de interface, dependências e roteiro operacional. Atualizar somente
a entrada P1-14 nos controles e registrar entrega em coordenacao-frentes.md.
Marcar entregue para conferência, sem declarar aceite da coordenação. Não
ativar venda, produção ou enviar mensagens reais. Ajustes, integração e aceite
final continuam com a coordenação.
