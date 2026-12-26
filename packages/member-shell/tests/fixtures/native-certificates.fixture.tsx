import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { LessonPlayerContextValue } from '../../src/components/lesson-player-context'

GlobalRegistrator.register()
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', { value: true, configurable: true })
const { act } = await import('react'),
  { createRoot } = await import('react-dom/client'),
  { CertificateBlockView } = await import('../../src/components/certificate-block'),
  { useOwnCertificates } = await import('../../src/lib/use-own-certificates'),
  { MaterialsBlockView } = await import('../../src/components/materials-block'),
  { LessonContentLocationProvider } = await import('../../src/components/lesson-content-location'),
  { LessonPlayerProvider } = await import('../../src/components/lesson-player-context')
const id = '11111111-1111-4111-8111-111111111111',
  second = '22222222-2222-4222-8222-222222222222',
  issuedAt = '2026-12-02T12:00:00.123Z',
  certificate = {
    id,
    serial: 'SZ-SINTETICO',
    studentName: 'Pessoa sintética',
    courseTitle: 'Curso concluído',
    courseRef: 'curso',
    completedAt: issuedAt,
    issuedAt,
    revokedAt: null,
  },
  player: LessonPlayerContextValue = {
    lessonId: 'aula',
    courseSlug: 'curso',
    viewerId: 'pessoa',
    viewerWatermark: null,
    initialPositionSeconds: null,
  },
  available = {
    viewMode: 'study',
    certificateId: null,
    eligible: true,
    issued: false,
    revoked: false,
    serial: null,
    issuedAt: null,
    revokedAt: null,
  },
  issued = { ...available, certificateId: id, issued: true, serial: certificate.serial, issuedAt },
  tick = () => new Promise((resolve) => setTimeout(resolve, 5))

/** A tela mais simples que mostra tudo o que a leitura entrega. */
function Lista() {
  const lido = useOwnCertificates()
  if (lido.sessionChanged) return <p>A sessão mudou</p>
  return (
    <>
      {lido.pendingReview ? <p>conferindo</p> : null}
      {lido.certificates?.map((item) => (
        <p key={item.id}>
          {item.courseTitle} {item.studentName} {item.serial}
          {item.available ? null : ' não dá para baixar'}
        </p>
      ))}
      {lido.hasMore ? (
        <button type="button" onClick={lido.loadMore}>
          Carregar mais
        </button>
      ) : null}
    </>
  )
}

async function host() {
  const el = document.createElement('div')
  document.body.append(el)
  const root = createRoot(el)
  return {
    el,
    root,
    close: async () => {
      await act(async () => root.unmount())
      el.remove()
    },
  }
}
function button(el: HTMLElement, label: string) {
  const result = [...el.querySelectorAll('button')].find((item) =>
    item.textContent?.includes(label),
  )
  if (!result) throw new Error(`Botão ausente: ${label}`)
  return result
}
function replaceFetch(send: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>) {
  const before = globalThis.fetch
  globalThis.fetch = Object.assign(send, { preconnect: before.preconnect })
  return () => {
    globalThis.fetch = before
  }
}

test('certificado em prévia não consulta estado nem oferece emissão', async () => {
  const h = await host(),
    calls: string[] = [],
    restore = replaceFetch(async (input) => {
      calls.push(String(input))
      throw new Error('Não deve chamar.')
    })
  try {
    await act(async () => {
      h.root.render(<CertificateBlockView blockId="bloco" content={{ kind: 'certificate' }} />)
      await tick()
    })
    expect(h.el.textContent).toContain('Prévia do certificado')
    expect(h.el.querySelector('button')).toBeNull()
    expect(calls).toEqual([])
  } finally {
    await h.close()
    restore()
  }
})

test('baixar certificado emitido usa GET pelo ID, sem nova emissão', async () => {
  const h = await host(),
    calls: [string, string][] = [],
    restore = replaceFetch(async (input, init) => {
      const path = String(input)
      calls.push([path, init?.method ?? 'GET'])
      return path.endsWith('/download')
        ? new Response('%PDF-1.4 sintético', { headers: { 'content-type': 'application/pdf' } })
        : Response.json(issued)
    }),
    oldClick = HTMLAnchorElement.prototype.click
  let downloads = 0
  HTMLAnchorElement.prototype.click = () => {
    downloads++
  }
  try {
    await act(async () => {
      h.root.render(
        <LessonPlayerProvider value={player}>
          <CertificateBlockView blockId="bloco" content={{ kind: 'certificate' }} />
        </LessonPlayerProvider>,
      )
      await tick()
    })
    await act(async () => {
      button(h.el, 'Baixar').click()
      await tick()
    })
    expect(
      calls.some(
        ([path, method]) => path === `/api/certificates/${id}/download` && method === 'GET',
      ),
    ).toBe(true)
    expect(calls.some(([, method]) => method === 'POST')).toBe(false)
    expect(downloads).toBe(1)
  } finally {
    HTMLAnchorElement.prototype.click = oldClick
    await h.close()
    restore()
  }
})

test('ACK perdido da emissão permite repetir o mesmo alvo e releitura confirma os fatos', async () => {
  const h = await host(),
    posts: string[] = []
  let completed = false
  const restore = replaceFetch(async (input, init) => {
      const path = String(input)
      if (init?.method === 'POST') {
        posts.push(path)
        if (posts.length === 1)
          throw new TypeError('Resposta perdida após confirmação no servidor.')
        completed = true
        return new Response('%PDF-1.4 sintético', {
          headers: { 'content-type': 'application/pdf' },
        })
      }
      return Response.json(completed ? issued : available)
    }),
    oldClick = HTMLAnchorElement.prototype.click
  HTMLAnchorElement.prototype.click = () => {}
  try {
    await act(async () => {
      h.root.render(
        <LessonPlayerProvider value={player}>
          <CertificateBlockView blockId="bloco" content={{ kind: 'certificate' }} />
        </LessonPlayerProvider>,
      )
      await tick()
    })
    await act(async () => {
      button(h.el, 'Baixar meu').click()
      await tick()
    })
    expect(h.el.textContent).toContain('Não foi possível')
    await act(async () => {
      button(h.el, 'Baixar meu').click()
      await tick()
    })
    expect(posts).toHaveLength(2)
    expect(posts[0]).toBe(posts[1])
    expect(h.el.textContent).toContain(certificate.serial)
  } finally {
    HTMLAnchorElement.prototype.click = oldClick
    await h.close()
    restore()
  }
})

test('lista pagina por UTC6, explica pendências e não baixa um certificado revogado', async () => {
  const h = await host(),
    calls: string[] = [],
    cursor = { issuedAt: '2026-12-02T12:00:00.123456Z', id },
    restore = replaceFetch(async (input) => {
      const path = String(input)
      calls.push(path)
      return Response.json(
        path.includes('?')
          ? {
              certificates: [{ ...certificate, id: second, courseTitle: 'Segundo curso' }],
              nextCursor: null,
              legacyState: 'known',
            }
          : {
              certificates: [{ ...certificate, revokedAt: issuedAt }],
              nextCursor: cursor,
              legacyState: 'classification_pending',
            },
      )
    })
  try {
    await act(async () => {
      h.root.render(<Lista />)
      await tick()
    })
    expect(h.el.textContent).toContain('conferindo')
    expect(h.el.textContent).toContain('não dá para baixar')
    await act(async () => {
      button(h.el, 'Carregar mais').click()
      await tick()
    })
    expect(calls[1]).toContain(encodeURIComponent(cursor.issuedAt))
    expect(h.el.textContent).toContain('Segundo curso')
    expect(h.el.textContent).toContain('Curso concluído')
    expect(h.el.textContent).toContain('conferindo')
  } finally {
    await h.close()
    restore()
  }
})

test('resposta tardia após troca de sessão não restaura nome ou certificado anterior', async () => {
  const h = await host(),
    pending = Promise.withResolvers<Response>(),
    restore = replaceFetch(async () => pending.promise)
  try {
    await act(async () => {
      h.root.render(<Lista />)
      await tick()
    })
    await act(async () => {
      window.dispatchEvent(new Event('sz:session-changed'))
      await tick()
    })
    await act(async () => {
      pending.resolve(
        Response.json({ certificates: [certificate], nextCursor: null, legacyState: 'known' }),
      )
      await tick()
    })
    expect(h.el.textContent).toContain('A sessão mudou')
    expect(h.el.textContent).not.toContain(certificate.studentName)
    expect(h.el.textContent).not.toContain(certificate.courseTitle)
  } finally {
    await h.close()
    restore()
  }
})

test('preferência em outra aba não troca a sessão; o sinal real descarta certificados', async () => {
  const h = await host(),
    pending = Promise.withResolvers<Response>(),
    restore = replaceFetch(async () => pending.promise)
  try {
    await act(async () => {
      h.root.render(<Lista />)
    })
    await act(async () => {
      window.dispatchEvent(new StorageEvent('storage', { key: 'sz:scene:sons', newValue: 'nao' }))
    })
    expect(h.el.textContent).not.toContain('A sessão mudou')
    await act(async () => {
      pending.resolve(
        Response.json({ certificates: [certificate], nextCursor: null, legacyState: 'known' }),
      )
    })
    expect(h.el.textContent).toContain(certificate.studentName)
    await act(async () => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'sz:kids:session-change', newValue: 'nova-sessao' }),
      )
    })
    expect(h.el.textContent).toContain('A sessão mudou')
    expect(h.el.textContent).not.toContain(certificate.studentName)
  } finally {
    await h.close()
    restore()
  }
})

test('material da prévia usa só referências do conteúdo e nunca manda evidência de aluno', async () => {
  const h = await host(),
    calls: string[] = [],
    restore = replaceFetch(async (input) => {
      calls.push(String(input))
      return new Response('arquivo')
    }),
    oldClick = HTMLAnchorElement.prototype.click
  HTMLAnchorElement.prototype.click = () => {}
  try {
    await act(async () => {
      h.root.render(
        <LessonContentLocationProvider value={{ courseSlug: 'curso', lessonId: 'aula' }}>
          <MaterialsBlockView
            blockId="bloco"
            content={{
              kind: 'materials',
              items: [
                { id: 'item', kind: 'file', attachmentId: 'anexo', label: 'Arquivo de leitura' },
              ],
            }}
          />
        </LessonContentLocationProvider>,
      )
      await tick()
    })
    await act(async () => {
      button(h.el, 'Arquivo de leitura').click()
      await tick()
    })
    expect(calls).toEqual(['/api/cursos/curso/aulas/aula/anexos/anexo'])
    expect(calls.some((path) => /viewerId|itemId|blockRevision/.test(path))).toBe(false)
  } finally {
    HTMLAnchorElement.prototype.click = oldClick
    await h.close()
    restore()
  }
})

test('download tardio não entrega arquivo depois de sair do alvo ou trocar a sessão', async () => {
  for (const mode of ['target', 'session'] as const) {
    const h = await host(),
      pending = Promise.withResolvers<Response>(),
      oldClick = HTMLAnchorElement.prototype.click,
      restore = replaceFetch(async (input) =>
        String(input).endsWith('/download')
          ? pending.promise
          : Response.json(
              String(input).includes('outro-bloco')
                ? { ...issued, certificateId: second, serial: 'OUTRO-CERTIFICADO' }
                : issued,
            ),
      )
    let saved = 0
    HTMLAnchorElement.prototype.click = () => {
      saved++
    }
    try {
      await act(async () => {
        h.root.render(
          <LessonPlayerProvider value={player}>
            <CertificateBlockView blockId="bloco" content={{ kind: 'certificate' }} />
          </LessonPlayerProvider>,
        )
        await tick()
      })
      await act(async () => {
        button(h.el, 'Baixar').click()
        await tick()
      })
      await act(async () => {
        if (mode === 'target')
          h.root.render(
            <LessonPlayerProvider value={{ ...player, viewerId: 'outra-pessoa' }}>
              <CertificateBlockView blockId="outro-bloco" content={{ kind: 'certificate' }} />
            </LessonPlayerProvider>,
          )
        else window.dispatchEvent(new Event('sz:session-changed'))
        await tick()
      })
      await act(async () => {
        pending.resolve(
          new Response('%PDF-1.4', { headers: { 'content-type': 'application/pdf' } }),
        )
        await tick()
      })
      expect(saved).toBe(0)
      if (mode === 'target') expect(h.el.textContent).not.toContain(certificate.serial)
    } finally {
      HTMLAnchorElement.prototype.click = oldClick
      await h.close()
      restore()
    }
  }
})

test('material que termina após troca de sessão não salva arquivo nem abre nova aba', async () => {
  const h = await host(),
    pending = Promise.withResolvers<Response>(),
    oldClick = HTMLAnchorElement.prototype.click,
    restore = replaceFetch(async () => pending.promise)
  let saved = 0
  HTMLAnchorElement.prototype.click = () => {
    saved++
  }
  try {
    await act(async () => {
      h.root.render(
        <LessonContentLocationProvider value={{ courseSlug: 'curso', lessonId: 'aula' }}>
          <MaterialsBlockView
            blockId="bloco"
            content={{
              kind: 'materials',
              items: [
                { id: 'item', kind: 'file', attachmentId: 'anexo', label: 'Material antigo' },
              ],
            }}
          />
        </LessonContentLocationProvider>,
      )
      await tick()
    })
    await act(async () => {
      button(h.el, 'Material antigo').click()
      await tick()
    })
    await act(async () => {
      window.dispatchEvent(new Event('sz:session-changed'))
      await tick()
    })
    await act(async () => {
      pending.resolve(new Response('arquivo antigo'))
      await tick()
    })
    expect(saved).toBe(0)
    expect(h.el.textContent).toContain('A sessão mudou')
    expect(button(h.el, 'Material antigo').disabled).toBe(true)
  } finally {
    HTMLAnchorElement.prototype.click = oldClick
    await h.close()
    restore()
  }
})
