import { useState, useEffect } from "react";
import {
  Check,
  X,
  Clock,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  Play,
  BookOpen,
  AlertCircle,
  ChevronRight,
  Flame,
  BarChart3,
  GraduationCap,
  Eye,
  Trash2,
  CheckCircle2,
  Layers,
  User,
} from "lucide-react";
import preguntasData from "./data/preguntas.json";

const TIEMPO_PREGUNTA = 8;
const DURACION_SIMULACRO_SEG = 120 * 60;
const PREGUNTAS_POR_SESION = 60;
const MINIMO_APROBACION = 36;
const STORAGE_KEY_STATS = "os10_estadisticas_v2";

const TEMARIO_POR_AREA = [
  {
    area: "Legal y Normativa",
    resumen:
      "Ley N° 21.659, Reglamento D.S. N° 209, roles de la Subsecretaría vs. Carabineros, procedimiento penal, DD.HH., privacidad y Ley N° 21.675.",
    tematicas: [
      {
        nombre: "Seguridad privada",
        unidades: [
          "Roles institucionales, autorización/acreditación y fiscalización",
          "Vigencia de certificaciones, requisitos y prohibiciones del personal",
          "Eventos masivos (Decreto N° 208) y resguardo normativo",
        ],
      },
      {
        nombre: "Derecho penal",
        unidades: [
          "Legítima defensa (propia, parientes y extraños)",
          "Agravantes, deber de reserva y delitos en el ejercicio del rol",
        ],
      },
      {
        nombre: "Detención y procedimiento",
        unidades: [
          "Deber de denuncia dentro de 24 horas y coordinación policial",
          "Conservación y resguardo del sitio del suceso",
        ],
      },
      {
        nombre: "Constitución y DD.HH.",
        unidades: [
          "Definiciones, principios y trato digno (Ley N° 21.675)",
          "No victimización secundaria y protección a personas vulnerables",
        ],
      },
    ],
  },
  {
    area: "Técnica y Operativa",
    resumen:
      "Control de accesos, rondas, resguardo de instalaciones, sistemas de alarmas/CCTV y protocolos de telecomunicaciones.",
    tematicas: [
      {
        nombre: "Seguridad de instalaciones",
        unidades: [
          "Control de accesos, registros y rondas preventivas",
          "Actuación preventiva y resguardo físico de recintos",
        ],
      },
      {
        nombre: "Vigilancia y comunicaciones",
        unidades: [
          "Operación de CCTV, alarmas y protocolos de comunicación",
          "Confidencialidad y resguardo de registros e información",
        ],
      },
    ],
  },
  {
    area: "Prevención y Apoyo",
    resumen:
      "Prevención de riesgos laborales, control de emergencias e incendios, evacuación y primeros auxilios.",
    tematicas: [
      {
        nombre: "Primeros auxilios",
        unidades: [
          "Evaluación inicial, seguridad de la escena y signos vitales",
          "Contención básica física y emocional ante crisis",
        ],
      },
      {
        nombre: "Incendios y emergencias",
        unidades: [
          "Principios de prevención, extinción y planes de evacuación",
          "Coordinación con equipos de emergencia",
        ],
      },
    ],
  },
  {
    area: "Operación Defensiva",
    resumen:
      "Criterios de proporcionalidad, autocontrol, distancia preventiva y uso regulado de elementos defensivos.",
    tematicas: [
      {
        nombre: "Elementos defensivos y contención",
        unidades: [
          "Límites legales, proporcionalidad y resguardo de integridad",
          "Prevención de excesos y cumplimiento del marco normativo",
        ],
      },
    ],
  },
];

const TEMAS_BASE = TEMARIO_POR_AREA.flatMap((bloque) =>
  bloque.tematicas.map((t) => t.nombre)
);

const estadoInicialStats = {
  respondidas: 0,
  correctas: 0,
  rachaActual: 0,
  mejorRacha: 0,
  aciertosPorPregunta: {},
  erroresPorPregunta: {},
  historialSimulacros: [],
};

function mezclarPreguntas(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export default function App() {
  const [vista, setVista] = useState("menu");
  const [modoQuiz, setModoQuiz] = useState("estudio");
  const [areaFiltro, setAreaFiltro] = useState("Todas");
  const [areaTemarioActiva, setAreaTemarioActiva] = useState("Todas");
  const [mazoSimulacro, setMazoSimulacro] = useState([]);

  const [stats, setStats] = useState(() => {
    try {
      const guardado = localStorage.getItem(STORAGE_KEY_STATS);
      if (!guardado) return estadoInicialStats;
      const parsed = JSON.parse(guardado);
      return {
        ...estadoInicialStats,
        ...parsed,
        aciertosPorPregunta: parsed.aciertosPorPregunta || {},
        erroresPorPregunta: parsed.erroresPorPregunta || {},
        historialSimulacros: parsed.historialSimulacros || [],
      };
    } catch {
      return estadoInicialStats;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_STATS, JSON.stringify(stats));
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }, [stats]);

  const preguntasConError = preguntasData.filter(
    (p) => Boolean(stats.erroresPorPregunta?.[p.id])
  );

  const preguntasFiltradas = preguntasData.filter((p) => {
    if (modoQuiz === "repaso") {
      return Boolean(stats.erroresPorPregunta?.[p.id]);
    }
    if (areaFiltro === "Todas") return true;
    return (
      p.area === areaFiltro ||
      p.tematica === areaFiltro ||
      p.materia === areaFiltro
    );
  });

  const listaActiva =
    modoQuiz === "simulacro"
      ? mazoSimulacro
      : modoQuiz === "repaso"
      ? preguntasFiltradas
      : preguntasFiltradas.length > 0
      ? preguntasFiltradas
      : preguntasData;

  const [indice, setIndice] = useState(0);
  const [segundos, setSegundos] = useState(TIEMPO_PREGUNTA);
  const [tiempoTotalRestante, setTiempoTotalRestante] = useState(
    DURACION_SIMULACRO_SEG
  );
  const [seleccion, setSeleccion] = useState(null);
  const [revelado, setRevelado] = useState(false);
  const [respuestasRegistradas, setRespuestasRegistradas] = useState([]);

  const pregunta =
    listaActiva.length > 0 ? listaActiva[indice % listaActiva.length] : null;
  const progreso =
    listaActiva.length > 0
      ? Math.round((((indice % listaActiva.length) + 1) / listaActiva.length) * 100)
      : 0;

  useEffect(() => {
    if (
      vista !== "quiz" ||
      modoQuiz === "simulacro" ||
      modoQuiz === "estudio" ||
      revelado ||
      !pregunta
    ) {
      return;
    }
    if (segundos <= 0) {
      setRevelado(true);
      return;
    }
    const timer = setInterval(() => {
      setSegundos((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [vista, modoQuiz, segundos, revelado, pregunta]);

  useEffect(() => {
    if (vista !== "quiz" || modoQuiz !== "simulacro") return;
    if (tiempoTotalRestante <= 0) {
      finalizarSimulacro(respuestasRegistradas);
      return;
    }
    const timer = setInterval(() => {
      setTiempoTotalRestante((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [vista, modoQuiz, tiempoTotalRestante, respuestasRegistradas]);

  const registrarRespuestaEnStats = (preguntaObj, respuestaDada, esCorrecta) => {
    setStats((prev) => {
      const nuevaRacha = esCorrecta ? prev.rachaActual + 1 : 0;
      const nuevosAciertos = { ...prev.aciertosPorPregunta };
      const nuevosErrores = { ...prev.erroresPorPregunta };

      if (preguntaObj?.id != null) {
        if (esCorrecta) {
          nuevosAciertos[preguntaObj.id] = true;
          delete nuevosErrores[preguntaObj.id];
        } else {
          const previoError = nuevosErrores[preguntaObj.id];
          nuevosErrores[preguntaObj.id] = {
            ultimaRespuesta: respuestaDada,
            vecesFallada: (previoError?.vecesFallada || 0) + 1,
          };
        }
      }

      return {
        ...prev,
        respondidas: prev.respondidas + 1,
        correctas: prev.correctas + (esCorrecta ? 1 : 0),
        rachaActual: nuevaRacha,
        mejorRacha: Math.max(prev.mejorRacha, nuevaRacha),
        aciertosPorPregunta: nuevosAciertos,
        erroresPorPregunta: nuevosErrores,
      };
    });
  };

  const comenzarSimulacroReal = () => {
    const seleccionadas = mezclarPreguntas(preguntasData).slice(
      0,
      PREGUNTAS_POR_SESION
    );
    setMazoSimulacro(seleccionadas);
    setModoQuiz("simulacro");
    setAreaFiltro("Todas");
    setIndice(0);
    setSeleccion(null);
    setRevelado(false);
    setRespuestasRegistradas([]);
    setTiempoTotalRestante(DURACION_SIMULACRO_SEG);
    setVista("quiz");
  };

  const iniciarQuiz = (modo = "estudio", filtro = "Todas") => {
    setModoQuiz(modo);
    setAreaFiltro(filtro);
    setIndice(0);
    setSegundos(TIEMPO_PREGUNTA);
    setSeleccion(null);
    setRevelado(false);
    setRespuestasRegistradas([]);
    setVista("quiz");
  };

  const finalizarSimulacro = (registros) => {
    const totalEval = Math.max(1, listaActiva.length || registros.length);
    const aciertos = registros.filter((r) => r.esCorrecta).length;
    const pct = Math.round((aciertos / totalEval) * 100);
    const ahora = new Date();
    const fechaFormateada = `${String(ahora.getDate()).padStart(2, "0")}/${String(
      ahora.getMonth() + 1
    ).padStart(2, "0")}/${ahora.getFullYear()} ${String(
      ahora.getHours()
    ).padStart(2, "0")}:${String(ahora.getMinutes()).padStart(2, "0")}`;

    const nuevoResultado = {
      fecha: fechaFormateada,
      porcentaje: pct,
      correctas: aciertos,
      total: totalEval,
    };

    setStats((prev) => ({
      ...prev,
      historialSimulacros: [nuevoResultado, ...prev.historialSimulacros].slice(
        0,
        10
      ),
    }));
    setVista("resultado");
  };

  const responder = (valor) => {
    if (!pregunta) return;
    if (modoQuiz === "simulacro") {
      if (seleccion !== null) return;
      const esCorrecta = valor === pregunta.respuestaCorrecta;
      registrarRespuestaEnStats(pregunta, valor, esCorrecta);
      setSeleccion(valor);
      setRespuestasRegistradas((prev) => [
        ...prev,
        {
          id: pregunta.id ?? indice,
          enunciado: pregunta.enunciado,
          respuestaUsuario: valor,
          respuestaCorrecta: pregunta.respuestaCorrecta,
          esCorrecta,
          explicacion: pregunta.explicacion,
        },
      ]);
      return;
    }

    if (revelado) return;
    const esCorrecta = valor === pregunta.respuestaCorrecta;
    registrarRespuestaEnStats(pregunta, valor, esCorrecta);
    setSeleccion(valor);
    setRevelado(true);
  };

  const revelarDirectoEnEstudio = () => {
    if (revelado) return;
    setSeleccion(null);
    setRevelado(true);
  };

  const reiniciarPregunta = () => {
    setSegundos(TIEMPO_PREGUNTA);
    setSeleccion(null);
    setRevelado(false);
  };

  const anteriorPregunta = () => {
    if (listaActiva.length === 0) return;
    setIndice((prev) => (prev - 1 + listaActiva.length) % listaActiva.length);
    setSegundos(TIEMPO_PREGUNTA);
    setSeleccion(null);
    setRevelado(false);
  };

  const siguientePregunta = () => {
    if (listaActiva.length === 0) return;
    if (modoQuiz === "simulacro" && indice + 1 >= listaActiva.length) {
      finalizarSimulacro(respuestasRegistradas);
      return;
    }
    setIndice((prev) => (prev + 1) % listaActiva.length);
    setSegundos(TIEMPO_PREGUNTA);
    setSeleccion(null);
    setRevelado(false);
  };

  const limpiarErroresGuardados = () => {
    setStats((prev) => ({
      ...prev,
      erroresPorPregunta: {},
    }));
  };

  const reiniciarEstadisticas = () => {
    setStats({
      respondidas: 0,
      correctas: 0,
      rachaActual: 0,
      mejorRacha: 0,
      aciertosPorPregunta: {},
      erroresPorPregunta: {},
      historialSimulacros: [],
    });
  };

  const obtenerEstadoBoton = (valorBoton) => {
    if (modoQuiz === "simulacro") {
      if (seleccion === valorBoton) {
        return "bg-gold/20 border-gold text-gold";
      }
      return "bg-surface border-surfaceBorder text-ink hover:border-gold/60";
    }

    if (!revelado) {
      return "bg-surface border-surfaceBorder text-ink hover:border-gold/60";
    }
    if (valorBoton === pregunta?.respuestaCorrecta) {
      return "bg-ok-bg border-ok-border text-ok-text shadow-[0_0_20px_rgba(34,110,93,0.35)]";
    }
    if (seleccion === valorBoton || (seleccion === null && modoQuiz !== "estudio")) {
      return "bg-err-bg border-err-border text-err-text";
    }
    return "bg-surface/60 border-surfaceBorder text-ink-muted opacity-50";
  };

  const formatearCronometro = (totalSeg) => {
    const mins = Math.floor(totalSeg / 60);
    const secs = totalSeg % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const precisionGlobal =
    stats.respondidas > 0
      ? Math.round((stats.correctas / stats.respondidas) * 100)
      : 0;

  const ultimoSimulacro = stats.historialSimulacros[0] || {
    fecha: "Sin simulacros aún",
    porcentaje: 0,
    correctas: 0,
    total: PREGUNTAS_POR_SESION,
  };

  const bloquesTemarioVisibles =
    areaTemarioActiva === "Todas"
      ? TEMARIO_POR_AREA
      : TEMARIO_POR_AREA.filter((b) => b.area === areaTemarioActiva);

  const radioAnillo = 42;
  const circunferencia = 2 * Math.PI * radioAnillo;
  const offsetAnillo =
    circunferencia - (segundos / TIEMPO_PREGUNTA) * circunferencia;

  return (
    <div className="min-h-screen bg-[#070B14] flex flex-col items-center justify-center p-3 sm:p-5">
      {/* MENÚ PRINCIPAL */}
      {vista === "menu" && (
        <div className="relative w-full max-w-[1080px] overflow-hidden bg-gradient-to-b from-[#0C1220] to-[#080C16] border border-gold/25 rounded-3xl shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
          <div className="absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_top,rgba(212,175,55,0.14),transparent_70%)] pointer-events-none" />
          <div className="absolute inset-x-0 top-0 h-44 bg-dot-pattern pointer-events-none opacity-75" />

          {/* HEADER */}
          <header className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-7 py-4 border-b border-white/10 bg-[#0B101B]/90 backdrop-blur-sm">
            <button
              onClick={() => setVista("menu")}
              className="flex items-center gap-3 text-left group"
            >
              <div className="relative shrink-0">
                <img
                  src="/logo-os10.png"
                  alt="Logo TestOS10.cl"
                  className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl object-cover border border-gold/60 shadow-[0_0_18px_rgba(212,175,55,0.25)] group-hover:scale-[1.02] transition"
                />
              </div>
              <div className="flex flex-col">
                <span className="text-lg sm:text-xl font-black tracking-tight text-ink leading-none">
                  Test<span className="text-gold">OS10</span>.cl
                </span>
                <span className="text-[11px] sm:text-xs text-ink-muted mt-1">
                  Portal de Preparación Oficial · Ley N° 21.659
                </span>
              </div>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setVista("simulacro-intro")}
                className="px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-b from-[#E5C158] to-[#C5A059] text-canvasDeep font-extrabold text-xs sm:text-sm hover:brightness-110 transition shadow-[0_4px_16px_rgba(212,175,55,0.28)]"
              >
                Simulacro
              </button>

              <button
                onClick={() => setVista("estadisticas")}
                title="Estadísticas"
                aria-label="Estadísticas"
                className="hidden sm:flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-surface/90 hover:bg-surface border border-white/10 hover:border-gold/40 text-ink-muted hover:text-gold transition"
              >
                <User className="w-4 h-4" />
                <BarChart3 className="w-4 h-4" />
              </button>
            </div>
          </header>

          <div className="relative z-10 p-5 sm:p-7 md:p-9 flex flex-col gap-6">
            {/* HERO BANNER */}
            <section className="rounded-2xl bg-gradient-to-r from-[#122622] via-[#121927] to-[#1D170E] border border-gold/25 p-6 sm:p-8 text-center flex flex-col items-center gap-3.5 shadow-inner">
              <span className="px-3.5 py-1 rounded-full bg-ok-bg/90 text-ok-text border border-ok-border text-[11px] font-bold tracking-widest uppercase">
                LEY 21.659 · REGLAMENTO D.S. N° 209
              </span>

              <h1 className="text-2xl sm:text-4xl md:text-[42px] font-black tracking-tight text-ink uppercase leading-[1.1]">
                PRUEBA TEST <span className="text-gold">OS-10</span> DE GUARDIA ONLINE
              </h1>

              <p className="text-xs sm:text-sm md:text-base text-ink-muted max-w-2xl leading-relaxed">
                Estudia por temario o Modo Estudio, rinde un Simulacro cronometrado y repasa tus errores con explicación legal. Aprobación referencial: 60% (36/60).
              </p>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={() => setVista("simulacro-intro")}
                  className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 rounded-xl bg-gradient-to-b from-[#E5C158] to-[#C5A059] text-canvasDeep font-extrabold text-xs sm:text-sm hover:brightness-110 transition shadow-[0_4px_18px_rgba(212,175,55,0.25)]"
                >
                  <Play className="w-4 h-4 fill-current" /> Ir a Simulacro
                </button>
                <button
                  onClick={() => setVista("estudio-selector")}
                  className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 rounded-xl bg-canvas/85 border border-gold/45 text-gold font-bold text-xs sm:text-sm hover:bg-gold/10 transition"
                >
                  <GraduationCap className="w-4 h-4" /> Modo Estudio
                </button>
              </div>
            </section>

            {/* BIENVENIDA Y CONTADORES */}
            <section className="bg-surface/85 border border-white/10 rounded-2xl p-5 sm:p-6 flex flex-col gap-5">
              <div className="text-center">
                <h2 className="text-xl sm:text-2xl font-extrabold text-ink">
                  ¡Bienvenido al <span className="text-gold">Test de Práctica</span>!
                </h2>
                <p className="text-xs sm:text-sm text-ink-muted mt-1">
                  Explora el temario por áreas, refuerza tus fallos en Repaso de Errores y mide tus estadísticas.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-canvas/90 border border-gold/30 rounded-xl p-5 text-center">
                  <div className="text-3xl sm:text-4xl font-black text-gold tabular-nums">
                    {preguntasData.length}
                  </div>
                  <div className="text-xs text-ink-muted mt-1">
                    Preguntas cargadas en tu banco actual
                  </div>
                </div>

                <div className="bg-canvas/90 border border-white/10 rounded-xl p-5 text-center">
                  <div className="text-3xl sm:text-4xl font-black text-ok-text tabular-nums">
                    {PREGUNTAS_POR_SESION}
                  </div>
                  <div className="text-xs text-ink-muted mt-1">
                    Preguntas por evaluación oficial (60% mín.)
                  </div>
                </div>
              </div>
            </section>

            {/* 5 ACCESOS RÁPIDOS */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              <button
                onClick={() => setVista("estudio-selector")}
                className="text-left bg-surface/85 hover:bg-surface border border-white/10 hover:border-gold/50 rounded-2xl p-4 flex items-center justify-between gap-2 transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="p-2.5 rounded-xl bg-gold/15 text-gold shrink-0">
                    <GraduationCap className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-ink group-hover:text-gold transition truncate">
                      Modo Estudio
                    </h3>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-canvas text-[11px] text-ink-muted border border-white/5">
                      Sin reloj
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-ink-muted group-hover:text-gold shrink-0" />
              </button>

              <button
                onClick={() => setVista("simulacro-intro")}
                className="text-left bg-surface/85 hover:bg-surface border border-white/10 hover:border-gold/50 rounded-2xl p-4 flex items-center justify-between gap-2 transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="p-2.5 rounded-xl bg-gold/15 text-gold shrink-0">
                    <Play className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-ink group-hover:text-gold transition truncate">
                      Simulacro
                    </h3>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-ok-bg/60 text-[11px] text-ok-text border border-ok-border/50">
                      Con tiempo (120 min)
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-ink-muted group-hover:text-gold shrink-0" />
              </button>

              <button
                onClick={() => setVista("temario")}
                className="text-left bg-surface/85 hover:bg-surface border border-white/10 hover:border-gold/50 rounded-2xl p-4 flex items-center justify-between gap-2 transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="p-2.5 rounded-xl bg-gold/15 text-gold shrink-0">
                    <Layers className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-ink group-hover:text-gold transition truncate">
                      Temario
                    </h3>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-canvas text-[11px] text-ink-muted border border-white/5">
                      Áreas y unidades
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-ink-muted group-hover:text-gold shrink-0" />
              </button>

              <button
                onClick={() => setVista("repaso-panel")}
                className="text-left bg-surface/85 hover:bg-surface border border-white/10 hover:border-err-border rounded-2xl p-4 flex items-center justify-between gap-2 transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="p-2.5 rounded-xl bg-err-bg text-err-text shrink-0">
                    <AlertCircle className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-ink group-hover:text-err-text transition truncate">
                      Errores
                    </h3>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-gold/15 text-[11px] font-semibold text-gold border border-gold/30">
                      {preguntasConError.length} pendientes
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-ink-muted group-hover:text-err-text shrink-0" />
              </button>

              <button
                onClick={() => setVista("estadisticas")}
                className="text-left bg-surface/85 hover:bg-surface border border-white/10 hover:border-gold/50 rounded-2xl p-4 flex items-center justify-between gap-2 transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="p-2.5 rounded-xl bg-gold/15 text-gold shrink-0">
                    <BarChart3 className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-ink group-hover:text-gold transition truncate">
                      Estadísticas
                    </h3>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-canvas text-[11px] text-ink-muted border border-white/5">
                      {precisionGlobal}% precisión
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-ink-muted group-hover:text-gold shrink-0" />
              </button>
            </section>
          </div>
        </div>
      )}

      {/* APARTADO DE TEMARIO POR ÁREA Y TEMÁTICA */}
      {vista === "temario" && (
        <div className="relative w-full max-w-[980px] overflow-hidden bg-gradient-to-b from-canvas to-canvasDeep border border-surfaceBorder rounded-3xl shadow-2xl">
          <div className="absolute inset-x-0 top-0 h-40 bg-dot-pattern pointer-events-none opacity-80" />

          <header className="relative z-10 flex items-center justify-between px-5 sm:px-8 py-4 border-b border-surfaceBorder bg-surface/80">
            <button
              onClick={() => setVista("menu")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gold/40 text-gold text-xs font-semibold hover:bg-gold/10 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Volver
            </button>
            <span className="text-xs font-bold tracking-widest uppercase text-gold inline-flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" /> TEMARIO OS10 · ÁREAS Y UNIDADES
            </span>
            <button
              onClick={() => iniciarQuiz("estudio", "Todas")}
              className="px-3.5 py-1.5 rounded-lg bg-gold text-canvasDeep font-bold text-xs hover:bg-gold-bright transition"
            >
              Estudiar todo
            </button>
          </header>

          <div className="relative z-10 p-5 sm:p-8 flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setAreaTemarioActiva("Todas")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
                  areaTemarioActiva === "Todas"
                    ? "bg-gold text-canvasDeep border-gold"
                    : "bg-surface text-ink-muted border-surfaceBorder hover:text-ink"
                }`}
              >
                Todas las áreas ({TEMARIO_POR_AREA.length})
              </button>
              {TEMARIO_POR_AREA.map((bloque) => (
                <button
                  key={bloque.area}
                  onClick={() => setAreaTemarioActiva(bloque.area)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
                    areaTemarioActiva === bloque.area
                      ? "bg-gold text-canvasDeep border-gold"
                      : "bg-surface text-ink-muted border-surfaceBorder hover:text-ink"
                  }`}
                >
                  {bloque.area}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-5">
              {bloquesTemarioVisibles.map((bloque) => (
                <section
                  key={bloque.area}
                  className="bg-surface/90 border border-surfaceBorder rounded-2xl p-5 md:p-6 flex flex-col gap-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-surfaceBorder/70 pb-3.5">
                    <div>
                      <h2 className="text-lg md:text-xl font-extrabold text-ink">
                        {bloque.area}
                      </h2>
                      <p className="text-xs text-ink-muted mt-0.5">
                        {bloque.resumen}
                      </p>
                    </div>
                    <button
                      onClick={() => iniciarQuiz("estudio", bloque.area)}
                      className="shrink-0 self-start sm:self-auto px-3.5 py-2 rounded-xl bg-canvas border border-gold/40 text-gold hover:bg-gold/10 text-xs font-bold transition"
                    >
                      Estudiar área →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {bloque.tematicas.map((tema) => {
                      const preguntasTema = preguntasData.filter(
                        (p) => (p.tematica || p.materia) === tema.nombre
                      );
                      const dominadasTema = preguntasTema.filter(
                        (p) => stats.aciertosPorPregunta[p.id]
                      ).length;

                      return (
                        <div
                          key={tema.nombre}
                          className="bg-canvas/80 border border-surfaceBorder/80 rounded-xl p-4 flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <h3 className="text-sm font-bold text-ink">
                                {tema.nombre}
                              </h3>
                              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-surface border border-surfaceBorder text-gold tabular-nums">
                                {preguntasTema.length} preg. · {dominadasTema} dom.
                              </span>
                            </div>

                            <ul className="space-y-1.5 text-xs text-ink-muted">
                              {tema.unidades.map((unidad) => (
                                <li key={unidad} className="flex items-start gap-2">
                                  <span className="w-1.5 h-1.5 rounded-full bg-gold mt-1.5 shrink-0" />
                                  <span>{unidad}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <button
                            onClick={() => iniciarQuiz("estudio", tema.nombre)}
                            className="w-full py-2 rounded-lg bg-surface hover:bg-gold/15 border border-surfaceBorder hover:border-gold/40 text-xs font-bold text-ink hover:text-gold transition flex items-center justify-center gap-1.5"
                          >
                            <GraduationCap className="w-3.5 h-3.5" />
                            <span>Practicar en Modo Estudio</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* APARTADO DE REPASO DE ERRORES */}
      {vista === "repaso-panel" && (
        <div className="relative w-full max-w-[920px] overflow-hidden bg-gradient-to-b from-canvas to-canvasDeep border border-surfaceBorder rounded-3xl shadow-2xl">
          <div className="absolute inset-x-0 top-0 h-40 bg-dot-pattern pointer-events-none opacity-80" />

          <header className="relative z-10 flex items-center justify-between px-5 sm:px-8 py-4 border-b border-surfaceBorder bg-surface/80">
            <button
              onClick={() => setVista("menu")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gold/40 text-gold text-xs font-semibold hover:bg-gold/10 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Volver
            </button>
            <span className="text-xs font-bold tracking-widest uppercase text-err-text">
              REPASO DE ERRORES
            </span>
            {preguntasConError.length > 0 ? (
              <button
                onClick={limpiarErroresGuardados}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-surfaceBorder text-ink-muted hover:text-err-text hover:border-err-border text-xs transition"
              >
                <Trash2 className="w-3.5 h-3.5" /> Vaciar lista
              </button>
            ) : (
              <span className="text-xs text-ink-muted">0 pendientes</span>
            )}
          </header>

          <div className="relative z-10 p-5 sm:p-8 flex flex-col gap-6">
            <section className="bg-surface/90 border border-surfaceBorder rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-xl md:text-2xl font-extrabold text-ink">
                  Preguntas por <span className="text-err-text">reforzar</span>
                </h1>
                <p className="text-xs md:text-sm text-ink-muted mt-1">
                  Aquí se reúnen las preguntas donde fallaste. Al responderlas correctamente, salen de la lista.
                </p>
              </div>
              {preguntasConError.length > 0 && (
                <button
                  onClick={() => iniciarQuiz("repaso", "Todas")}
                  className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gold text-canvasDeep font-bold text-sm hover:bg-gold-bright transition"
                >
                  <Play className="w-4 h-4 fill-current" /> Practicar errores ({preguntasConError.length})
                </button>
              )}
            </section>

            {preguntasConError.length === 0 ? (
              <div className="bg-surface/85 border border-ok-border/50 rounded-2xl p-8 text-center flex flex-col items-center gap-3">
                <CheckCircle2 className="w-10 h-10 text-ok-text" />
                <h2 className="text-lg font-extrabold text-ink">
                  ¡No tienes errores pendientes!
                </h2>
                <p className="text-xs md:text-sm text-ink-muted max-w-md">
                  Responde preguntas en Modo Estudio o Simulacro; si fallas alguna, aparecerá aquí para repasarla con su fundamento legal.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => setVista("estudio-selector")}
                    className="px-4 py-2 rounded-xl bg-gold text-canvasDeep font-bold text-xs hover:bg-gold-bright transition"
                  >
                    Ir a Modo Estudio
                  </button>
                  <button
                    onClick={() => setVista("simulacro-intro")}
                    className="px-4 py-2 rounded-xl bg-canvas border border-surfaceBorder text-ink font-semibold text-xs hover:border-gold/50 transition"
                  >
                    Hacer Simulacro
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {preguntasConError.map((item) => {
                  const detalleError = stats.erroresPorPregunta[item.id];
                  return (
                    <div
                      key={item.id}
                      className="bg-err-panel/90 border border-err-border/80 rounded-2xl p-5 flex flex-col gap-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-gold uppercase tracking-wider">
                          {item.tematica || item.materia}
                          {item.unidad ? ` · ${item.unidad}` : ""}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-err-bg text-err-text border border-err-border font-bold">
                          Fallada {detalleError?.vecesFallada || 1}{" "}
                          {(detalleError?.vecesFallada || 1) === 1
                            ? "vez"
                            : "veces"}
                        </span>
                      </div>

                      <p className="text-base font-bold text-ink leading-snug">
                        {item.enunciado}
                      </p>

                      <div className="flex flex-wrap items-center gap-4 text-xs">
                        <span className="text-err-text">
                          Tu última respuesta:{" "}
                          <strong>
                            {detalleError?.ultimaRespuesta === true
                              ? "VERDADERO"
                              : detalleError?.ultimaRespuesta === false
                              ? "FALSO"
                              : "SIN RESPUESTA"}
                          </strong>
                        </span>
                        <span className="text-ok-text">
                          Respuesta correcta:{" "}
                          <strong>
                            {item.respuestaCorrecta ? "VERDADERO" : "FALSO"}
                          </strong>
                        </span>
                      </div>

                      <p className="text-xs md:text-sm text-ink/90 leading-relaxed pt-1 border-t border-err-border/40">
                        {item.explicacion}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SELECTOR DE MODO ESTUDIO */}
      {vista === "estudio-selector" && (
        <div className="relative w-full max-w-[780px] overflow-hidden bg-gradient-to-b from-canvas to-canvasDeep border border-surfaceBorder rounded-3xl p-5 sm:p-8 shadow-2xl flex flex-col gap-6">
          <div className="absolute inset-x-0 top-0 h-36 bg-dot-pattern pointer-events-none opacity-80" />

          <header className="relative z-10 flex items-center justify-between">
            <button
              onClick={() => setVista("menu")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gold/40 text-gold text-xs font-semibold hover:bg-gold/10 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Volver
            </button>
            <span className="text-[11px] font-bold tracking-[0.16em] uppercase text-gold">
              MODO ESTUDIO GUIADO
            </span>
          </header>

          <section className="relative z-10 flex flex-col gap-2">
            <h1 className="text-2xl md:text-3xl font-extrabold text-ink">
              Estudia a tu ritmo, <span className="text-gold">sin límite de tiempo</span>
            </h1>
            <p className="text-sm text-ink-muted leading-relaxed">
              Ideal para aprender cada artículo y fundamento legal: puedes responder sin cronómetro, revelar la respuesta cuando quieras y navegar hacia adelante o atrás.
            </p>
          </section>

          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => iniciarQuiz("estudio", "Todas")}
              className="sm:col-span-2 text-left bg-gold/15 hover:bg-gold/20 border border-gold/50 rounded-2xl p-5 flex items-center justify-between gap-4 transition group"
            >
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-gold">
                  BANCO COMPLETO ({preguntasData.length} PREGUNTAS)
                </div>
                <div className="text-lg font-extrabold text-ink mt-0.5">
                  Estudiar todas las preguntas disponibles
                </div>
                <div className="text-xs text-ink-muted mt-1">
                  Incluye unidad normativa, explicación detallada y botón para revelar solución.
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-gold shrink-0 group-hover:translate-x-1 transition-transform" />
            </button>

            {Array.from(
              new Set(preguntasData.map((p) => p.tematica || p.materia))
            ).map((tema) => {
              const totalTema = preguntasData.filter(
                (p) => (p.tematica || p.materia) === tema
              ).length;
              return (
                <button
                  key={tema}
                  onClick={() => iniciarQuiz("estudio", tema)}
                  className="text-left bg-surface/90 hover:bg-surface border border-surfaceBorder hover:border-gold/50 rounded-2xl p-4 flex items-center justify-between gap-3 transition group"
                >
                  <div>
                    <div className="text-sm font-bold text-ink group-hover:text-gold transition">
                      {tema}
                    </div>
                    <div className="text-xs text-ink-muted mt-0.5">
                      {totalTema} {totalTema === 1 ? "pregunta" : "preguntas"} cargadas
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-ink-muted group-hover:text-gold" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* PANTALLA DE SIMULACRO */}
      {vista === "simulacro-intro" && (
        <div className="relative w-full max-w-[540px] overflow-hidden bg-gradient-to-b from-canvas to-canvasDeep border border-surfaceBorder rounded-3xl p-5 sm:p-8 shadow-2xl flex flex-col justify-between gap-6">
          <div className="absolute inset-x-0 top-0 h-36 bg-dot-pattern pointer-events-none opacity-80" />

          <header className="relative z-10 flex items-center gap-4">
            <button
              onClick={() => setVista("menu")}
              className="p-1.5 rounded-lg text-ink hover:text-gold hover:bg-surface transition"
              aria-label="Volver al inicio"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg md:text-xl font-bold text-ink">Simulacro</h1>
          </header>

          <section className="relative z-10 flex flex-col gap-2.5">
            <span className="text-[11px] font-bold tracking-[0.16em] uppercase text-gold">
              SIMULACRO DE EXAMEN
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-ink leading-[1.12] tracking-tight">
              Ponte a prueba con tiempo
            </h2>
            <p className="text-sm md:text-base text-ink-muted leading-relaxed">
              Con el formato del examen teórico del curso de guardias: misma cantidad de preguntas, mismo tiempo y mismo puntaje para aprobar.
            </p>
          </section>

          <section className="relative z-10 bg-surface/90 border border-surfaceBorder rounded-2xl p-5 md:p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3.5">
              <span className="w-6 h-6 rounded-full border border-gold/70 text-gold flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              </span>
              <span className="text-sm md:text-base text-ink font-medium leading-snug">
                Hasta {PREGUNTAS_POR_SESION} preguntas seleccionadas aleatoriamente del banco
              </span>
            </div>

            <div className="flex items-center gap-3.5">
              <span className="w-6 h-6 rounded-full border border-gold/70 text-gold flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              </span>
              <span className="text-sm md:text-base text-ink font-medium leading-snug">
                120 minutos en total, con cronómetro
              </span>
            </div>

            <div className="flex items-center gap-3.5">
              <span className="w-6 h-6 rounded-full border border-gold/70 text-gold flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              </span>
              <span className="text-sm md:text-base text-ink font-medium leading-snug">
                Sin ver respuestas hasta terminar
              </span>
            </div>

            <div className="flex items-center gap-3.5">
              <span className="w-6 h-6 rounded-full border border-gold/70 text-gold flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              </span>
              <span className="text-sm md:text-base text-ink font-medium leading-snug">
                Apruebas con {MINIMO_APROBACION} de {PREGUNTAS_POR_SESION} correctas (60%)
              </span>
            </div>
          </section>

          <section className="relative z-10 overflow-hidden bg-surface/90 border border-surfaceBorder rounded-2xl px-5 py-4 flex items-center justify-between gap-4">
            <span className="absolute inset-y-0 left-0 w-1 bg-gold rounded-l-2xl" />
            <div className="pl-2">
              <div className="text-[11px] font-bold tracking-[0.12em] uppercase text-ink-muted">
                TU ÚLTIMO SIMULACRO
              </div>
              <div className="text-xs md:text-sm text-ink/90 mt-1 tabular-nums">
                {ultimoSimulacro.fecha}
              </div>
            </div>
            <div
              className={`text-2xl md:text-3xl font-extrabold tabular-nums ${
                ultimoSimulacro.porcentaje >= 60 ? "text-ok-text" : "text-err-text"
              }`}
            >
              {ultimoSimulacro.porcentaje}%
            </div>
          </section>

          <button
            onClick={comenzarSimulacroReal}
            className="relative z-10 w-full h-14 rounded-2xl bg-gold hover:bg-gold-bright text-canvasDeep font-bold text-base md:text-lg flex items-center justify-center gap-2 transition shadow-[0_0_24px_rgba(197,160,89,0.22)]"
          >
            <span>Comenzar simulacro</span>
            <ArrowRight className="w-5 h-5 stroke-[2.4]" />
          </button>
        </div>
      )}

      {/* APARTADO DE ESTADÍSTICAS */}
      {vista === "estadisticas" && (
        <div className="relative w-full max-w-[920px] overflow-hidden bg-gradient-to-b from-canvas to-canvasDeep border border-surfaceBorder rounded-3xl shadow-2xl">
          <div className="absolute inset-x-0 top-0 h-40 bg-dot-pattern pointer-events-none opacity-80" />

          <header className="relative z-10 flex items-center justify-between px-5 sm:px-8 py-4 border-b border-surfaceBorder bg-surface/80">
            <button
              onClick={() => setVista("menu")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gold/40 text-gold text-xs font-semibold hover:bg-gold/10 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Volver
            </button>
            <span className="text-xs font-bold tracking-widest uppercase text-gold">
              ESTADÍSTICAS Y RENDIMIENTO
            </span>
            <button
              onClick={reiniciarEstadisticas}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-surfaceBorder text-ink-muted hover:text-err-text hover:border-err-border text-xs transition"
              title="Reiniciar estadísticas locales"
            >
              <Trash2 className="w-3.5 h-3.5" /> Limpiar
            </button>
          </header>

          <div className="relative z-10 p-5 sm:p-8 flex flex-col gap-6">
            <section className="bg-surface/90 border border-surfaceBorder rounded-2xl p-6">
              <div className="flex items-center justify-between text-xs text-ink-muted mb-2">
                <span>Precisión acumulada</span>
                <span className="font-bold text-gold">{precisionGlobal}%</span>
              </div>
              <div className="w-full h-2 bg-canvas rounded-full overflow-hidden mb-6">
                <div
                  className="h-full bg-gold rounded-full transition-all duration-500"
                  style={{ width: `${precisionGlobal}%` }}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                <div className="bg-canvas/70 border border-surfaceBorder rounded-xl p-4">
                  <div className="text-2xl font-extrabold text-ink tabular-nums">
                    {stats.respondidas}
                  </div>
                  <div className="text-xs text-ink-muted mt-1">Respondidas</div>
                </div>

                <div className="bg-canvas/70 border border-surfaceBorder rounded-xl p-4">
                  <div className="text-2xl font-extrabold text-ok-text tabular-nums">
                    {stats.correctas}
                  </div>
                  <div className="text-xs text-ink-muted mt-1">Correctas</div>
                </div>

                <div className="bg-canvas/70 border border-surfaceBorder rounded-xl p-4">
                  <div className="text-2xl font-extrabold text-ink inline-flex items-center justify-center gap-1.5 tabular-nums">
                    <Flame className="w-5 h-5 text-gold fill-gold" />
                    {stats.rachaActual}
                  </div>
                  <div className="text-xs text-ink-muted mt-1">
                    Racha · récord {stats.mejorRacha}
                  </div>
                </div>

                <div className="bg-canvas/70 border border-surfaceBorder rounded-xl p-4">
                  <div className="text-2xl font-extrabold text-err-text tabular-nums">
                    {preguntasConError.length}
                  </div>
                  <div className="text-xs text-ink-muted mt-1">Por repasar</div>
                </div>
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-ink">
                  Dominio por tema (banco actual)
                </h2>
                <span className="text-xs text-ink-muted">
                  Basado en preguntas dominadas
                </span>
              </div>

              <div className="bg-surface/90 border border-surfaceBorder rounded-2xl divide-y divide-surfaceBorder/70 px-5">
                {TEMAS_BASE.map((tema) => {
                  const delTema = preguntasData.filter(
                    (p) => (p.tematica || p.materia) === tema
                  );
                  const dominadas = delTema.filter(
                    (p) => stats.aciertosPorPregunta[p.id]
                  ).length;
                  const totalTema = delTema.length;
                  const pct =
                    totalTema > 0
                      ? Math.round((dominadas / totalTema) * 100)
                      : 0;

                  return (
                    <button
                      key={tema}
                      onClick={() => iniciarQuiz("estudio", tema)}
                      className="w-full py-4 text-left hover:bg-canvas/40 transition flex flex-col gap-2 group"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-sm font-bold text-ink group-hover:text-gold transition">
                          {tema}
                        </span>
                        <span className="text-xs font-bold text-ink tabular-nums">
                          {dominadas}/{totalTema} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-canvas rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gold rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-extrabold text-ink">
                Historial de simulacros
              </h2>
              {stats.historialSimulacros.length === 0 ? (
                <div className="bg-surface/80 border border-surfaceBorder rounded-2xl p-5 text-xs text-ink-muted text-center">
                  Aún no has finalizado simulacros. Completa uno para ver tu historial aquí.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {stats.historialSimulacros.map((sim, idx) => (
                    <div
                      key={`${sim.fecha}-${idx}`}
                      className="bg-surface/90 border border-surfaceBorder rounded-xl p-4 flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-bold text-ink">
                          Intento #{stats.historialSimulacros.length - idx}
                        </div>
                        <div className="text-[11px] text-ink-muted mt-0.5">
                          {sim.fecha} · {sim.correctas}/{sim.total}
                        </div>
                      </div>
                      <span
                        className={`text-lg font-extrabold tabular-nums ${
                          sim.porcentaje >= 60 ? "text-ok-text" : "text-err-text"
                        }`}
                      >
                        {sim.porcentaje}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* PANTALLA DE QUIZ / ESTUDIO / SIMULACRO / REPASO */}
      {vista === "quiz" && pregunta && (
        <div className="relative w-full max-w-[820px] min-h-[620px] overflow-hidden bg-gradient-to-b from-canvas to-canvasDeep border border-surfaceBorder rounded-2xl px-5 sm:px-8 py-8 shadow-2xl flex flex-col justify-between">
          <div className="absolute inset-x-0 top-0 h-36 bg-dot-pattern pointer-events-none opacity-80" />

          <header className="relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm mb-3">
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() =>
                    setVista(
                      modoQuiz === "simulacro"
                        ? "simulacro-intro"
                        : modoQuiz === "estudio"
                        ? "estudio-selector"
                        : modoQuiz === "repaso"
                        ? "repaso-panel"
                        : "menu"
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface border border-gold/40 text-gold text-xs font-bold hover:bg-gold/10 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />{" "}
                  {modoQuiz === "simulacro"
                    ? "Simulacro"
                    : modoQuiz === "estudio"
                    ? "Temas"
                    : modoQuiz === "repaso"
                    ? "Errores"
                    : "Inicio"}
                </button>
                <span className="font-extrabold tracking-wider text-ink text-xs">
                  TestOS10.cl
                </span>
                <span className="text-ink-muted">|</span>
                <span className="font-medium text-gold capitalize">
                  {modoQuiz === "estudio"
                    ? "Modo Estudio"
                    : modoQuiz === "repaso"
                    ? "Repaso de Errores"
                    : modoQuiz}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {modoQuiz === "simulacro" ? (
                  <>
                    <span className="px-3 py-1 rounded-md bg-surface border border-gold/40 text-gold font-mono font-bold text-xs tabular-nums">
                      {formatearCronometro(tiempoTotalRestante)}
                    </span>
                    <button
                      onClick={() => finalizarSimulacro(respuestasRegistradas)}
                      className="px-3 py-1 rounded-md bg-gold text-canvasDeep font-bold text-xs hover:bg-gold-bright transition"
                    >
                      Finalizar
                    </button>
                  </>
                ) : modoQuiz === "estudio" ? (
                  <>
                    <button
                      onClick={anteriorPregunta}
                      className="px-2.5 py-1 rounded-md bg-surface border border-surfaceBorder text-ink-muted hover:text-ink text-xs"
                    >
                      ← Anterior
                    </button>
                    {!revelado && (
                      <button
                        onClick={revelarDirectoEnEstudio}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface border border-gold/40 text-gold hover:bg-gold/10 text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" /> Ver respuesta
                      </button>
                    )}
                    <button
                      onClick={siguientePregunta}
                      className="px-3 py-1 rounded-md bg-gold text-canvasDeep font-bold text-xs hover:bg-gold-bright transition"
                    >
                      Siguiente →
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={reiniciarPregunta}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface border border-surfaceBorder text-ink-muted hover:text-ink text-xs"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reiniciar
                    </button>
                    <button
                      onClick={siguientePregunta}
                      className="px-3 py-1 rounded-md bg-surface border border-surfaceBorder text-ink hover:border-gold/50 hover:text-gold text-xs font-semibold transition"
                    >
                      Siguiente →
                    </button>
                  </>
                )}
                <span className="text-xs font-semibold tracking-widest text-ink-muted uppercase ml-1">
                  {(indice % listaActiva.length) + 1}/{listaActiva.length}
                </span>
              </div>
            </div>

            <div className="w-full h-1.5 bg-surface rounded-full overflow-hidden">
              <div
                className="h-full bg-gold transition-all duration-500 rounded-full"
                style={{ width: `${progreso}%` }}
              />
            </div>
          </header>

          <main className="relative z-10 my-auto flex flex-col gap-6 pt-4">
            <div className="bg-surface/95 border border-surfaceBorder rounded-2xl p-5 sm:p-8 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-gold" />
                  <span className="text-xs font-semibold tracking-wider text-gold uppercase">
                    {pregunta.area || "General"}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {pregunta.unidad && (
                    <span className="text-[11px] font-medium text-gold bg-gold/10 px-2.5 py-1 rounded-full border border-gold/30">
                      {pregunta.unidad}
                    </span>
                  )}
                  <span className="text-xs font-medium text-ink-muted bg-canvas px-3 py-1 rounded-full border border-surfaceBorder">
                    {pregunta.tematica || pregunta.materia}
                  </span>
                </div>
              </div>

              <p className="font-semibold text-ink leading-snug text-xl sm:text-2xl md:text-[28px]">
                {pregunta.enunciado}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="w-full grid grid-cols-2 gap-4">
                <button
                  onClick={() => responder(true)}
                  className={`h-16 md:h-[72px] rounded-xl border-2 font-bold tracking-wider text-base md:text-lg flex items-center justify-center gap-2.5 transition-all duration-300 ${obtenerEstadoBoton(
                    true
                  )}`}
                >
                  {modoQuiz !== "simulacro" &&
                    revelado &&
                    (pregunta.respuestaCorrecta === true ? (
                      <Check className="w-5 h-5" />
                    ) : (
                      <X className="w-5 h-5" />
                    ))}
                  VERDADERO
                </button>

                <button
                  onClick={() => responder(false)}
                  className={`h-16 md:h-[72px] rounded-xl border-2 font-bold tracking-wider text-base md:text-lg flex items-center justify-center gap-2.5 transition-all duration-300 ${obtenerEstadoBoton(
                    false
                  )}`}
                >
                  {modoQuiz !== "simulacro" &&
                    revelado &&
                    (pregunta.respuestaCorrecta === false ? (
                      <Check className="w-5 h-5" />
                    ) : (
                      <X className="w-5 h-5" />
                    ))}
                  FALSO
                </button>
              </div>

              {modoQuiz !== "simulacro" && modoQuiz !== "estudio" && (
                <div className="shrink-0 mx-1">
                  <TemporizadorCircular
                    segundos={segundos}
                    offsetAnillo={offsetAnillo}
                    circunferencia={circunferencia}
                  />
                </div>
              )}

              {modoQuiz === "simulacro" && (
                <button
                  onClick={siguientePregunta}
                  className="shrink-0 w-full sm:w-auto h-14 sm:h-16 px-6 rounded-xl bg-gold text-canvasDeep font-bold text-sm hover:bg-gold-bright transition flex items-center justify-center gap-2"
                >
                  <span>
                    {indice + 1 >= listaActiva.length ? "Terminar" : "Siguiente"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {modoQuiz !== "simulacro" && (
              <div
                className={`transition-all duration-500 ${
                  revelado
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-2 pointer-events-none"
                }`}
              >
                <div className="bg-err-panel border border-err-border rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold ${
                        seleccion === null
                          ? "bg-gold text-canvasDeep"
                          : seleccion === pregunta.respuestaCorrecta
                          ? "bg-ok-text text-canvasDeep"
                          : "bg-err-text text-canvasDeep"
                      }`}
                    >
                      {seleccion === null ? (
                        <>
                          <BookOpen className="w-3.5 h-3.5" /> Explicación
                        </>
                      ) : seleccion === pregunta.respuestaCorrecta ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Correcto
                        </>
                      ) : (
                        <>
                          <X className="w-3.5 h-3.5" /> Incorrecto
                        </>
                      )}
                    </span>
                    <span className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
                      RESPUESTA:{" "}
                      <strong
                        className={
                          pregunta.respuestaCorrecta
                            ? "text-ok-text"
                            : "text-err-text"
                        }
                      >
                        {pregunta.respuestaCorrecta ? "VERDADERO" : "FALSO"}
                      </strong>
                    </span>
                  </div>
                  <p className="text-sm md:text-base text-ink/90 leading-relaxed">
                    {pregunta.explicacion}
                  </p>
                </div>
              </div>
            )}
          </main>
        </div>
      )}

      {/* RESULTADO DE SIMULACRO */}
      {vista === "resultado" && (
        <div className="relative w-full max-w-[680px] overflow-hidden bg-gradient-to-b from-canvas to-canvasDeep border border-surfaceBorder rounded-3xl p-5 sm:p-8 shadow-2xl flex flex-col gap-6">
          <div className="absolute inset-x-0 top-0 h-36 bg-dot-pattern pointer-events-none opacity-80" />

          <div className="relative z-10 flex items-center justify-between">
            <span className="text-xs font-bold tracking-widest uppercase text-gold">
              RESULTADO DEL SIMULACRO
            </span>
            <button
              onClick={() => setVista("menu")}
              className="text-xs font-semibold text-ink-muted hover:text-ink"
            >
              Volver al inicio
            </button>
          </div>

          <div className="relative z-10 bg-surface/90 border border-surfaceBorder rounded-2xl p-6 text-center flex flex-col items-center gap-2">
            <div
              className={`text-4xl md:text-5xl font-black tabular-nums ${
                ultimoSimulacro.porcentaje >= 60 ? "text-ok-text" : "text-err-text"
              }`}
            >
              {ultimoSimulacro.porcentaje}%
            </div>
            <div className="text-sm font-bold text-ink">
              {ultimoSimulacro.correctas} / {ultimoSimulacro.total} correctas ·{" "}
              {ultimoSimulacro.correctas >= MINIMO_APROBACION ||
              ultimoSimulacro.porcentaje >= 60
                ? "Aprobado referencial (60%)"
                : "Bajo el 60% referencial"}
            </div>
            <div className="text-xs text-ink-muted">{ultimoSimulacro.fecha}</div>
          </div>

          {respuestasRegistradas.length > 0 && (
            <div className="relative z-10 flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-1">
              {respuestasRegistradas.map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  className="bg-surface/85 border border-surfaceBorder rounded-xl p-4 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-ink-muted">
                      Pregunta {idx + 1}
                    </span>
                    <span
                      className={`font-bold ${
                        item.esCorrecta ? "text-ok-text" : "text-err-text"
                      }`}
                    >
                      {item.esCorrecta ? "Correcta" : "Incorrecta"} · Respuesta:{" "}
                      {item.respuestaCorrecta ? "VERDADERO" : "FALSO"}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-ink">
                    {item.enunciado}
                  </p>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    {item.explicacion}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="relative z-10 flex flex-col sm:flex-row gap-3">
            <button
              onClick={comenzarSimulacroReal}
              className="flex-1 h-12 rounded-xl bg-gold text-canvasDeep font-bold text-sm hover:bg-gold-bright transition"
            >
              Repetir simulacro
            </button>
            <button
              onClick={() => setVista("repaso-panel")}
              className="flex-1 h-12 rounded-xl bg-surface border border-surfaceBorder text-ink font-semibold text-sm hover:border-err-border transition"
            >
              Repasar errores ({preguntasConError.length})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function TemporizadorCircular({ segundos, offsetAnillo, circunferencia }) {
  return (
    <div className="relative w-24 h-24 flex items-center justify-center rounded-full bg-canvas shadow-[0_0_25px_rgba(197,160,89,0.18)]">
      <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r="42"
          stroke="#1E293B"
          strokeWidth="6"
          fill="transparent"
        />
        <circle
          cx="50"
          cy="50"
          r="42"
          stroke="#C5A059"
          strokeWidth="6"
          strokeLinecap="round"
          fill="transparent"
          strokeDasharray={circunferencia}
          strokeDashoffset={offsetAnillo}
          className="transition-all duration-1000 linear"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <Clock className="w-4 h-4 text-gold mb-0.5" />
        <span className="font-mono font-bold text-lg text-ink tracking-tight">
          00:{String(segundos).padStart(2, "0")}
        </span>
      </div>
    </div>
  );
}