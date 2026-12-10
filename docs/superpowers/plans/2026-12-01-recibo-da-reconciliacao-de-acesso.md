# Recibo da reconciliação de acesso

Decisão de continuidade do item 5 da normalização conjunta. Não ativar este lote antes de contemplar o visitante derivado. O consumidor público permanece fechado.

## Problema confirmado

A FK de versão financeira impede avançar a fonte deixando uma cabeça antiga. Ela não impede um writer antigo de alterar uma matrícula na mesma versão financeira e omitir a normalização. A revisão de negócio da cabeça não deve subir só porque uma linha teve CAS novo ou ocorreu expiração natural. O estado persistido da matrícula também não deve virar uma dependência monetária ou uma autorização manual.

## Modelo

Acrescentar um recibo corrente por matrícula, separado do histórico de permissão. Ele registra a versão física conferida, o hash do estado real da linha e o ponteiro exato para a cabeça atual. Não concede acesso, não renova lease e não cria revisão de negócio. Uma reconciliação pode manter a mesma cabeça e observar uma nova versão física.

Usar FK composta deferida para o ponteiro atual da cabeça. Gerar a chave única do pai antes da migration da tabela, pois a geração conjunta do Drizzle coloca alterações no pai depois das FKs. O recibo deve corresponder a dono/fonte, CAS, status/datas reais e cabeça atual; será escrito pelo armazenamento junto das cabeças, inclusive quando a normalização for `unchanged`. Hash e instante de observação são bookkeeping local, nunca prova de pagamento.

Uma constraint deferida na matrícula exige recibo atual para qualquer concessão ou alteração financeira registrada. Uma constraint na fonte verifica, ao final do commit, todas as matrículas de um contrato cumprido, inclusive as que já existiam antes do registro financeiro. Cabeça ausente não permite fallback legado. Uma fonte ainda sem contrato cumprido pode registrar sua evidência sem conceder acesso.

A exceção de expiração natural comprovada permanece: uma redução física no fim já decorrido não exige job de reconciliação para manter os intervalos futuros já conhecidos. O leitor efetivo usa períodos e dependências atuais, sem exigir igualdade entre o CAS físico e um recibo anterior após essa redução autorizada. Uma ação administrativa real continua exigindo sua auditoria e reconciliação no mesmo commit.

## Sequência

1. [x] Concluir os períodos e a autoridade do visitante derivado do Mural, para que nenhuma matrícula de um contrato cumprido fique fora da projeção.
2. [x] Definir e testar o hash limitado do recibo de estado físico, separado dos hashes históricos e da revisão de negócio. Mudança em versão/status/datas ou no ponteiro precisa mudar o recibo; atualização só do relógio não cria uma nova permissão.
3. [x] Gerar chave do pai, tabela e guards customizadas, nessa ordem. Não reescrever migrations anteriores. Preservar exclusão terminal com cascade do recibo e retenção do histórico mínimo existente.
4. [x] Gravar/conferir o recibo no armazenamento transacional das cabeças, inclusive no replay e no caso de cabeça inalterada com CAS físico novo. Conferir o conjunto inteiro antes de reconhecer sucesso.
5. [x] Ensaiar escritor antigo na mesma versão financeira, primeira concessão sem projeção, contrato antigo já cumprido, registro vazio, replay, expiração natural, Admin concorrente, avanço da fonte, falha depois das escritas e exclusão. Exigir rollback completo sem apagar dinheiro registrado.
6. [ ] Rever leitores e implantação em conjunto: readers compatíveis e reconciliação explícita de fontes registradas antes da ativação pública. A ausência de recibo em dados antigos requer reconciliação, sem promoção positiva silenciosa.

## Detalhamento após conferir o visitante

O estado limitado do recibo deve identificar a matrícula, conta, produto, fonte física, versão CAS, status, datas de validade/revogação e o ponteiro da cabeça. O hash inclui esses valores, em um namespace próprio e versionado. O horário de observação fica fora do hash. Guardar status/datas também em colunas permite conferir uma expiração natural posterior sem inventar uma licença ou carregar snapshots comerciais nos leitores. O snapshot original continua vinculado pela cabeça e deve ser conferido ao preparar o recibo.

Na gravação, bloquear as linhas reais e preparar o conjunto inteiro antes de inserir definições. Selar/gravar as cabeças e, então, registrar o estado físico conferido de cada matrícula, inclusive quando a cabeça de negócio não mudou. Um replay idêntico não precisa atualizar o horário do recibo. O ponteiro composto para a cabeça corrente será deferido; a atualização da cabeça sem o recibo correspondente não pode chegar ao commit.

O resolvedor SQL do writer atual precisa reconhecer também a fonte pai do visitante Kids recorrente. Usar a cabeça de acesso já vinculada ou o idempotency key exato do recibo sentinela; não tratar essa cobrança física como compra avulsa. A regra será usada tanto na proteção prévia de identidade/CAS quanto na conferência do recibo financeiro ou administrativo. Sem isso, a nova exigência de reconciliação deixaria uma brecha para writers antigos do visitante.

A conferência do conjunto deve observar o estado final da transação. Além da matrícula e da cabeça financeira, uma passagem do contrato para cumprido precisa exigir as projeções de todos os itens e do visitante prometido, quando a fonte já estiver registrada. Isso cobre um contrato antigo cumprido depois do primeiro registro financeiro, mesmo sem outra atualização na cabeça da fonte. Contrato ainda não cumprido pode registrar evidência, mas inserir uma matrícula financeira continua exigindo a reconciliação dessa matrícula.

Rever os testes antigos que hoje simulam um writer financeiro com gravação bruta e somente recibo de inbox. Onde o ensaio representa concessão bem-sucedida, ele deve exercer contrato cumprido e normalização reais. Onde representa writer incompleto, exigir rejeição e rollback. Não enfraquecer as guards para preservar um fixture incompleto.

Revisão do item 2: codec próprio e imutável do recibo, com hash separado da permissão e do horário de observação. Foram conferidos 14 ensaios específicos (81 verificações), 190 testes de domínio completos (5.782 verificações), tipos completos de Members, Biome e diff, sem falhas. A conferência distingue correspondência exata da única exceção de expiração natural, incluindo CAS, prazo já decorrido e conservação das demais dimensões. Troca da cabeça, identidade, fonte ou snapshot original invalida o recibo. Um recibo correspondente a uma licença em revisão continua sem conceder acesso. Persistência e guards continuam no item 3.


Revisão dos itens 3–5: migrations 0203 (chave composta do pai), 0204 (tabela) e 0205 (guards customizadas), geradas nessa ordem. O armazenamento prepara o recibo de todo o conjunto sob locks, grava as cabeças e observa o CAS físico na mesma transação. Replay com hash idêntico conserva o horário original; CAS novo pode gerar recibo novo com a mesma revisão de permissão. A FK do recibo para a cabeça corrente é deferida.

As constraints cobrem alteração da matrícula, cabeça de acesso, registro/avanço financeiro e conclusão posterior do contrato. O resolvedor dos writers foi estendido ao visitante recorrente, incluindo a fonte pai encontrada antes da primeira projeção. Escritor financeiro ou Admin incompleto é recusado, inclusive na mesma versão financeira. A expiração natural comprovada continua permitida e não depende de um job de normalização para interpretar os períodos.

Evidência: 157 testes SQL em cinco arquivos, 1.208 verificações, zero falhas; depois, 25 ensaios específicos de primeira concessão e visitante, com 151 verificações e zero falhas. Members completo passou em 3.029 testes, com 860 ignorados no ensaio consolidado. Tipos completos de Members e dos testes de Multiplayer, Biome e diff passaram. O ensaio de 2.800 capturas/2.799 períodos concluiu a normalização em 704 ms; o lote de 128 produtos excedendo o orçamento foi recusado em 4.227 ms, com rollback conjunto. A prova monetária manteve o lease de quinze segundos.

Os fixtures antigos que simulavam sucesso sem normalização passaram a exercer a composição real. Os escritores incompletos continuam ensaiados como negativas. O teste de conclusão tardia conserva linhas reais escritas por um fixture histórico que omite somente o marcador de conclusão; a evidência financeira vem do Payments real. A tentativa posterior de marcar o contrato cumprido é recusada pela nova constraint, e o caminho completo recupera o estado.

A revisão operacional e dos leitores fica no item 6. As tabelas novas começam vazias; a migration não inventa recibos para dados antigos. A implantação completa precisa coordenar leitores, writers e ativação das guards, com quiescência dos writers antigos se já houver fontes registradas. Não aplicar este lote parcial sobre concedentes antigos. A recuperação histórica deve conferir de novo a autoridade financeira real e o dono original. O evento público continua fechado.
