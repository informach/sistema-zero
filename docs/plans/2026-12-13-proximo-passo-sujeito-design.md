# Próximo passo no sujeito de estudo selecionado

Parte da continuidade adulta já aprovada: a anotação deve acompanhar o sujeito
selecionado. O caminho atual só usa a conta D; selecionando o perfil P, a frase
continuaria sendo lida e escrita em D. Não habilitar o seletor F08 assim.

## Identidade e armazenamento

Preservar as linhas adultas na tabela física existente, sem cópia ou tabela
paralela. O nome SQL histórico não define a autoridade. Acrescentar perfil e
nascimento técnico explícitos; derivar as coordenadas de namespace em colunas
geradas: conta quando não houver perfil, perfil quando houver. A conta histórica
de autoria continua separada do titular atual D; para origem institucional sem
conta criadora, conservar null e o nascimento técnico, sem fabricar A.

A chave final será tipo de sujeito + id do sujeito + curso. P e D com o mesmo
UUID ficam separados. A leitura e o efeito exigem a autoridade própria original,
a geração correta e o criador histórico. Não aceitar Study como sessão adulta,
converter D em criança, usar vaga infantil ou inventar matrícula/licença.

O serviço, a porta e o repositório passam a ter nomes de anotação do sujeito,
mantendo um único fluxo de validação e SQL. A visibilidade usa o mesmo espaço
adulto da sessão regular própria; a anotação continua sem conceder curso.
Pertença/publicação da aula continuam validadas sob a trava e janela originais.

## Duas ondas de migração

1. Expandir com colunas/índice novos mantendo a chave antiga e os escritores
   adultos anteriores compatíveis. Uma cerca de schema mantém apenas linhas D
   nesta fase. O novo escritor D usa a chave de namespace. Seletor F08 desligado.
2. Conferir o SHA efetivo de todos os escritores Members em staging. Só então
   remover a chave antiga e a cerca temporária, tornar a origem nullable para P
   institucional e completar o caminho próprio P. A chave nova já existe antes
   da troca. Rollback de aplicação deve usar a versão expandida, nunca reativar
   o escritor anterior à expansão depois da contração.

Gerar os dois deltas oficialmente em commits/ondas separados. Não escrever
backfill oculto no boot, editar SQL gerado ou misturar os dois deltas numa única
implantação que ainda possa ter escritores antigos. As colunas geradas preservam
os valores D existentes e não requerem adoção de linhas em outro namespace.

## Integração e verificação

- Declarar current_subject nos clientes e conservar D/SID/P do documento no BFF.
- A interface conserva o bloqueio de envio, a revisão do rascunho e a espera da
  transcrição já corrigidos; não aceitar resposta tardia de outro documento.
- Atualizar remoção de conta para apagar somente D, sem apagar notas P de que
  aquela conta seja apenas criadora histórica. Atualizar remoção do perfil,
  exportação, cobertura e junção/reversão com a geração e o namespace corretos.
- Provar no PostgreSQL D/P com UUID igual, titulares/criadores diferentes,
  origem institucional, geração errada, revogação e orçamento. Preservar a frase
  anterior em aula inválida, erro de escrita e replay de exclusão.
- Provar no BFF a seleção explícita e a troca de conta/documento; sem fallback
  para D. Qualificar tipos/SQL/DOM/navegador no SHA integrado.
- Habilitar F08 somente depois de fechar também Pensa legado, comunidade e os
  demais consumidores, com o ambiente e o histórico conferidos.

Este desenho registra a implementação necessária; as duas ondas ainda não
foram executadas e não constituem aceite de continuidade em staging.

Preparação da primeira onda: schema expandido com namespace gerado e cerca de
conta, escritor D usando a nova chave e remoções D explicitamente limitadas ao
namespace da conta. A prova de upgrade prepara uma frase antes da migração,
confere conteúdo/data UTC6 depois e alterna os escritores antigo/expandido na
mesma linha; também exige recusa de P durante a expansão. A geração oficial e
a execução SQL dessa preparação são etapas separadas. A geração49064842387
passou na fonted104148d8ec673a2bbd00c0c502b13144816a5f2; os três arquivos
oficiais foram conferidos por SHA256, prefixo completo do journal, encadeamento
do snapshot, preservação da chave/colunas antigas e delta exclusivo da tabela.
Migration0333 SHA256:
`6e07059cbea26c93365ffb0e1ad6465d1408efa1ccc74f70771e0b00a935be84`.
O preflight somente leitura04:06UTC encontrou0anotações, relação de8192bytes,
chave primária antiga presente e nenhuma coluna expandida no Members efetivo
cd73. Isso limita o risco observado de reescrita, sem substituir a transação
e as verificações de deploy. SQL/tipos da expansão ainda não aprovados.

QA49065120230 passou19grupos, mas o Members foi cancelado pelo watchdog:
os dois primeiros casos da expansão passaram às04:11:40; o terceiro aguardava
diretamente `expect(sqlQuery).rejects`. No Bun1.3.11, o matcher não inicia esse
Promise preguiçoso do postgres.js. Reprodução com a classe Query real, sem rede
ou banco, bloqueou da mesma forma; a chamada pública `.execute()` antes do
matcher terminou e verificou a rejeição. A fixture foi corrigida, mantendo
SQL, restrição e prazo. Não é uma falha demonstrada da migração. O CI completo
que contém a fixture anterior também precisa ser substituído antes do aceite.
