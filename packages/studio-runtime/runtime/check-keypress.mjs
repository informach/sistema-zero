// A wall-clock tap can begin and end between software-rendered frames. Deliver
// the real key and observe a native frame while it remains held; never change
// learner state or infer a successful movement from the input itself.
export async function pressKey(page, key, holdMs, paint) {
  try {
    await page.keyboard.down(key)
    await Promise.all([page.waitForTimeout(holdMs), paint()])
  } finally {
    await page.keyboard.up(key)
  }
}

/** Native animation frames in the CDP isolated world, outside learner globals.
 * Preserve the existing 1 s paint bound and distinguish an unavailable frame
 * from a pedagogical failure, even when the page's event loop stops responding.
 */
export async function waitForPaint(probe, frames = 2, timeoutMs = 1000) {
  if (![1, 2].includes(frames) || !Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 1000)
    throw new Error('Limite de observação de quadros inválido.')
  let timer
  try {
    await Promise.race([
      probe.isolated(
        `new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Não foi possível observar quadros do jogo.')), ${timeoutMs});
        let remaining = ${frames};
        function frame() {
          if (--remaining === 0) { clearTimeout(timer); resolve(true) }
          else requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame);
      })`,
        timeoutMs,
      ),
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('Não foi possível observar quadros do jogo.')),
          timeoutMs,
        )
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}
