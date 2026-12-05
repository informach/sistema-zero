/**
 * Lote K (K5): o Mural da escola no tablet. O mural de instituição do Hub está contido desde 03/12
 * (decisão da coordenação: responde 503 sem a autoridade institucional de agora), e a borda fecha o
 * Hub para a sessão do crachá. A tela diz isso em texto, sem jogos inventados e sem "Publicar".
 */
export function SchoolMuralView({ institutionName }: { institutionName: string | null }) {
  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="sz-display text-[clamp(2rem,4vw,2.75rem)]">
          {institutionName ? `Mural da ${institutionName}` : 'Mural da escola'}
        </h1>
        <p className="text-muted-foreground text-xl">
          Os jogos que a sua escola publicar. Só quem é da escola vê.
        </p>
      </div>
      <section
        className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-6 shadow-sm"
        aria-labelledby="k5-ainda-nao"
      >
        <h2 id="k5-ainda-nao" className="sz-display text-2xl">
          O mural da escola ainda não abriu
        </h2>
        <p className="text-muted-foreground">
          Por enquanto, os jogos da escola ficam com a professora. Quando o mural abrir, os jogos
          aparecem aqui com o apelido de quem fez, nunca com o nome.
        </p>
      </section>
    </>
  )
}
