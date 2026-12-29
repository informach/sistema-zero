import { composeGameTwoDAudioRuntime } from '../game-2d/runtime/audio'

/** Estes efeitos só entram no motor da Cena Viva. Os mapas e jogos publicados mantêm seus bytes. */
export const cenaAudio = composeGameTwoDAudioRuntime(
  `  if (window.addEventListener) {
    // A ativação por toque pode só chegar ao soltar. Destrave antes do clique em Rodar.
    window.addEventListener('pointerup', unlockAudio, true);
  }
  // Duas palmas. Os estalos próximos formam o ataque, seguido de uma cauda curta.
  // Um buffer por contexto, sem usar a sequência aleatória do projeto.
  var _clapBuffer = null;
  function _fxClap() {
    if (_paused) return;
    var ctx = ensureAudio();
    if (!ctx || !_resumeCtx()) return;
    try {
      if (!_clapBuffer) {
        var buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.32), ctx.sampleRate);
        var data = buffer.getChannelData(0), seed = 13, smoothed = 0;
        for (var i = 0; i < data.length; i++) {
          var time = (i / ctx.sampleRate) % 0.16;
          var attack = time < 0.03 ? 0.34 * Math.exp(-180 * (time % 0.01)) : 0;
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          smoothed += 0.48 * (seed / 2147483648 - 1 - smoothed);
          data[i] = smoothed * (attack + 0.20 * Math.exp(-26 * time));
        }
        _clapBuffer = buffer;
      }
      var clap = ctx.createBufferSource();
      clap.buffer = _clapBuffer;
      clap.connect(ctx.destination);
      _startAudioSource(clap, ctx.currentTime);
    } catch (error) {
      // O tom também funciona em navegadores sem suporte a buffers.
      _fxSeq('triangle', [[620, 0, 0.14], [620, 0.16, 0.14]], 0.16);
    }
  }
`,
  `      // Cena Viva: cada som cabe no tempo de um bloco (360 ms).
      case 'cena-clap': _fxClap(); return;
      case 'cena-bell': _fxSeq('sine', [[784, 0, 0.35], [1575, 0, 0.22], [2217, 0, 0.1]], 0.14); return;
      case 'cena-chirp':
        _fxBeep('triangle', 950, 1860, 0.16, 'linear', 0.2);
        _fxSeq('triangle', [[1300, 0.16, 0.19]], 0.2);
        return;
`,
  { respectHostMute: true },
)
