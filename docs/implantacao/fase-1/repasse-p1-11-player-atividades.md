# Repasse para sessão externa — P1-11: player de atividades

Tarefa reservada para implementação geral pela próxima sessão externa. A coordenação
mantém revisão, ajustes, integração, implantação e aceite. Não é autorização para
declarar P1-02/P1-03/P1-05/P1-09/P1-10/P1-14 concluídas.

## Objetivo e referências

Implementar a P1-11 inteira: player das atividades de bibliotecas e execução contextual
da Jornada. Seguir a seção P1-11 de
`docs/superpowers/plans/2026-11-29-fase-1-familias.md`, a proposta comercial atualizada
em `output/proposta-familias-escolas-2026-11-29/`, a técnica em
`output/proposta-tecnica-familias-escolas-2026-11-29/`, os contratos dos módulos donos
e `docs/implantacao/fase-1/bibliotecas.md`. A proposta comercial prevalece sobre
interpretações antigas; temas de bibliotecas são exemplos, não enum fixo.

Base de implementação: `origin/staging` atualizada, worktree própria. Registrar o SHA
exato e a reserva em `coordenacao-frentes.md`. Não editar a worktree de integração
`C:/Users/tocha/projects/sistema-zero-fase1-20261129`. Antes de reimplementar uma
dependência, conferir o contrato existente e o trabalho preparado da coordenação,
somente leitura, e pedir a fronteira específica que faltar. Não copiar a worktree
inteira nem depender de arquivos ignorados/locais sem declarar essa dependência.

## Entrega funcional

- Selecionar biblioteca/atividade/variante publicada e fixar revisão e contexto.
- Iniciar, pausar, retomar e reiniciar explicitamente, preservando tentativas anteriores.
- Separar construir, testar, jogar e fechar; verificar critérios no servidor pelos
  avaliadores reais, sem aceitar `completed:true` ou validação fornecida pelo cliente.
- Preservar projetos privados, identidade estável e evidências da participação individual.
  Acesso dentro da atividade não libera editor livre ou jogo fora dela.
- Biblioteca não concede XP/posto/moeda; execução de curso usa sua conclusão canônica
  sem duplicar recompensa por variante/contexto. Não criar outro motor de progresso.
- Identificar ajuda e autoria de adulto sem prometer aquisição de habilidade/diagnóstico.
- Distinguir indisponibilidade, ausência de licença, revisão retirada por segurança,
  conflito e tentativa encerrada. Sem profissional válido, quando a regra o exigir,
  fechar em `closed_pending_validation`, sem completedAt ou prêmio automático.
- Nesta fase, entregar uso familiar independente. Contratos antecipam oficina e futura
  atribuição institucional, sem criar instituição, professor ou vínculo fictício.
- Entregar backend, portas, rotas/BFF, player, navegação, retomada e estados de erro/vazio.
  Identidade visual Kids e responsáveis deve seguir `diretrizes-visuais.md`; reutilizar
  shells/componentes existentes e verificar computador, tablet e celular.

## Fronteiras para evitar conflito

Escopo principal: novos módulos próprios `activity-attempts`, `journey-executions`,
player `member-shell/components/activity-library` e páginas Kids específicas.
Reutilizar autoria/publicação P1-10 e a identidade qualificada existentes.

Auth/famílias, direitos positivos, checkout/financeiro, bolsas, Pensa, ferramentas
livres, armazenamento/recuperação R2, purga e denúncias estão reservados à coordenação.
Não alterar contratos desses domínios para acomodar o player, nem fabricar Study,
pagamento, matrícula, perfil ou origem. Não usar o responsável/pagador como proprietário
da obra. Não ligar P1-03 positivo nos cursos/ferramentas por iniciativa desta tarefa.

Arquivos compartilhados (Core exports, schema, composition/server, Gateway e navegação):
reservar previamente a região exata, com alteração mínima. Migrations Members estão
em uso pela coordenação, incluindo 0225/0226: **não reservar número, gerar ou editar
journal/snapshot antes de combinar o próximo ordinal e a janela**. Gerar pelo CLI
oficial; não editar migration publicada. SQL descartável em janela serial combinada.

## Provas e entrega à coordenação

Cobrir os cenários P1-11 do plano, incluindo jogar pendente, reinício, dois contextos,
replay, corrida, perda de vínculo/fonte e ausência de validação profissional. Fazer
provas reais de SQL/HTTP e browser do player, distinguindo claramente dublês de
storage/provedor de fontes reais de autorização. Não fabricar dados ou afrouxar
guards para passar teste. Rodar as validações apropriadas sem repetir suítes globais
simultâneas no computador; combinar verificações remotas com a coordenação.

Entregar SHAs, manifesto de arquivos/regiões, migrations, dependências, testes com
resultados/ambiente e roteiro de operação. Manter P1-11 em andamento até aceite da
coordenação. Não implantar, mudar variáveis, ligar vendas ou executar mensagens,
cobranças ou dados reais. Publicação em staging precisa de janela combinada para
não sobrescrever trabalho ou cancelar a validação em curso.
