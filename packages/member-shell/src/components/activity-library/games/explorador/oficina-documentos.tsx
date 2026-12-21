import {
  CalendarDays,
  Check,
  CloudOff,
  FileText,
  Globe,
  LockKeyhole,
  MessageSquare,
  ShieldCheck,
  UserRound,
  Wifi,
  WifiOff,
} from 'lucide-react'
import type { Cenario, Plano, Quadro } from './oficina-simulador'
export function Documento({ c, p, q, passo }: { c: Cenario; p: Plano; q: Quadro; passo: number }) {
  const [a = -1, b = -1, d = -1] = p
  const item = (i: number) => c.grupos[i]?.opcoes[p[i] ?? -1] ?? 'A definir'
  const escolha = (i: number) => !passo || q.foco >= i
  switch (c.cena) {
    case 'arquivo': {
      const semRede = passo >= 2
      const nome = semRede && b === 1
      return (
        <section className="of-folha" aria-label="Consulta simulada">
          <header>
            {semRede ? <WifiOff /> : <Wifi />}
            {semRede ? 'Sem conexão' : 'Com conexão'}
          </header>
          <div className="of-pastas">
            {[0, 1].map((i) => {
              const escolhido = a === i
              const aberto = escolhido && passo > 0 && !nome
              return (
                <div key={i} data-marcado={escolhido}>
                  {i ? <FileText /> : <Globe />}
                  <b>{i ? 'Aviso.pdf' : 'Site da oficina'}</b>
                  {aberto && semRede && !i ? (
                    <span>
                      <CloudOff /> Sem acesso
                    </span>
                  ) : aberto ? (
                    <strong>Sexta e sábado • 10 h</strong>
                  ) : (
                    <span>
                      {i
                        ? escolhido
                          ? 'Pasta local'
                          : 'Baixar cópia'
                        : escolhido
                          ? 'Link salvo'
                          : 'Salvar link'}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )
    }
    case 'versao':
      return (
        <section className="of-folha" aria-label="Arquivos da oficina">
          <header>
            <FileText />
            Pasta da oficina
          </header>
          {passo === 2
            ? q.itens.map((x) => <p key={x}>{x}</p>)
            : ['Aviso.pdf • sexta e sábado', 'Agenda v1 • sexta e sábado', 'Agenda v2 • sexta'].map(
                (x, i) => (
                  <p key={x} data-marcado={a === i}>
                    {x}
                    {a === i && <Check />}
                  </p>
                ),
              )}
        </section>
      )
    case 'minimo':
      return (
        <section className="of-folha" aria-label="Ficha simulada">
          <header>
            {escolha(1) && b === 0 ? <Globe /> : <LockKeyhole />}
            {escolha(1) ? item(1) : 'Acesso a definir'}
          </header>
          <p>
            <UserRound />
            Senha de atendimento • {a < 0 ? '…' : '33'}
          </p>
          <p>
            <CalendarDays />
            Turno • {a < 0 ? '…' : 'Manhã'}
          </p>
          {a === 1 && <p data-marcado="true">Documento e saúde • campos extras</p>}
        </section>
      )
    case 'apoio':
      return (
        <section className="of-folha" aria-label="Mensagem simulada">
          <header>
            <MessageSquare />
            Contato desconhecido
          </header>
          <p>“Envie seu código para liberar a agenda.”</p>
          <p data-marcado="true">
            {a === 1 ? <ShieldCheck /> : <LockKeyhole />}
            {a < 0 ? 'Código • • • •' : a ? 'Código protegido' : 'Código compartilhado'}
          </p>
          {escolha(1) && b >= 0 && <p>{b ? 'Link da mensagem' : 'Ajuda no aplicativo oficial'}</p>}
        </section>
      )
    case 'ia':
      return (
        <section className="of-folha" aria-label="Revisão do resumo automático">
          <header>
            <FileText />
            Aviso em revisão
          </header>
          <p data-marcado={a === 1}>Resumo automático • 10 vagas</p>
          <p data-marcado={a === 0}>Registro • 8 lugares e 2 reservas</p>
          {escolha(1) && b >= 0 && (
            <p>
              <strong>Seu aviso • {item(1)} vagas disponíveis</strong>
            </p>
          )}
          {escolha(2) && d === 1 && <p>Rascunho automático com revisão humana</p>}
        </section>
      )
    case 'boletim':
      return (
        <section className="of-folha" aria-label="Prévia da correção">
          <header>
            <MessageSquare />
            {escolha(2) && d >= 0 ? item(2) : 'Rascunho'}
          </header>
          <p>Horário anterior • 9 h</p>
          <p data-marcado="true">
            {a < 0 ? 'Novo horário a definir' : 'Oficina de reparos • ' + item(0)}
          </p>
          {escolha(1) && b >= 0 && (
            <p>{b ? 'Áudio sem transcrição' : 'Texto e áudio • Fonte • ata de hoje'}</p>
          )}
        </section>
      )
    default:
      return null
  }
}
