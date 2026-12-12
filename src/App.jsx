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
  ShieldCheck,
  ChevronRight,
  Flame,
} from "lucide-react";
import preguntasData from "./data/preguntas.json";

const TIEMPO_PREGUNTA = 8;
const DURACION_SIMULACRO_SEG = 120 * 60; // 120 minutos
const PREGUNTAS_POR_SESION = 60;
const MINIMO_APROBACION = 36; // 60% de 60

const DOMINIO_TEMARIO_PROVISIONAL = [
  { tema: "Seguridad privada", completadas: 8, total: 122 },
  { tema: "Derecho penal", completadas: 3, total: 68 },
  { tema: "Detención y procedimiento", completadas: 1, total: 39 },
  { tema: "Constitución y DD.HH.", completadas: 2, total: 38 },
  { tema: "Laboral y previsional", completadas: 4, total: 40 },
  { tema: "Primeros auxilios", completadas: 1, total: 91 },
  { tema: "Incendios y emergencias", completadas: 6, total: 41 },
  { tema: "Vigilancia y comunicaciones", completadas: 7, total: 61 },
];

export default function App() {
  // "menu" | "simulacro-intro" | "temario" | "quiz" | "resultado"
  const [vista, setVista] = useState("menu");
  const [modoQuiz, setModoQuiz] = useState("practica"); // "practica" | "simulacro" | "repaso"
  const [areaFiltro, setAreaFiltro] = useState("Todas");

  const [ultimoSimulacro, setUltimoSimulacro] = useState({
    fecha: "11/12/2026 01:23",
    porcentaje: 53,
    correctas: 32,
    total: 60,
  });

  const preguntasFiltradas = preguntasData.filter((p) => {
    if (areaFiltro === "Todas") return true;
    return p.area === areaFiltro || p.materia === areaFiltro;
  });

  const listaActiva = preguntasFiltradas.length > 0 ? preguntasFiltradas : preguntasData;

  const [indice, setIndice] = useState(0);
  const [segundos, setSegundos] = useState(TIEMPO_PREGUNTA);
  const [tiempoTotalRestante, setTiempoTotalRestante] = useState(DURACION_SIMULACRO_SEG);
  const [seleccion, setSeleccion] = useState(null);
  const [revelado, setRevelado] = useState(false);
  const [respuestasRegistradas, setRespuestasRegistradas] = useState([]);

  const pregunta = listaActiva[indice % listaActiva.length];
  const progreso = Math.round((((indice % listaActiva.length) + 1) / listaActiva.length) * 100);

  // Temporizador por pregunta en práctica/repaso
  useEffect(() => {
    if (vista !== "quiz" || modoQuiz === "simulacro" || revelado) return;
    if (segundos <= 0) {
      setRevelado(true);
      return;
    }
    const timer = setInterval(() => {
      setSegundos((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [vista, modoQuiz, segundos, revelado]);

  // Cronómetro global de 120 minutos en simulacro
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

  const abrirSimulacroIntro = () => {
    setVista("simulacro-intro");
  };

  const comenzarSimulacroReal = () => {
    setModoQuiz("simulacro");
    setAreaFiltro("Todas");
    setIndice(0);
    setSeleccion(null);
    setRevelado(false);
    setRespuestasRegistradas([]);
    setTiempoTotalRestante(DURACION_SIMULACRO_SEG);
    setVista("quiz");
  };

  const iniciarQuiz = (pagina = "practica", area = "Todas") => {
    setModoQuiz(pagina);
    setAreaFiltro(area);
    setIndice(0);
    setSegundos(TIEMPO_PREGUNTA);
    setSeleccion(null);
    setRevelado(false);
    setRespuestasRegistradas([]);
    setVista("quiz");
  };

  const finalizarSimulacro = (registros) => {
    const totalEval = Math.min(PREGUNTAS_POR_SESION, Math.max(1, registros.length || listaActiva.length));
    const aciertos = registros.filter((r) => r.esCorrecta).length;
    const pct = Math.round((aciertos / totalEval) * 100);
    const ahora = new Date();
    const fechaFormateada = `${String(ahora.getDate()).padStart(2, "0")}/${String(
      ahora.getMonth() + 1
    ).padStart(2, "0")}/${ahora.getFullYear()} ${String(ahora.getHours()).padStart(2, "0")}:${String(
      ahora.getMinutes()
    ).padStart(2, "0")}`;

    setUltimoSimulacro({
      fecha: fechaFormateada,
      porcentaje: pct,
      correctas: aciertos,
      total: totalEval,
    });
    setVista("resultado");
  };

  const responder = (valor) => {
    if (modoQuiz === "simulacro") {
      if (seleccion !== null) return;
      const esCorrecta = valor === pregunta.respuestaCorrecta;
      const nuevoRegistro = [
        ...respuestasRegistradas,
        {
          id: pregunta.id ?? indice,
          enunciado: pregunta.enunciado,
          respuestaUsuario: valor,
          respuestaCorrecta: pregunta.respuestaCorrecta,
          esCorrecta,
          explicacion: pregunta.explicacion,
        },
      ];
      setSeleccion(valor);
      setRespuestasRegistradas(nuevoRegistro);
      return;
    }

    if (revelado) return;
    setSeleccion(valor);
    setRevelado(true);
  };

  const reiniciarPregunta = () => {
    setSegundos(TIEMPO_PREGUNTA);
    setSeleccion(null);
    setRevelado(false);
  };

  const siguientePregunta = () => {
    if (modoQuiz === "simulacro" && indice + 1 >= listaActiva.length) {
      finalizarSimulacro(respuestasRegistradas);
      return;
    }
    setIndice((prev) => (prev + 1) % listaActiva.length);
    setSegundos(TIEMPO_PREGUNTA);
    setSeleccion(null);
    setRevelado(false);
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
    if (valorBoton === pregunta.respuestaCorrecta) {
      return "bg-ok-bg border-ok-border text-ok-text shadow-[0_0_20px_rgba(34,110,93,0.35)]";
    }
    if (seleccion === valorBoton || seleccion === null) {
      return "bg-err-bg border-err-border text-err-text";
    }
    return "bg-surface/60 border-surfaceBorder text-ink-muted opacity-50";
  };

  const formatearCronometro = (totalSeg) => {
    const mins = Math.floor(totalSeg / 60);
    const secs = totalSeg % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const radioAnillo = 42;
  const circunferencia = 2 * Math.PI * radioAnillo;
  const offsetAnillo = circunferencia - (segundos / TIEMPO_PREGUNTA) * circunferencia;

  return (
    <div className="min-h-screen bg-[#05070C] flex flex-col items-center justify-center p-4">
      {/* MENÚ PRINCIPAL */}
      {vista === "menu" && (
        <div className="relative w-full max-w-[1060px] overflow-hidden bg-gradient-to-b from-canvas to-canvasDeep border border-surfaceBorder rounded-3xl shadow-2xl">
          <div className="absolute inset-x-0 top-0 h-44 bg-dot-pattern pointer-events-none opacity-80" />

          <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 md:px-9 py-4 border-b border-surfaceBorder bg-surface/80">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gold/15 border border-gold/40 flex items-center justify-center text-gold">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <span className="text-base md:text-lg font-extrabold tracking-tight text-ink">
                OS10<span className="text-gold">.cl</span>
              </span>
            </div>

            <nav className="flex flex-wrap items-center gap-2 md:gap-5 text-xs md:text-sm font-semibold">
              <button
                onClick={() => setVista("menu")}
                className="text-gold underline underline-offset-4"
              >
                INICIO
              </button>
              <button
                onClick={abrirSimulacroIntro}
                className="text-ink-muted hover:text-ink transition"
              >
                SIMULACRO
              </button>
              <button
                onClick={() => setVista("temario")}
                className="text-ink-muted hover:text-ink transition"
              >
                TEMARIO
              </button>
              <button
                onClick={() => iniciarQuiz("repaso", "Todas")}
                className="text-ink-muted hover:text-ink transition"
              >
                REPASO
              </button>
            </nav>

            <button
              onClick={abrirSimulacroIntro}
              className="px-4 py-2 rounded-xl bg-gold text-canvasDeep font-bold text-xs hover:bg-gold-bright transition"
            >
              Simulacro
            </button>
          </header>

          <div className="relative z-10 p-6 md:p-9 flex flex-col gap-6">
            <section className="rounded-2xl bg-gradient-to-r from-[#132924] via-surface to-[#1A1610] border border-ok-border/60 p-6 md:p-8 text-center flex flex-col items-center gap-3">
              <span className="px-3 py-1 rounded-md bg-ok-bg text-ok-text border border-ok-border text-[11px] font-bold tracking-widest uppercase">
                LEY 21.659 · REGLAMENTO D.S. 209
              </span>

              <h1 className="text-2xl md:text-4xl font-black tracking-tight text-ink uppercase">
                PRUEBA TEST <span className="text-gold">OS-10</span> DE GUARDIA ONLINE
              </h1>

              <p className="text-xs md:text-sm text-ink-muted max-w-2xl">
                Preguntas de práctica con temporizador, formato Verdadero / Falso y explicación normativa. Aprobación referencial: 60% (36/60).
              </p>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={abrirSimulacroIntro}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gold text-canvasDeep font-bold text-sm hover:bg-gold-bright transition"
                >
                  <Play className="w-4 h-4 fill-current" /> Ir a Simulacro
                </button>
                <button
                  onClick={() => iniciarQuiz("practica", "Todas")}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-canvas/80 border border-surfaceBorder text-ink font-semibold text-sm hover:border-gold/50 transition"
                >
                  Práctica Rápida
                </button>
              </div>
            </section>

            <section className="bg-surface/90 border border-surfaceBorder rounded-2xl p-6 flex flex-col gap-5">
              <div className="text-center">
                <h2 className="text-xl md:text-2xl font-extrabold text-ink">
                  ¡Bienvenido al <span className="text-gold">Test de Práctica</span>!
                </h2>
                <p className="text-xs md:text-sm text-ink-muted mt-1">
                  Practica cada afirmación con explicación legal y explora el temario por bloques.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-canvas/90 border border-gold/30 rounded-xl p-5 text-center">
                  <div className="text-2xl md:text-3xl font-black text-gold">
                    {preguntasData.length}
                  </div>
                  <div className="text-xs text-ink-muted mt-1">
                    Preguntas cargadas en tu banco actual
                  </div>
                </div>

                <div className="bg-canvas/90 border border-surfaceBorder rounded-xl p-5 text-center">
                  <div className="text-2xl md:text-3xl font-black text-ok-text">
                    {PREGUNTAS_POR_SESION}
                  </div>
                  <div className="text-xs text-ink-muted mt-1">
                    Preguntas por evaluación oficial (60% mín.)
                  </div>
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={abrirSimulacroIntro}
                className="text-left bg-surface/85 hover:bg-surface border border-surfaceBorder hover:border-gold/50 rounded-2xl p-5 flex items-center justify-between gap-3 transition group"
              >
                <div className="flex items-center gap-3">
                  <span className="p-2.5 rounded-xl bg-gold/15 text-gold">
                    <Play className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-ink group-hover:text-gold transition">
                      Simulacro
                    </h3>
                    <p className="text-xs text-ink-muted">Examen con cronómetro y reglas</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-ink-muted group-hover:text-gold" />
              </button>

              <button
                onClick={() => iniciarQuiz("repaso", "Todas")}
                className="text-left bg-surface/85 hover:bg-surface border border-surfaceBorder hover:border-err-border rounded-2xl p-5 flex items-center justify-between gap-3 transition group"
              >
                <div className="flex items-center gap-3">
                  <span className="p-2.5 rounded-xl bg-err-bg text-err-text">
                    <AlertCircle className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-ink group-hover:text-err-text transition">
                      Repaso de Errores
                    </h3>
                    <p className="text-xs text-ink-muted">Explicación y base legal</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-ink-muted group-hover:text-err-text" />
              </button>

              <button
                onClick={() => setVista("temario")}
                className="text-left bg-surface/85 hover:bg-surface border border-surfaceBorder hover:border-ok-border rounded-2xl p-5 flex items-center justify-between gap-3 transition group"
              >
                <div className="flex items-center gap-3">
                  <span className="p-2.5 rounded-xl bg-ok-bg text-ok-text">
                    <BookOpen className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-ink group-hover:text-ok-text transition">
                      Temario y Dominio
                    </h3>
                    <p className="text-xs text-ink-muted">Avance provisional por tema</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-ink-muted group-hover:text-ok-text" />
              </button>
            </section>
          </div>
        </div>
      )}

      {/* PANTALLA DE SIMULACRO (SEGUNDA IMAGEN) */}
      {vista === "simulacro-intro" && (
        <div className="relative w-full max-w-[540px] overflow-hidden bg-gradient-to-b from-canvas to-canvasDeep border border-surfaceBorder rounded-3xl p-6 md:p-8 shadow-2xl flex flex-col justify-between gap-6">
          <div className="absolute inset-x-0 top-0 h-36 bg-dot-pattern pointer-events-none opacity-80" />

          {/* Barra superior */}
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

          {/* Encabezado y descripción */}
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

          {/* Tarjeta de reglas con checkmarks dorados */}
          <section className="relative z-10 bg-surface/90 border border-surfaceBorder rounded-2xl p-5 md:p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3.5">
              <span className="w-6 h-6 rounded-full border border-gold/70 text-gold flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              </span>
              <span className="text-sm md:text-base text-ink font-medium leading-snug">
                60 preguntas: 28 legales, 26 técnicas y 6 de apoyo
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
                Apruebas con 36 correctas (60%)
              </span>
            </div>
          </section>

          {/* Tarjeta último simulacro */}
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

          {/* Botón principal inferior */}
          <button
            onClick={comenzarSimulacroReal}
            className="relative z-10 w-full h-14 rounded-2xl bg-gold hover:bg-gold-bright text-canvasDeep font-bold text-base md:text-lg flex items-center justify-center gap-2 transition shadow-[0_0_24px_rgba(197,160,89,0.22)]"
          >
            <span>Comenzar simulacro</span>
            <ArrowRight className="w-5 h-5 stroke-[2.4]" />
          </button>
        </div>
      )}

      {/* VISTA TEMARIO (CONTENIDO PROVISIONAL) */}
      {vista === "temario" && (
        <div className="relative w-full max-w-[920px] overflow-hidden bg-gradient-to-b from-canvas to-canvasDeep border border-surfaceBorder rounded-3xl shadow-2xl">
          <div className="absolute inset-x-0 top-0 h-40 bg-dot-pattern pointer-events-none opacity-80" />

          <header className="relative z-10 flex items-center justify-between px-6 md:px-8 py-4 border-b border-surfaceBorder bg-surface/80">
            <button
              onClick={() => setVista("menu")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gold/40 text-gold text-xs font-semibold hover:bg-gold/10 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Inicio
            </button>
            <span className="text-xs font-bold tracking-widest uppercase text-ink-muted">
              TEMARIO · DOMINIO PROVISIONAL
            </span>
            <button
              onClick={abrirSimulacroIntro}
              className="px-3.5 py-1.5 rounded-lg bg-gold text-canvasDeep font-bold text-xs hover:bg-gold-bright transition"
            >
              Simulacro
            </button>
          </header>

          <div className="relative z-10 p-6 md:p-8 flex flex-col gap-6">
            <section className="bg-surface/90 border border-surfaceBorder rounded-2xl p-5">
              <div className="w-full h-2 bg-canvas rounded-full overflow-hidden mb-5">
                <div className="h-full w-1/2 bg-gold rounded-full" />
              </div>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-extrabold text-ink">1</div>
                  <div className="text-xs text-ink-muted mt-0.5">Intentos</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-ink">32</div>
                  <div className="text-xs text-ink-muted mt-0.5">Correctas</div>
                </div>
                <div className="flex flex-col items-center">
                  <div className="text-2xl font-extrabold text-ink inline-flex items-center gap-1.5">
                    <Flame className="w-5 h-5 text-gold fill-gold" /> 1
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">Racha · récord 1</div>
                </div>
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-extrabold text-ink">Dominio por tema</h2>

              <div className="bg-surface/90 border border-surfaceBorder rounded-2xl divide-y divide-surfaceBorder/70 px-5">
                {DOMINIO_TEMARIO_PROVISIONAL.map((item) => {
                  const pct = Math.max(
                    4,
                    Math.min(100, Math.round((item.completadas / item.total) * 100))
                  );
                  return (
                    <button
                      key={item.tema}
                      onClick={() => iniciarQuiz("practica", item.tema)}
                      className="w-full py-4 text-left hover:bg-canvas/40 transition flex flex-col gap-2.5 group"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-sm md:text-base font-bold text-ink group-hover:text-gold transition">
                          {item.tema}
                        </span>
                        <span className="text-sm font-bold text-ink tabular-nums">
                          {item.completadas}/{item.total}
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
          </div>
        </div>
      )}

      {/* PANTALLA DE QUIZ / SIMULACRO / REPASO */}
      {vista === "quiz" && (
        <div className="relative w-full max-w-[820px] min-h-[620px] overflow-hidden bg-gradient-to-b from-canvas to-canvasDeep border border-surfaceBorder rounded-2xl px-6 md:px-8 py-8 shadow-2xl flex flex-col justify-between">
          <div className="absolute inset-x-0 top-0 h-36 bg-dot-pattern pointer-events-none opacity-80" />

          <header className="relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm mb-3">
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setVista(modoQuiz === "simulacro" ? "simulacro-intro" : "menu")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface border border-gold/40 text-gold text-xs font-bold hover:bg-gold/10 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />{" "}
                  {modoQuiz === "simulacro" ? "Simulacro" : "Inicio"}
                </button>
                <span className="font-extrabold tracking-wider text-ink text-xs">OS10</span>
                <span className="text-ink-muted">|</span>
                <span className="font-medium text-ink capitalize">{modoQuiz}</span>
              </div>

              <div className="flex items-center gap-2">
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
            <div className="bg-surface/95 border border-surfaceBorder rounded-2xl p-6 md:p-8 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-gold" />
                  <span className="text-xs font-semibold tracking-wider text-gold uppercase">
                    {pregunta.area || "General"}
                  </span>
                </div>
                <span className="text-xs font-medium text-ink-muted bg-canvas px-3 py-1 rounded-full border border-surfaceBorder">
                  {pregunta.tematica || pregunta.materia}
                </span>
              </div>

              <p className="font-semibold text-ink leading-snug text-2xl md:text-[28px]">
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

              {modoQuiz !== "simulacro" && (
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
                  className="shrink-0 h-16 px-6 rounded-xl bg-gold text-canvasDeep font-bold text-sm hover:bg-gold-bright transition flex items-center gap-2"
                >
                  <span>{indice + 1 >= listaActiva.length ? "Terminar" : "Siguiente"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* En simulacro no se muestran respuestas hasta terminar */}
            {modoQuiz !== "simulacro" && (
              <div
                className={`transition-all duration-500 ${
                  revelado ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2 pointer-events-none"
                }`}
              >
                <div className="bg-err-panel border border-err-border rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold ${
                        seleccion === pregunta.respuestaCorrecta
                          ? "bg-ok-text text-canvasDeep"
                          : "bg-err-text text-canvasDeep"
                      }`}
                    >
                      {seleccion === pregunta.respuestaCorrecta ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Correcto
                        </>
                      ) : (
                        <>
                          <X className="w-3.5 h-3.5" />{" "}
                          {seleccion === null ? "Tiempo agotado" : "Incorrecto"}
                        </>
                      )}
                    </span>
                    <span className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
                      RESPUESTA:{" "}
                      <strong
                        className={pregunta.respuestaCorrecta ? "text-ok-text" : "text-err-text"}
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
        <div className="relative w-full max-w-[680px] overflow-hidden bg-gradient-to-b from-canvas to-canvasDeep border border-surfaceBorder rounded-3xl p-6 md:p-8 shadow-2xl flex flex-col gap-6">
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
              {ultimoSimulacro.correctas >= MINIMO_APROBACION || ultimoSimulacro.porcentaje >= 60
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
                    <span className="font-bold text-ink-muted">Pregunta {idx + 1}</span>
                    <span
                      className={`font-bold ${
                        item.esCorrecta ? "text-ok-text" : "text-err-text"
                      }`}
                    >
                      {item.esCorrecta ? "Correcta" : "Incorrecta"} · Respuesta:{" "}
                      {item.respuestaCorrecta ? "VERDADERO" : "FALSO"}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-ink">{item.enunciado}</p>
                  <p className="text-xs text-ink-muted leading-relaxed">{item.explicacion}</p>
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
              onClick={abrirSimulacroIntro}
              className="flex-1 h-12 rounded-xl bg-surface border border-surfaceBorder text-ink font-semibold text-sm hover:border-gold/50 transition"
            >
              Ver ficha del simulacro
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
        <circle cx="50" cy="50" r="42" stroke="#1E293B" strokeWidth="6" fill="transparent" />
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