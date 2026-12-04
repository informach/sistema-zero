# C1 — constraints e guards oficiais propostos após revisão

Este documento é o desenho da custom migration futura. Não é uma migration, não foi executado e não reserva ordinal. Main schema, journal e migrations existentes permanecem intactos.

## Dependências e ordem

1. Root aprova a origem por domínio do peer: subject_domain_review_receipts + subject_domain_origins e os respectivos guards INSERT-only. A origem precisa ser uma prova real aceita, não uma linha fabricada pelo importador.
2. Só depois ligar/gerar oficialmente as quatro tabelas C1. A nova FK7 creation_cut_operation_domain_fk referencia UNIQUE7 já existente (kind,id,A,auth_created_at,domain,receipt_ref,origin_hash). Se as tabelas de origem ainda não existirem no journal, gerar/aplicar a unidade de origem antes da unidade C1; não emitir FK para tabela ausente nem enfraquecê-la para apenas222.
3. Após inspecionar a DDL gerada, gerar uma custom migration pelo CLI oficial, com ordinal aprovado pelo Root, para os guards abaixo. Nenhum uso das tabelas novas antes de aplicar ambos os passos. Não editar SQL schema gerada, snapshots ou journal à mão.
4. Executar provas PG desde zero em GUID e somente então revisar runtime/DI. Continua inexistente um writer import_admission/import_commit/activate em C1.

## Operations: apenas INSERT

Função própria members.guard_creation_cut_operations_insert_only, LANGUAGE plpgsql, SET search_path=pg_catalog, valida TG_RELID contra a regclass exata. Um trigger BEFORE UPDATE OR DELETE OR TRUNCATE, FOR EACH STATEMENT, recusa incondicionalmente com23514 e mensagem genérica, inclusive tabela vazia/nenhuma linha atingida. Mesmo UPDATE sem troca de valores é recusado. Não existe parâmetro/GUC/flag/session_replication_role para liberar escrita.

O ledger possui UNIQUE(cut_id,result_revision) e nonce PK. result_view_hash é gravado uma vez junto do record/hash/requestHash e verificado pelo reader contra o resultado íntegro do recibo. Não se reescreve uma operação para acompanhar o header.

INSERT é protegido pelos CHECKs/FKs do schema e por correlação diferida com o header, descrita abaixo. Autoridade Auth original/orçamento continuam na fronteira privada atual; os guards de imutabilidade não se apresentam como uma nova fonte Auth.

## Itens: append-only; somente demover is_current

- BEFORE DELETE OR TRUNCATE, FOR EACH STATEMENT: recusa incondicional23514, inclusive vazio.
- BEFORE UPDATE, FOR EACH ROW: recusar se `(to_jsonb(NEW)-'is_current') IS DISTINCT FROM (to_jsonb(OLD)-'is_current')`. Assim colunas futuras também nascem imutáveis. Recusar false→true. true→false é a única mudança efetiva permitida; no-op não concede nada.
- BEFORE INSERT: exigir is_current=true. Revisão0 requer previous_item_hash NULL; revisão>0 exige antecessor do MESMO cut/key, itemHash=previousItemHash, revision=NEW.revision-1 e is_current=false. A FK3 de predecessor já garante a mesma chave/hash; o trigger fecha a relação da revisão.
- CONSTRAINT TRIGGER AFTER INSERT OR UPDATE, DEFERRABLE INITIALLY DEFERRED: ao fim da TX, conferir exatamente uma versão atual por cut/key, que é a maior revisão; todas as revisões encadeadas e sem buraco. Demover sem inserir sucessor, reviver versão antiga ou inserir duas revisões atuais não confirma.
- A nova versão precisa constar, por igualdade JSONB do snapshot completo, em result.items de uma operação capture/reconcile aceita do MESMO cut. Capture só admite revisão0; reconcile exige o previousItemHash declarado no comando e o beforeView da revisão correspondente. Não aceitar apenas um hash solto ou um JSON refeito fora da operação.

O repositório já demove + insere + grava header/recibo na mesma TX, sob source e header locks; não há commit intermediário. Não será criada exceção de purga genérica: qualquer futura exclusão/redação precisará de protocolo Root específico, transacional e revisado.

## Header: identidade imutável, CAS e recibo aceito

- BEFORE DELETE OR TRUNCATE, FOR EACH STATEMENT: recusa23514.
- BEFORE INSERT, FOR EACH ROW: somente revision0/state=capturing; id é o nonce de begin, freezeMode=frozen/version1, contadores/cursor iniciais. FK3 exige o freeze aceito real.
- BEFORE UPDATE, FOR EACH ROW: id, freeze_operation_id/mode/version, created_by e created_at são imutáveis. NEW.revision=OLD.revision+1; updated_at não retrocede. Whitelist de mutáveis: revision/state/view/view_hash/chain_hash/manifest_hash/updated_at, e nada mais.
- Ações de manifesto permitidas: capturing→capturing/captured por capture; capturing/captured→mesmo estado por reconcile; captured→manifest_sealed por seal_manifest; estado não terminal→aborted por abort. Nenhuma transição saindo de aborted/activated. Import/activate permanecem fechados até o protocolo Root específico, embora seus contratos estejam preparados.
- CONSTRAINT TRIGGER AFTER INSERT OR UPDATE, DEFERRABLE INITIALLY DEFERRED: localizar a operação imutável por cut_id=NEW.id/result_revision=NEW.revision, verificar result_view_hash=NEW.view_hash e `record#>'{result,view}' = NEW.view`. O registro precisa ter id/action/cut/ator/request/record correlacionados aos campos de sua linha. INSERT exige kind=begin/id=NEW.id/actor=created_by. UPDATE exige `record#>'{beforeView}' = OLD.view` e expectedRevision=OLD.revision, além da ação/transição correspondente. Isso permite a ordem atual header→recibo dentro da MESMA TX, sem FK circular imediata e sem abrir um header sem ledger ao COMMIT.
- Os INSERTs no ledger devem referir a revisão do header da mesma operação; uma revisão antiga já ocupada não pode ganhar outro recibo pela UNIQUE. A cadeia de beforeView deve apontar ao resultado aceito da revisão anterior.

O reader C1 já faz lookup da operação aceita da mesma revisão, confere record/requestHash, result_view_hash e resultado; depois confere begin/creator/freeze/createdAt e a operação anterior de beforeView. O teste de header JSON+hash alterados, sem alterar a operação aceita, recusa. O guard SQL diferido será a barreira adicional contra DML direto, não substituto desse reader.

## Bytes, aposentadoria e origem do domínio

Objects agora só admite planned ou measured. Um recibo de bytes não permite marcar retired. retirement permanece not_verified e bloqueia ativação. Só reintroduzir estado/disposição de aposentadoria após Root modelar recibo REAL ligado à admissão, chaves fonte/destino, measurementHash e propósito/efeito/resultado do protocolo de retirement existente. Sem worker novo, recibo simulado, reutilização de measurement como retirement ou hash isolado como autoridade.

ImportAdmission exige a origem creations completa do contrato do peer, originHash canônico íntegro, MESMA identidade/A/UTC6 do target, mais FK7 ao ledger aceito. Origem de pensa/gamificação ou222 sem domínio não serve. Snapshots anchored continuam significando apenas classificação explícita+binding+âncora factual; anchoredFileMetadata/contratos FREE não foram ampliados. O importador não emite recibo de origem nem auto-inicializa qualquer domínio.

## Provas PG necessárias após autorização de DDL

- UPDATE/DELETE/TRUNCATE operations recusados, com e sem linhas; nonce/replay original intacto.
- Alterar qualquer coluna imutável de item recusado; demover sem sucessor falha no COMMIT; append+demote+recibo atômicos passam; reviver snapshot e predecessor de outra chave/revisão recusados.
- Alterar freeze/creator/createdAt/id ou pular CAS do header recusado. Header e viewHash recalculados sem operação falham no COMMIT. Header+recibo coerentes na mesma TX passam; rollback não deixa nenhum deles.
- Todas as datas UTC6; target igual em UUID com namespace/A/geração diferentes não satisfaz a FK de domínio. Só222, domínio errado, review pendente e recibo/hash divergente recusam import sem efeito.
- Medido não significa aposentado: retired recusado mesmo com measurement válido. Ausência de retirement real continua bloqueando ativação.
- Dois escritores concorrentes e timeout do orçamento original revertem header/itens/recibo juntos, sem permissões de manutenção que desativem triggers.

Até essas provas, os testes atuais são de contrato, projeção pura e metadados; não são prova de execução dos triggers propostos.
