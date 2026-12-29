# Comunidade adulta → Família: continuidade dos cursos avulsos

Diretriz da direção, reafirmada em 04/12/2026. Complementa as decisões D07, D15, D16 e D24 da
[proposta Família](../../propostas/sistema-zero-familia-2026-12-03/index.html) e o repasse da
[Jornada compartilhada](./jornada-compartilhada.md). Este registro define requisitos e aceite;
não comprova migração, inventário ou alteração em produção.

## Situação comercial confirmada

A direção informou que, na comunidade adulta em produção, **há apenas compradores de cursos
avulsos; não há assinantes da comunidade adulta**. Quantidade de compradores, cursos, ofertas,
prazos e estados financeiros precisam ser conferidos no inventário factual. A estimativa antiga
de quatro compradores e de trinta dias de acesso não deve virar constante de implementação.

A comunidade adulta atual será substituída pelo aplicativo Família. Seu modelo de produto e
catálogo adulto separado deixam de existir. O adulto continua aprendendo no Família, pela
Jornada única e pelos cursos específicos desse aplicativo. Os direitos dos cursos já vendidos
acompanham seus titulares na transição.

## Regras obrigatórias

| Dimensão | Regra |
|---|---|
| Conta | Conservar a identidade Auth da pessoa e os métodos de autenticação válidos. A mudança de aplicativo não cria outra conta nem exige cadastrar filho, convidar alguém ou assinar um plano. |
| Compra | Preservar pedido, item, beneficiário, oferta vendida, pagamento e seus recibos. A migração não cria venda, assinatura, renovação, cobrança ou crédito promocional. |
| Beneficiário | Conservar o destinatário comprovado da compra ou do presente. Pagador, e-mail parecido, guarda atual ou novo vínculo familiar não transferem a licença. |
| Escopo | Liberar no Família o conteúdo e os recursos incluídos na compra original, com as mesmas restrições e direitos. A compra avulsa pessoal não se transforma em licença para toda a família nem abre o catálogo completo. |
| Prazo | Preservar início e fim reais de cada fonte. Acesso vigente continua pelo saldo original; vencimento, devolução ou revogação continuam valendo. Data de migração e primeiro login no Família não reiniciam a vigência. |
| Aprendizagem | Preservar progresso por aula/bloco, conclusões, entregas, avaliações e certificados de quem estudou, com datas e proveniência. Nenhuma conclusão ou recompensa é emitida novamente por causa da conversão. |
| Criações | Conservar projetos, arquivos, versões e autoria do adulto, inclusive rascunhos. Ferramentas e exportação seguem o escopo e a continuidade aplicáveis à fonte original. |
| Participação | Conservar publicações e histórico de comunidade a que a pessoa tenha direito, com sua autoria e visibilidade. A mudança de aplicativo não publica rascunhos nem expõe conteúdo aos filhos ou ao segundo responsável. |
| Continuidade | Aplicar os prazos e escopos já qualificados para edição/exportação, quando cabíveis, desde o fim real da fonte. Segurança, exclusão e retenção continuam com seu tratamento próprio. |
| Assinatura nova | A pessoa poderá comprar a assinatura Família por contratação explícita posterior. O login migrado e a aceitação dos termos do novo app não autorizam cobrança. |

## Conteúdo antigo e Jornada única

O resultado final tem uma autoria e um currículo da Jornada para Kids, Família e o futuro
Escola. Cursos exclusivos do Família permanecem fora dela. O sufixo antigo de curso adulto ou
o fato de dois cursos usarem o mesmo vídeo não comprova equivalência de aulas, blocos ou direitos.

Antes do corte, identificar cada curso vendido e seu destino no Família. Se houver equivalência
com a Jornada canônica, registrar o mapeamento aprovado, sua versão e os recibos da conversão.
Preservar os IDs de compra e a rastreabilidade dos fatos originais. Fatos sem correspondência
segura ficam em revisão, sem atribuir progresso, aprovação ou recompensa por aproximação.

O titular precisa conseguir consumir no Família aquilo que comprou enquanto o direito existir.
Uma oferta antiga fora da Jornada requer uma decisão editorial explícita para entrega no novo
app; ela não pode simplesmente desaparecer porque saiu da vitrine. Uma substituição que altere
o conteúdo ou os direitos vendidos exige solução específica aprovada, sem troca automática.

Registros antigos necessários ao histórico podem continuar armazenados e referenciados até sua
conversão e retenção adequadas. A arquitetura final não conserva outro aplicativo adulto ou um
segundo currículo editável. Retirar o produto antigo não é apagar as contas de adultos: os guias
`fase-1/*remocao-adulta*` tratam exclusão de conta e **não são o procedimento deste corte**.

## Sequência e fronteiras do repasse

1. **Inventário:** preparar consulta somente leitura dos compradores e beneficiários reais,
   itens vendidos, estados, vigências, fatos e arquivos. Separar testes, concessões e compradores;
   conferir o total sem presumir assinaturas. A consulta real de produção faz parte da operação
   planejada; nenhum dado de cliente foi consultado para escrever esta diretriz.
2. **Mapeamento e ensaio:** a sessão da Jornada única entrega a correspondência curricular e a
   conversão qualificada dos fatos. A frente Família entrega entrada, telas e acesso pelo novo
   aplicativo. Usar as autoridades atuais de identidade e autorização, preservando V1+sombra
   até o corte comercial qualificado. Registrar arquivos e migrations na coordenação.
3. **Conversão:** usar operações idempotentes, prévia das diferenças, recibos e conferência antes
   e depois. Coordenar todos os gravadores durante o corte; um salvamento simultâneo não pode
   perder trabalho nem criar fatos depois de a conferência já ter sido aprovada. Preparar
   retomada/reversão que preserve também os fatos novos, sem restaurar cegamente um banco antigo.
4. **Endereço e sessão:** inventariar o domínio atual e as URLs enviadas em e-mails, certificados,
   compras, aulas e ferramentas. Mapear os caminhos para o Família, preservando o destino após
   login. Cookies não são copiados entre domínios e tokens não entram em redirecionamentos
   genéricos. O novo host precisa de autenticação e configuração qualificadas; redirects de
   caminho dentro do app não provam a migração do domínio. Confirmar nomes, DNS e TLS no roteiro.
5. **Comunicação:** preparar instruções simples de entrada, continuidade do curso e ajuda,
   deixando claro que o avulso foi preservado. Cadastrar destinatários e autorizar o envio na
   operação de implantação. Esta diretriz não envia e-mail nem altera DNS ou produção.
6. **Retirada:** liberar o novo percurso e conferir a coorte inteira antes de remover a entrada
   antiga e os consumidores obsoletos. Links antigos continuam levando ao destino correto,
   inclusive para quem precisa autenticar novamente. Encerrar a vitrine antiga sem apagar
   dados necessários a compras, autoria, certificados ou atendimento.

A coordenação revisa os dois lados do contrato e faz os ajustes e a integração final. A sessão
da Jornada única deve incluir essa dependência no seu repasse e evidenciar o que cabe à frente
Família. Nenhuma sessão pode declarar a migração concluída apenas por renomear o pacote,
publicar uma nova navegação ou converter o currículo.

## Aceite obrigatório

- Comprador sem filhos e sem assinatura entra no Família com a própria conta e abre seu avulso
  válido; o primeiro acesso não exige adquirir o plano nem cadastrar uma criança.
- Aula já iniciada retoma a posição e o progresso corretos. Projetos abrem e salvam sem mudar de
  autor; conclusões e certificados mantêm as datas originais e não são emitidos em duplicidade.
- Dois compradores do mesmo curso conservam históricos separados. Adulto e perfil com UUID igual
  também permanecem separados. Compra presenteada continua com o beneficiário comprovado.
- Acesso vencido não renova na migração. Reembolso, revogação e múltiplas fontes mantêm o resultado
  correto; o fim de uma fonte não elimina outra válida nem inventa uma licença para a família.
- Repetir ou interromper a conversão não duplica contas, compras, fontes, progresso ou arquivos.
  Um salvamento concorrente tem resultado definido e comprovado no banco e no armazenamento reais.
- Links antigos de início, compra, aula, certificado e ferramenta chegam ao destino certo; nova
  autenticação preserva a rota solicitada, sem redirecionamento externo arbitrário ou vazamento.
- Os percursos reais Auth → Gateway → Members → Família e o acesso aos arquivos são exercitados.
  Testes com dublês e simples redirects de path não substituem esse aceite.
- Inventário conciliado de cada direito ativo e dos casos históricos necessários, sem diferenças
  inexplicadas, é condição para retirar os consumidores antigos. Produção só muda no lançamento
  autorizado, com roteiro, evidências, monitoramento e recuperação qualificados.
