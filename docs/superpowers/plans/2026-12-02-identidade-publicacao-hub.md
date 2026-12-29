# Identidade persistida das publicações nativas do Hub

Unidade da P1-02/A1+A2 e046002, executada pela coordenação. O objetivo é impedir
que idempotência, adoção ou atualização por UUID reutilizem a publicação de outro
namespace. A identidade infantil, o criador histórico e o autorizador da sessão
continuam distintos. A guarda comercial V1 e a comparação em sombra permanecem.

## Escopo e ordem

1. Reproduzir no PostgreSQL a adoção de um post legado sem identidade qualificada
   e o retorno de uma publicação de outro namespace por colisão de idempotência.
2. Gerar pelo Drizzle do Hub uma tabela própria de vínculos imutáveis para thread
   e reserva. Chave física inclui tipo do alvo; sujeito inclui namespace, ID,
   criador histórico e geração infantil factual. Sem backfill por audiência/UUID.
3. Gravar vínculo e post/reserva na mesma TX. Repetição exige vínculo anterior
   exato; adoção não classifica legado em GET nem usa o papel atual do autor.
   Conferir também o vínculo antes de retirar a chave de um post anterior.
4. Chaves nativas de projeto/idempotência incluem o sujeito factual. Os caminhos
   livres/ao vivo ainda não qualificados conservam sua unidade de corte separada.
5. Provar os fluxos nativos, as colisões, a ausência de efeitos parciais e a
   preservação do perfil com B. Rodar regressões dirigidas e revisão do delta.

A janela original e a barreira terminal sujeito→conteúdo já qualificadas continuam
até o efeito SQL e o retorno da TX. Vínculo é proveniência do dado aceito, não
licença, sessão persistida ou aprovação durável de job. Não guardar SID/JWT.

## Limite de aceite

Não encerra sozinha Hub,046002, P1-02 ou P1-03. Faltam o contexto nativo de
interações/moderação/anexos, as filas e os efeitos R2, a classificação histórica
quando necessária, a integração completa e os gates remotos. Nenhuma ativação
de remoção adulta, venda, produção ou concessão real nesta unidade.
