// O robô e o copo dividem a última casa quando a missão termina.
function cozinha(x, y, trail) {
  const fim = x === 2 && y === 1
  return (
    '<svg class="tab" viewBox="0 0 300 194" role="img" aria-label="Robô na coluna ' +
    (x + 1) +
    ', linha ' +
    (y + 1) +
    (fim ? ', junto ao copo' : '') +
    '"><rect width="300" height="194" fill="#cee9e6"/><path d="M102 4V190M197 4V190M4 95H296" stroke="white" stroke-width="4"/><path class="passos" d="' +
    trail +
    '" stroke="#00685b" stroke-width="5" fill="none" stroke-dasharray="5 5"/><rect x="117" y="113" width="66" height="60" rx="5" stroke="#743811" stroke-width="2" fill="#ad522d"/><path d="M123 120L177 166M177 120L123 166" stroke="#f7b365" stroke-width="7"/><g transform="' +
    (fim ? 'translate(82 36) scale(.75)' : '') +
    '"><path d="M224 120H266L259 170H231Z" stroke="#1e4355" fill="#fff" stroke-width="3"/><path d="M229 135H261L257 166H233Z" fill="#51bfd5"/></g><g class="robo" transform="translate(' +
    (fim ? 219 : 55 + 95 * x) +
    ' ' +
    (47 + 95 * y) +
    ') scale(' +
    (fim ? 0.69 : 1) +
    ')"><path d="M0 0V-28" stroke="#19374d" stroke-width="4"/><circle cy="-28" r="6" fill="#e45538"/><rect x="-28" y="-17" width="56" height="42" rx="12" fill="#162f56" stroke="#5495cd" stroke-width="3"/><circle cx="-12" r="7" fill="white"/><circle cx="12" r="7" fill="white"/><path d="M-6 13H6" stroke="#ffc745" stroke-width="4"/></g></svg>'
  )
}
