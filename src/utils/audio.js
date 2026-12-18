// src/utils/audio.js
let audioCtx = null;

function obtenerContexto() {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tocarTono({
  frecuencia = 523.25,
  frecuenciaFinal = null,
  duracion = 0.16,
  tipo = "sine",
  volumen = 0.35,
  retraso = 0,
}) {
  const ctx = obtenerContexto();
  if (!ctx) return;

  const inicio = ctx.currentTime + retraso;
  const fin = inicio + duracion;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = tipo;
  osc.frequency.setValueAtTime(frecuencia, inicio);
  if (frecuenciaFinal) {
    osc.frequency.exponentialRampToValueAtTime(frecuenciaFinal, fin);
  }

  gain.gain.setValueAtTime(0.001, inicio);
  gain.gain.linearRampToValueAtTime(volumen, inicio + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, fin);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(inicio);
  osc.stop(fin);
}

export function reproducirSonido(tipo, habilitado = true) {
  if (!habilitado) return;
  try {
    switch (tipo) {
      case "acierto":
        tocarTono({
          frecuencia: 587.33,
          duracion: 0.12,
          tipo: "sine",
          volumen: 0.35,
          retraso: 0,
        });
        tocarTono({
          frecuencia: 880,
          duracion: 0.18,
          tipo: "sine",
          volumen: 0.35,
          retraso: 0.09,
        });
        break;
      case "error":
        tocarTono({
          frecuencia: 220,
          frecuenciaFinal: 140,
          duracion: 0.25,
          tipo: "triangle",
          volumen: 0.35,
        });
        break;
      case "tick":
        tocarTono({
          frecuencia: 950,
          duracion: 0.05,
          tipo: "sine",
          volumen: 0.2,
        });
        break;
      case "tiempo-fin":
        tocarTono({
          frecuencia: 440,
          duracion: 0.16,
          tipo: "sine",
          volumen: 0.32,
          retraso: 0,
        });
        tocarTono({
          frecuencia: 330,
          duracion: 0.24,
          tipo: "sine",
          volumen: 0.3,
          retraso: 0.14,
        });
        break;
      default:
        break;
    }
  } catch (err) {
    console.warn("No se pudo reproducir el audio:", err);
  }
}