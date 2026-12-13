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
a execução SQL dessa preparação ainda precisam ser verificadas no GitHub.
