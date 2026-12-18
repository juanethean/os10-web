import { useState, useEffect, useCallback } from "react";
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
  ShieldCheck,
  Compass,
  Volume2,
  VolumeX,
  Award,
} from "lucide-react";
import preguntasData from "./data/preguntas.json";
import RolesVista from "./components/RolesVista";
import CredencialSpdVista from "./components/CredencialSpdVista";
import { reproducirSonido } from "./utils/audio";

const TIEMPO_PREGUNTA = 8;
const DURACION_SIMULACRO_SEG = 120 * 60; // 120 minutos
const PREGUNTAS_POR_SESION = 60;
const MINIMO_APROBACION = 36; // 60% de 60
const STORAGE_KEY_STATS = "os10_estadisticas_v2";
const STORAGE_KEY_SONIDO = "os10_sonido_activo";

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

const PALABRAS_CLAVE_POR_ROL = {
  guardia: [
    "guardia",
    "90 horas",
    "4 años",
    "anticortes",
    "nij 0115",
    "armas de fuego",
    "cortopunzantes",
    "directiva de funcionamiento",
  ],
  vigilante: [
    "vigilante",
    "100 horas",
    "2 años",
    "gris perla",
    "audiovisual",
    "chaleco antibalas",
    "blindado",
    "arma",
  ],
  "portero-nochero-rondin": [
    "portero",
    "nochero",
    "rondín",
    "rondines",
    "60 horas",
    "30 horas",
    "132 unidades de fomento",
    "artículo 95",
    "artículo 97",
    "artículo 98",
    "artículo 99",
  ],
  conserje: [
    "conserje",
    "artículo 95",
    "denunciar",
    "24 horas",
    "privacidad",
    "discrimin",
    "evacuación",
  ],
  "operador-cctv": [
    "cámaras",
    "cctv",
    "alarma",
    "monitore",
    "filmación",
    "grabacion",
    "artículo 111",
    "artículo 79",
    "artículo 46",
  ],
  "encargado-seguridad": [
    "encargado de seguridad",
    "estudio de seguridad",
    "120 horas",
    "audiovisual",
    "artículo 25",
    "artículo 39",
    "artículo 40",
  ],
  "jefe-seguridad": [
    "jefe de seguridad",
    "400 horas",
    "ocho semestres",
    "8 semestres",
    "estudio de seguridad",
    "invalidez",
    "artículo 23",
    "artículo 24",
  ],
  supervisor: [
    "supervisor",
    "120 horas",
    "30 horas",
    "20 horas",
    "supervigil",
    "artículo 108",
  ],
  capacitador: [
    "capacitador",
    "diplomado",
    "400 horas",
    "asignatura",
    "examen práctico",
    "artículo 103",
    "artículo 104",
    "artículo 105",
  ],
};

const estadoInicialStats = {
  respondidas: 0,
  correctas: 0,
  rachaActual: 0,
  mejorRacha: 0,
  aciertosPorPregunta: {},
  erroresPorPregunta: {},
  historialSimulacros: [],
};

function limpiarCita(texto) {
  if (typeof texto !== "string") return "";
  return texto.replace(/\s*\[cite:[^\]]*\]/g, "").trim();
}

function normalizarTematica(valor) {
  const limpio = (valor || "").trim();
  if (limpio === "Derechos humanos, datos personales y no discriminación") {
    return "Constitución y DD.HH.";
  }
  if (limpio === "Deber de denuncia, reserva y actuación penal") {
    return "Detención y procedimiento";
  }
  return limpio;
}

function obtenerPreguntasParaRol(rolId) {
  if (!rolId) return [];
  const directas = preguntasData.filter(
    (p) => p.rol === rolId || (Array.isArray(p.roles) && p.roles.includes(rolId))
  );
  const claves = PALABRAS_CLAVE_POR_ROL[rolId] || [];
  const idsYaIncluidos = new Set(directas.map((p) => p.id));

  const afines = preguntasData.filter((p) => {
    if (idsYaIncluidos.has(p.id)) return false;
    const texto = `${p.enunciado || ""} ${p.unidad || ""} ${p.tematica || ""}`.toLowerCase();
    return claves.some((clave) => texto.includes(clave.toLowerCase()));
  });

  return [...directas, ...afines.slice(0, Math.max(0, 14 - directas.length))];
}

function mezclarPreguntas(array) {
  const copia = [...array];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export default function App() {
  // "menu" | "roles" | "credencial-spd" | "simulacro-intro" | "estudio-selector" | "temario" | "repaso-panel" | "estadisticas" | "quiz" | "resultado"
  const [vista, setVista] = useState("menu");
  // "estudio" | "practica" | "simulacro" | "repaso" | "examen"
  const [modoQuiz, setModoQuiz] = useState("estudio");
  const [origenQuiz, setOrigenQuiz] = useState("estudio-selector");
  const [areaFiltro, setAreaFiltro] = useState("Todas");
  const [rolFiltro, setRolFiltro] = useState(null);
  const [rolNombreActivo, setRolNombreActivo] = useState("");
  const [mazoRolPersonalizado, setMazoRolPersonalizado] = useState(null);
  const [areaTemarioActiva, setAreaTemarioActiva] = useState("Todas");
  const [mazoSimulacro, setMazoSimulacro] = useState([]);
  const [mostrarMapaSimulacro, setMostrarMapaSimulacro] = useState(true);
  const [confirmarCierreSimulacro, setConfirmarCierreSimulacro] = useState(false);
  const [filtroResultado, setFiltroResultado] = useState("todas");

  const [sonidoActivo, setSonidoActivo] = useState(() => {
    try {
      const guardado = localStorage.getItem(STORAGE_KEY_SONIDO);
      return guardado === null ? true : guardado === "true";
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SONIDO, String(sonidoActivo));
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }, [sonidoActivo]);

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

  const esModoEvaluacionLibre =
    modoQuiz === "simulacro" || modoQuiz === "examen";

  const sonidoHabilitado = sonidoActivo && !esModoEvaluacionLibre;

  const preguntasConError = preguntasData.filter((p) =>
    Boolean(stats.erroresPorPregunta?.[p.id])
  );

  const preguntasFiltradas = preguntasData.filter((p) => {
    if (modoQuiz === "repaso") {
      return Boolean(stats.erroresPorPregunta?.[p.id]);
    }
    if (areaFiltro === "Todas") return true;
    const temaNormalizado = normalizarTematica(p.tematica || p.materia);
    return (
      p.area === areaFiltro ||
      p.tematica === areaFiltro ||
      p.materia === areaFiltro ||
      temaNormalizado === areaFiltro
    );
  });

  const listaActiva =
    modoQuiz === "simulacro"
      ? mazoSimulacro
      : modoQuiz === "repaso"
      ? preguntasFiltradas
      : Array.isArray(mazoRolPersonalizado) && mazoRolPersonalizado.length > 0
      ? mazoRolPersonalizado
      : rolFiltro
      ? obtenerPreguntasParaRol(rolFiltro)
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
  const [respuestasSimulacro, setRespuestasSimulacro] = useState({});
  const [respuestasRegistradas, setRespuestasRegistradas] = useState([]);

  const indiceSeguro =
    listaActiva.length > 0 ? indice % listaActiva.length : 0;
  const pregunta = listaActiva.length > 0 ? listaActiva[indiceSeguro] : null;
  const progreso =
    listaActiva.length > 0
      ? Math.round(((indiceSeguro + 1) / listaActiva.length) * 100)
      : 0;

  const totalRespondidasSimulacro = Object.values(respuestasSimulacro).filter(
    (v) => typeof v === "boolean"
  ).length;
  const totalPendientesSimulacro = Math.max(
    0,
    listaActiva.length - totalRespondidasSimulacro
  );

  const finalizarSimulacro = useCallback(() => {
    setConfirmarCierreSimulacro(false);
    const bancoSim = listaActiva;
    const totalPreguntas = bancoSim.length || PREGUNTAS_POR_SESION;

    let contestadasCount = 0;
    let correctasCount = 0;
    let incorrectasCount = 0;
    let sinResponderCount = 0;

    const detalleConsolidado = [];
    const nuevosAciertos = { ...stats.aciertosPorPregunta };
    const nuevosErrores = { ...stats.erroresPorPregunta };
    let rachaTemp = stats.rachaActual;
    let mejorRachaTemp = stats.mejorRacha;

    bancoSim.forEach((preg, idx) => {
      const respUsuario = respuestasSimulacro[idx];
      const fueContestada = typeof respUsuario === "boolean";
      const explicacionLimpia = limpiarCita(preg.explicacion);

      if (!fueContestada) {
        sinResponderCount += 1;
        detalleConsolidado.push({
          id: preg.id ?? idx,
          enunciado: preg.enunciado,
          respuestaUsuario: null,
          respuestaCorrecta: preg.respuestaCorrecta,
          esCorrecta: false,
          sinResponder: true,
          explicacion: explicacionLimpia,
        });
        return;
      }

      contestadasCount += 1;
      const esCorrecta = respUsuario === preg.respuestaCorrecta;

      if (esCorrecta) {
        correctasCount += 1;
        rachaTemp += 1;
        mejorRachaTemp = Math.max(mejorRachaTemp, rachaTemp);
        if (preg?.id != null) {
          nuevosAciertos[preg.id] = true;
          delete nuevosErrores[preg.id];
        }
      } else {
        incorrectasCount += 1;
        rachaTemp = 0;
        if (preg?.id != null) {
          const previoError = nuevosErrores[preg.id];
          nuevosErrores[preg.id] = {
            ultimaRespuesta: respUsuario,
            vecesFallada: (previoError?.vecesFallada || 0) + 1,
          };
        }
      }

      detalleConsolidado.push({
        id: preg.id ?? idx,
        enunciado: preg.enunciado,
        respuestaUsuario: respUsuario,
        respuestaCorrecta: preg.respuestaCorrecta,
        esCorrecta,
        sinResponder: false,
        explicacion: explicacionLimpia,
      });
    });

    const pct = Math.round(
      (correctasCount / Math.max(1, totalPreguntas)) * 100
    );
    const ahora = new Date();
    const fechaFormateada = `${String(ahora.getDate()).padStart(2, "0")}/${String(
      ahora.getMonth() + 1
    ).padStart(2, "0")}/${ahora.getFullYear()} ${String(
      ahora.getHours()
    ).padStart(2, "0")}:${String(ahora.getMinutes()).padStart(2, "0")}`;

    const nuevoResultado = {
      fecha: fechaFormateada,
      porcentaje: pct,
      correctas: correctasCount,
      incorrectas: incorrectasCount,
      contestadas: contestadasCount,
      sinResponder: sinResponderCount,
      total: totalPreguntas,
      tituloSesion:
        modoQuiz === "examen" && rolNombreActivo
          ? `Rol: ${rolNombreActivo}`
          : "Simulacro",
    };

    setFiltroResultado("todas");
    setRespuestasRegistradas(detalleConsolidado);
    setStats((prev) => ({
      ...prev,
      respondidas: prev.respondidas + contestadasCount,
      correctas: prev.correctas + correctasCount,
      rachaActual: rachaTemp,
      mejorRacha: mejorRachaTemp,
      aciertosPorPregunta: nuevosAciertos,
      erroresPorPregunta: nuevosErrores,
      historialSimulacros: [nuevoResultado, ...prev.historialSimulacros].slice(
        0,
        10
      ),
    }));
    setVista("resultado");
  }, [listaActiva, modoQuiz, respuestasSimulacro, rolNombreActivo, stats]);

  useEffect(() => {
    if (vista === "quiz" && esModoEvaluacionLibre) {
      const marcada = respuestasSimulacro[indiceSeguro];
      setSeleccion(typeof marcada === "boolean" ? marcada : null);
    }
  }, [indiceSeguro, vista, esModoEvaluacionLibre, respuestasSimulacro]);

  // Temporizador por pregunta solo en modo "practica" o "repaso"
  useEffect(() => {
    if (
      vista !== "quiz" ||
      esModoEvaluacionLibre ||
      modoQuiz === "estudio" ||
      revelado ||
      !pregunta
    ) {
      return;
    }
    if (segundos <= 0) {
      reproducirSonido("tiempo-fin", sonidoHabilitado);
      setRevelado(true);
      return;
    }
    if (segundos > 0 && segundos <= 3) {
      reproducirSonido("tick", sonidoHabilitado);
    }
    const timer = setInterval(() => {
      setSegundos((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [
    vista,
    esModoEvaluacionLibre,
    modoQuiz,
    segundos,
    revelado,
    pregunta,
    sonidoHabilitado,
  ]);

  // Cronómetro global de 120 minutos solo en simulacro
  useEffect(() => {
    if (vista !== "quiz" || modoQuiz !== "simulacro") return;
    if (tiempoTotalRestante <= 0) {
      finalizarSimulacro();
      return;
    }
    const timer = setInterval(() => {
      setTiempoTotalRestante((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [vista, modoQuiz, tiempoTotalRestante, finalizarSimulacro]);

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
    const base = preguntasData.filter((p) => p.pagina === "temario");
    const fuente = base.length >= PREGUNTAS_POR_SESION ? base : preguntasData;
    const seleccionadas = mezclarPreguntas(fuente).slice(
      0,
      Math.min(PREGUNTAS_POR_SESION, fuente.length)
    );

    setMazoSimulacro(seleccionadas);
    setModoQuiz("simulacro");
    setOrigenQuiz("simulacro-intro");
    setAreaFiltro("Todas");
    setRolFiltro(null);
    setRolNombreActivo("");
    setMazoRolPersonalizado(null);
    setIndice(0);
    setSeleccion(null);
    setRevelado(false);
    setRespuestasSimulacro({});
    setRespuestasRegistradas([]);
    setConfirmarCierreSimulacro(false);
    setFiltroResultado("todas");
    setTiempoTotalRestante(DURACION_SIMULACRO_SEG);
    setVista("quiz");
  };

  const iniciarQuiz = (
    modo = "estudio",
    filtro = "Todas",
    rolObj = null,
    origen = "estudio-selector",
    opciones = {}
  ) => {
    const rolId = typeof rolObj === "string" ? rolObj : rolObj?.id || null;
    const rolNombre =
      typeof rolObj === "object" && rolObj?.nombre ? rolObj.nombre : rolId || "";

    setModoQuiz(opciones.modo || modo);
    setOrigenQuiz(origen);
    setAreaFiltro(filtro);
    setRolFiltro(rolId);
    setRolNombreActivo(
      opciones.subtemaLabel ? `${rolNombre} · ${opciones.subtemaLabel}` : rolNombre
    );
    setMazoRolPersonalizado(
      Array.isArray(opciones.preguntasPersonalizadas) &&
        opciones.preguntasPersonalizadas.length > 0
        ? opciones.preguntasPersonalizadas
        : null
    );
    setIndice(0);
    setSegundos(TIEMPO_PREGUNTA);
    setSeleccion(null);
    setRevelado(false);
    setRespuestasSimulacro({});
    setRespuestasRegistradas([]);
    setConfirmarCierreSimulacro(false);
    setVista("quiz");
  };

  const solicitarFinalizarSimulacro = () => {
    if (totalPendientesSimulacro > 0 && !confirmarCierreSimulacro) {
      setConfirmarCierreSimulacro(true);
      return;
    }
    finalizarSimulacro();
  };

  const responder = (valor) => {
    if (!pregunta) return;

    if (esModoEvaluacionLibre) {
      setSeleccion(valor);
      setConfirmarCierreSimulacro(false);
      setRespuestasSimulacro((prev) => ({
        ...prev,
        [indiceSeguro]: valor,
      }));
      return;
    }

    if (revelado) return;
    const esCorrecta = valor === pregunta.respuestaCorrecta;
    reproducirSonido(esCorrecta ? "acierto" : "error", sonidoHabilitado);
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

  const irAPreguntaSimulacro = (nuevoIndice) => {
    if (listaActiva.length === 0) return;
    const clamped = Math.max(0, Math.min(nuevoIndice, listaActiva.length - 1));
    setIndice(clamped);
    setConfirmarCierreSimulacro(false);
  };

  const saltarSiguientePendiente = () => {
    if (listaActiva.length === 0) return;
    for (let offset = 1; offset <= listaActiva.length; offset++) {
      const candidato = (indiceSeguro + offset) % listaActiva.length;
      if (typeof respuestasSimulacro[candidato] !== "boolean") {
        setIndice(candidato);
        setConfirmarCierreSimulacro(false);
        return;
      }
    }
  };

  const anteriorPregunta = () => {
    if (listaActiva.length === 0) return;
    setIndice((prev) => (prev - 1 + listaActiva.length) % listaActiva.length);
    setSegundos(TIEMPO_PREGUNTA);
    setRevelado(false);
    setConfirmarCierreSimulacro(false);
  };

  const siguientePregunta = () => {
    if (listaActiva.length === 0) return;
    if (esModoEvaluacionLibre && indiceSeguro + 1 >= listaActiva.length) {
      solicitarFinalizarSimulacro();
      return;
    }
    setIndice((prev) => (prev + 1) % listaActiva.length);
    setSegundos(TIEMPO_PREGUNTA);
    setRevelado(false);
    setConfirmarCierreSimulacro(false);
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
    if (esModoEvaluacionLibre) {
      if (seleccion === valorBoton) {
        return "bg-gold/20 border-gold text-gold shadow-[0_0_18px_rgba(197,160,89,0.22)]";
      }
      return "bg-surface border-surfaceBorder text-ink hover:border-gold/60";
    }

    if (!revelado) {
      return "bg-surface border-surfaceBorder text-ink hover:border-gold/60";
    }
    if (valorBoton === pregunta?.respuestaCorrecta) {
      return "bg-ok-bg border-ok-border text-ok-text shadow-[0_0_20px_rgba(34,110,93,0.35)]";
    }
    if (
      seleccion === valorBoton ||
      (seleccion === null && modoQuiz !== "estudio")
    ) {
      return "bg-err-bg border-err-border text-err-text";
    }
    return "bg-surface/60 border-surfaceBorder text-ink-muted opacity-50";
  };

  const formatearCronometro = (totalSeg) => {
    const seguro = Math.max(0, totalSeg);
    const mins = Math.floor(seguro / 60);
    const secs = seguro % 60;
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
    incorrectas: 0,
    contestadas: 0,
    sinResponder: 0,
    total: PREGUNTAS_POR_SESION,
    tituloSesion: "Simulacro",
  };

  const resultadosFiltrados = respuestasRegistradas.filter((item) => {
    if (filtroResultado === "correctas")
      return !item.sinResponder && item.esCorrecta;
    if (filtroResultado === "incorrectas")
      return !item.sinResponder && !item.esCorrecta;
    if (filtroResultado === "sin-responder") return Boolean(item.sinResponder);
    return true;
  });

  const bloquesTemarioVisibles =
    areaTemarioActiva === "Todas"
      ? TEMARIO_POR_AREA
      : TEMARIO_POR_AREA.filter((b) => b.area === areaTemarioActiva);

  const temasSelector = Array.from(
    new Set(
      preguntasData.map((p) => normalizarTematica(p.tematica || p.materia))
    )
  ).filter(Boolean);

  const etiquetaBotonVolverQuiz =
    modoQuiz === "simulacro"
      ? "Simulacro"
      : modoQuiz === "repaso"
      ? "Errores"
      : origenQuiz === "roles"
      ? "Roles"
      : origenQuiz === "temario"
      ? "Temario"
      : origenQuiz === "menu"
      ? "Inicio"
      : "Temas";

  const manejarVolverQuiz = () => {
    if (modoQuiz === "simulacro") {
      setVista("simulacro-intro");
      return;
    }
    if (modoQuiz === "repaso") {
      setVista("repaso-panel");
      return;
    }
    setVista(origenQuiz || "estudio-selector");
  };

  const repetirSesionResultado = () => {
    if (modoQuiz === "examen") {
      setIndice(0);
      setSeleccion(null);
      setRevelado(false);
      setRespuestasSimulacro({});
      setRespuestasRegistradas([]);
      setConfirmarCierreSimulacro(false);
      setFiltroResultado("todas");
      setVista("quiz");
      return;
    }
    comenzarSimulacroReal();
  };

  const radioAnillo = 42;
  const circunferencia = 2 * Math.PI * radioAnillo;
  const offsetAnillo =
    circunferencia - (segundos / TIEMPO_PREGUNTA) * circunferencia;

  const botonSonido = (
    <button
      type="button"
      onClick={() => setSonidoActivo((prev) => !prev)}
      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface/90 hover:bg-surface border border-white/10 hover:border-gold/40 text-ink hover:text-gold text-xs font-bold transition"
      title={sonidoActivo ? "Silenciar efectos" : "Activar efectos"}
      aria-label={sonidoActivo ? "Silenciar efectos" : "Activar efectos"}
    >
      {sonidoHabilitado ? (
        <Volume2 className="w-4 h-4 text-gold" />
      ) : (
        <VolumeX className="w-4 h-4 text-ink-muted" />
      )}
      <span className="hidden sm:inline">
        {esModoEvaluacionLibre ? "Silencio" : sonidoActivo ? "ON" : "OFF"}
      </span>
    </button>
  );

  return (
    <div className="min-h-screen bg-[#070B14] flex flex-col items-center justify-center p-3 sm:p-5">
      {/* MENÚ PRINCIPAL */}
      {vista === "menu" && (
        <div className="relative w-full max-w-[1080px] overflow-hidden bg-gradient-to-b from-[#0C1220] to-[#080C16] border border-gold/25 rounded-3xl shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
          <div className="absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_top,rgba(212,175,55,0.14),transparent_70%)] pointer-events-none" />
          <div className="absolute inset-x-0 top-0 h-44 bg-dot-pattern pointer-events-none opacity-75" />

          <header className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-7 py-4 border-b border-white/10 bg-[#0B101B]/90 backdrop-blur-sm">
            <button
              type="button"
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
              {botonSonido}

              <button
                type="button"
                onClick={() => setVista("roles")}
                className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface/90 hover:bg-surface border border-white/10 hover:border-gold/40 text-ink hover:text-gold font-semibold text-xs transition"
              >
                <ShieldCheck className="w-4 h-4 text-gold" /> Roles
              </button>

              <button
                type="button"
                onClick={() => setVista("credencial-spd")}
                className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface/90 hover:bg-surface border border-white/10 hover:border-gold/40 text-ink hover:text-gold font-semibold text-xs transition"
              >
                <Award className="w-4 h-4 text-gold" /> Credencial SPD
              </button>

              <button
                type="button"
                onClick={() => setVista("simulacro-intro")}
                className="px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-b from-[#E5C158] to-[#C5A059] text-canvasDeep font-extrabold text-xs sm:text-sm hover:brightness-110 transition shadow-[0_4px_16px_rgba(212,175,55,0.28)]"
              >
                Simulacro
              </button>

              <button
                type="button"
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
            <section className="rounded-2xl bg-gradient-to-r from-[#122622] via-[#121927] to-[#1D170E] border border-gold/25 p-6 sm:p-8 text-center flex flex-col items-center gap-3.5 shadow-inner">
              <span className="px-3.5 py-1 rounded-full bg-ok-bg/90 text-ok-text border border-ok-border text-[11px] font-bold tracking-widest uppercase">
                LEY 21.659 · REGLAMENTO D.S. N° 209
              </span>

              <h1 className="text-2xl sm:text-4xl md:text-[42px] font-black tracking-tight text-ink uppercase leading-[1.1]">
                PRUEBA TEST <span className="text-gold">OS-10</span> DE GUARDIA ONLINE
              </h1>

              <p className="text-xs sm:text-sm md:text-base text-ink-muted max-w-2xl leading-relaxed">
                Estudia por temario o Modo Estudio, rinde un Simulacro cronometrado con libertad para saltar, volver y cambiar respuestas antes de cerrar y repasa tus errores con explicación legal. Aprobación referencial: 60% (36/60).
              </p>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setVista("simulacro-intro")}
                  className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 rounded-xl bg-gradient-to-b from-[#E5C158] to-[#C5A059] text-canvasDeep font-extrabold text-xs sm:text-sm hover:brightness-110 transition shadow-[0_4px_18px_rgba(212,175,55,0.25)]"
                >
                  <Play className="w-4 h-4 fill-current" /> Ir a Simulacro
                </button>
                <button
                  type="button"
                  onClick={() => setVista("estudio-selector")}
                  className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 rounded-xl bg-canvas/85 border border-gold/45 text-gold font-bold text-xs sm:text-sm hover:bg-gold/10 transition"
                >
                  <GraduationCap className="w-4 h-4" /> Modo Estudio
                </button>
                <button
                  type="button"
                  onClick={() => setVista("roles")}
                  className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 rounded-xl bg-canvas/85 border border-white/15 text-ink font-bold text-xs sm:text-sm hover:border-gold/50 hover:text-gold transition"
                >
                  <ShieldCheck className="w-4 h-4 text-gold" /> Explorar Roles de Seguridad
                </button>
                <button
                  type="button"
                  onClick={() => setVista("credencial-spd")}
                  className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 rounded-xl bg-canvas/85 border border-gold/30 text-ink font-bold text-xs sm:text-sm hover:border-gold/60 hover:text-gold transition"
                >
                  <Award className="w-4 h-4 text-gold" /> Guía Credencial SPD
                </button>
              </div>
            </section>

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

            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              <button
                type="button"
                onClick={() => setVista("estudio-selector")}
                className="text-left bg-surface/85 hover:bg-surface border border-white/10 hover:border-gold/50 rounded-2xl p-4 flex items-center justify-between gap-2 transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="p-2.5 rounded-xl bg-gold/15 text-gold shrink-0">
                    <GraduationCap className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-xs sm:text-sm font-bold text-ink group-hover:text-gold transition">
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
                type="button"
                onClick={() => setVista("simulacro-intro")}
                className="text-left bg-surface/85 hover:bg-surface border border-white/10 hover:border-gold/50 rounded-2xl p-4 flex items-center justify-between gap-2 transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="p-2.5 rounded-xl bg-gold/15 text-gold shrink-0">
                    <Play className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-xs sm:text-sm font-bold text-ink group-hover:text-gold transition">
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
                type="button"
                onClick={() => setVista("temario")}
                className="text-left bg-surface/85 hover:bg-surface border border-white/10 hover:border-gold/50 rounded-2xl p-4 flex items-center justify-between gap-2 transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="p-2.5 rounded-xl bg-gold/15 text-gold shrink-0">
                    <Layers className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-xs sm:text-sm font-bold text-ink group-hover:text-gold transition">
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
                type="button"
                onClick={() => setVista("repaso-panel")}
                className="text-left bg-surface/85 hover:bg-surface border border-white/10 hover:border-err-border rounded-2xl p-4 flex items-center justify-between gap-2 transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="p-2.5 rounded-xl bg-err-bg text-err-text shrink-0">
                    <AlertCircle className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-xs sm:text-sm font-bold text-ink group-hover:text-err-text transition">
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
                type="button"
                onClick={() => setVista("estadisticas")}
                className="text-left bg-surface/85 hover:bg-surface border border-white/10 hover:border-gold/50 rounded-2xl p-4 flex items-center justify-between gap-2 transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="p-2.5 rounded-xl bg-gold/15 text-gold shrink-0">
                    <BarChart3 className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-xs sm:text-sm font-bold text-ink group-hover:text-gold transition">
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

      {/* GUÍA PASO A PASO CREDENCIAL SPD */}
      {vista === "credencial-spd" && (
        <CredencialSpdVista
          onVolver={() => setVista("menu")}
          onIrSimulacro={() => setVista("simulacro-intro")}
        />
      )}

      {/* APARTADO DE ROLES DE SEGURIDAD */}
      {vista === "roles" && (
        <RolesVista
          onVolver={() => setVista("menu")}
          onIniciarTestRol={(rol, opciones) =>
            iniciarQuiz(opciones?.modo || "estudio", "Todas", rol, "roles", opciones)
          }
        />
      )}

      {/* APARTADO DE TEMARIO POR ÁREA Y TEMÁTICA */}
      {vista === "temario" && (
        <div className="relative w-full max-w-[980px] overflow-hidden bg-gradient-to-b from-canvas to-canvasDeep border border-surfaceBorder rounded-3xl shadow-2xl">
          <div className="absolute inset-x-0 top-0 h-40 bg-dot-pattern pointer-events-none opacity-80" />

          <header className="relative z-10 flex items-center justify-between px-5 sm:px-8 py-4 border-b border-surfaceBorder bg-surface/80">
            <button
              type="button"
              onClick={() => setVista("menu")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gold/40 text-gold text-xs font-semibold hover:bg-gold/10 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Volver
            </button>
            <span className="text-xs font-bold tracking-widest uppercase text-gold inline-flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" /> TEMARIO OS10 · ÁREAS Y UNIDADES
            </span>
            <button
              type="button"
              onClick={() => iniciarQuiz("estudio", "Todas", null, "temario")}
              className="px-3.5 py-1.5 rounded-lg bg-gold text-canvasDeep font-bold text-xs hover:bg-gold-bright transition"
            >
              Estudiar todo
            </button>
          </header>

          <div className="relative z-10 p-5 sm:p-8 flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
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
                  type="button"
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
                      type="button"
                      onClick={() =>
                        iniciarQuiz("estudio", bloque.area, null, "temario")
                      }
                      className="shrink-0 self-start sm:self-auto px-3.5 py-2 rounded-xl bg-canvas border border-gold/40 text-gold hover:bg-gold/10 text-xs font-bold transition"
                    >
                      Estudiar área →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {bloque.tematicas.map((tema) => {
                      const preguntasTema = preguntasData.filter(
                        (p) =>
                          normalizarTematica(p.tematica || p.materia) ===
                          tema.nombre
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
                            type="button"
                            onClick={() =>
                              iniciarQuiz("estudio", tema.nombre, null, "temario")
                            }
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
              type="button"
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
                type="button"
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
                  type="button"
                  onClick={() =>
                    iniciarQuiz("repaso", "Todas", null, "repaso-panel")
                  }
                  className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gold text-canvasDeep font-bold text-sm hover:bg-gold-bright transition"
                >
                  <Play className="w-4 h-4 fill-current" /> Practicar errores (
                  {preguntasConError.length})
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
                    type="button"
                    onClick={() => setVista("estudio-selector")}
                    className="px-4 py-2 rounded-xl bg-gold text-canvasDeep font-bold text-xs hover:bg-gold-bright transition"
                  >
                    Ir a Modo Estudio
                  </button>
                  <button
                    type="button"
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
                          {normalizarTematica(item.tematica || item.materia)}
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
                        {limpiarCita(item.explicacion)}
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
              type="button"
              onClick={() => setVista("menu")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gold/40 text-gold text-xs font-semibold hover:bg-gold/10 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Inicio
            </button>
            <span className="text-[11px] font-bold tracking-[0.16em] uppercase text-gold">
              MODO ESTUDIO GUIADO
            </span>
          </header>

          <section className="relative z-10 flex flex-col gap-2">
            <h1 className="text-2xl md:text-3xl font-extrabold text-ink">
              Estudia a tu ritmo,{" "}
              <span className="text-gold">sin límite de tiempo</span>
            </h1>
            <p className="text-sm text-ink-muted leading-relaxed">
              Ideal para aprender cada artículo y fundamento legal: puedes responder sin cronómetro, revelar la respuesta cuando quieras y navegar hacia adelante o atrás.
            </p>
          </section>

          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() =>
                iniciarQuiz("estudio", "Todas", null, "estudio-selector")
              }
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

            {temasSelector.map((tema) => {
              const totalTema = preguntasData.filter(
                (p) => normalizarTematica(p.tematica || p.materia) === tema
              ).length;
              return (
                <button
                  key={tema}
                  type="button"
                  onClick={() =>
                    iniciarQuiz("estudio", tema, null, "estudio-selector")
                  }
                  className="text-left bg-surface/90 hover:bg-surface border border-surfaceBorder hover:border-gold/50 rounded-2xl p-4 flex items-center justify-between gap-3 transition group"
                >
                  <div>
                    <div className="text-sm font-bold text-ink group-hover:text-gold transition">
                      {tema}
                    </div>
                    <div className="text-xs text-ink-muted mt-0.5">
                      {totalTema} {totalTema === 1 ? "pregunta" : "preguntas"}{" "}
                      cargadas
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
              type="button"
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
              Simulación de práctica con cronómetro de 120 minutos, libertad para saltar o volver a cambiar respuestas antes de cerrar y umbral referencial del 60%.
            </p>
          </section>

          <section className="relative z-10 bg-surface/90 border border-surfaceBorder rounded-2xl p-5 md:p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3.5">
              <span className="w-6 h-6 rounded-full border border-gold/70 text-gold flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              </span>
              <span className="text-sm md:text-base text-ink font-medium leading-snug">
                {PREGUNTAS_POR_SESION} preguntas seleccionadas aleatoriamente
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
                Puedes dejar preguntas sin contestar, volver y cambiar tu respuesta antes de cerrar
              </span>
            </div>

            <div className="flex items-center gap-3.5">
              <span className="w-6 h-6 rounded-full border border-gold/70 text-gold flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              </span>
              <span className="text-sm md:text-base text-ink font-medium leading-snug">
                Aprobación referencial: {MINIMO_APROBACION} de{" "}
                {PREGUNTAS_POR_SESION} correctas (60%)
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
                stats.historialSimulacros.length === 0
                  ? "text-ink-muted"
                  : ultimoSimulacro.porcentaje >= 60
                  ? "text-ok-text"
                  : "text-err-text"
              }`}
            >
              {stats.historialSimulacros.length === 0
                ? "—"
                : `${ultimoSimulacro.porcentaje}%`}
            </div>
          </section>

          <button
            type="button"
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
              type="button"
              onClick={() => setVista("menu")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gold/40 text-gold text-xs font-semibold hover:bg-gold/10 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Inicio
            </button>
            <span className="text-xs font-bold tracking-widest uppercase text-gold">
              ESTADÍSTICAS Y RENDIMIENTO
            </span>
            <button
              type="button"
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
                  <div className="text-2xl font-extrabold text-gold tabular-nums">
                    {stats.historialSimulacros.length}
                  </div>
                  <div className="text-xs text-ink-muted mt-1">Simulacros</div>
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
                    (p) => normalizarTematica(p.tematica || p.materia) === tema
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
                      type="button"
                      onClick={() =>
                        iniciarQuiz("estudio", tema, null, "estadisticas")
                      }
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
                          {sim.tituloSesion ||
                            `Intento #${stats.historialSimulacros.length - idx}`}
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

      {/* PANTALLA DE QUIZ / ESTUDIO / SIMULACRO / EXAMEN / REPASO */}
      {vista === "quiz" && pregunta && (
        <div className="relative w-full max-w-[820px] min-h-[620px] overflow-hidden bg-gradient-to-b from-canvas to-canvasDeep border border-surfaceBorder rounded-2xl px-5 sm:px-8 py-8 shadow-2xl flex flex-col justify-between gap-5">
          <div className="absolute inset-x-0 top-0 h-36 bg-dot-pattern pointer-events-none opacity-80" />

          <header className="relative z-10 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={manejarVolverQuiz}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface border border-gold/40 text-gold text-xs font-bold hover:bg-gold/10 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> {etiquetaBotonVolverQuiz}
                </button>
                <span className="font-extrabold tracking-wider text-ink text-xs">
                  TestOS10.cl
                </span>
                <span className="text-ink-muted">|</span>
                <span className="font-medium text-gold capitalize">
                  {modoQuiz === "estudio"
                    ? rolFiltro
                      ? `Rol: ${rolNombreActivo || rolFiltro}`
                      : "Modo Estudio"
                    : modoQuiz === "examen"
                    ? rolFiltro
                      ? `Examen: ${rolNombreActivo || rolFiltro}`
                      : "Examen"
                    : modoQuiz === "repaso"
                    ? "Repaso de Errores"
                    : modoQuiz}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {botonSonido}

                {esModoEvaluacionLibre ? (
                  <>
                    <span className="text-xs text-ink-muted hidden sm:inline tabular-nums">
                      {totalRespondidasSimulacro}/{listaActiva.length} resp. ·{" "}
                      {totalPendientesSimulacro} pend.
                    </span>
                    <button
                      type="button"
                      onClick={() => setMostrarMapaSimulacro((prev) => !prev)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface border border-surfaceBorder hover:border-gold/40 text-ink-muted hover:text-gold text-xs font-semibold transition"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      <span>{mostrarMapaSimulacro ? "Ocultar mapa" : "Mapa"}</span>
                    </button>
                    {modoQuiz === "simulacro" && (
                      <span className="px-3 py-1 rounded-md bg-surface border border-gold/40 text-gold font-mono font-bold text-xs tabular-nums">
                        {formatearCronometro(tiempoTotalRestante)}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={solicitarFinalizarSimulacro}
                      className="px-3 py-1 rounded-md bg-gold text-canvasDeep font-bold text-xs hover:bg-gold-bright transition"
                    >
                      Finalizar
                    </button>
                  </>
                ) : modoQuiz === "estudio" ? (
                  <>
                    <button
                      type="button"
                      onClick={anteriorPregunta}
                      className="px-2.5 py-1 rounded-md bg-surface border border-surfaceBorder text-ink-muted hover:text-ink text-xs"
                    >
                      ← Anterior
                    </button>
                    {!revelado && (
                      <button
                        type="button"
                        onClick={revelarDirectoEnEstudio}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface border border-gold/40 text-gold hover:bg-gold/10 text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" /> Ver respuesta
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={siguientePregunta}
                      className="px-3 py-1 rounded-md bg-gold text-canvasDeep font-bold text-xs hover:bg-gold-bright transition"
                    >
                      Siguiente →
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={reiniciarPregunta}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface border border-surfaceBorder text-ink-muted hover:text-ink text-xs"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reiniciar
                    </button>
                    <button
                      type="button"
                      onClick={siguientePregunta}
                      className="px-3 py-1 rounded-md bg-surface border border-surfaceBorder text-ink hover:border-gold/50 hover:text-gold text-xs font-semibold transition"
                    >
                      Siguiente →
                    </button>
                  </>
                )}
                <span className="text-xs font-semibold tracking-widest text-ink-muted uppercase ml-1 tabular-nums">
                  {indiceSeguro + 1}/{listaActiva.length}
                </span>
              </div>
            </div>

            <div className="w-full h-1.5 bg-surface rounded-full overflow-hidden">
              <div
                className="h-full bg-gold transition-all duration-500 rounded-full"
                style={{ width: `${progreso}%` }}
              />
            </div>

            {esModoEvaluacionLibre && mostrarMapaSimulacro && (
              <div className="bg-surface/85 border border-surfaceBorder rounded-xl p-3 flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-sm bg-gold/30 border border-gold" />
                      Respondida ({totalRespondidasSimulacro})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-sm bg-canvas border border-dashed border-ink-muted/60" />
                      Pendiente ({totalPendientesSimulacro})
                    </span>
                  </div>
                  {totalPendientesSimulacro > 0 && (
                    <button
                      type="button"
                      onClick={saltarSiguientePendiente}
                      className="text-gold hover:underline font-semibold"
                    >
                      Ir a siguiente pendiente →
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-0.5">
                  {listaActiva.map((_, idx) => {
                    const estaMarcada = typeof respuestasSimulacro[idx] === "boolean";
                    const esActual = idx === indiceSeguro;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => irAPreguntaSimulacro(idx)}
                        className={`w-7 h-7 rounded-md text-[11px] font-bold tabular-nums border transition ${
                          esActual
                            ? "bg-gold text-canvasDeep border-gold scale-105"
                            : estaMarcada
                            ? "bg-gold/15 text-gold border-gold/50 hover:bg-gold/25"
                            : "bg-canvas text-ink-muted border-dashed border-surfaceBorder hover:border-gold/40 hover:text-ink"
                        }`}
                        title={`Pregunta ${idx + 1}${
                          estaMarcada ? " (respondida)" : " (pendiente)"
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {esModoEvaluacionLibre && confirmarCierreSimulacro && (
              <div className="bg-err-panel border border-err-border rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="text-ink">
                  Tienes{" "}
                  <strong className="text-gold">
                    {totalPendientesSimulacro}{" "}
                    {totalPendientesSimulacro === 1
                      ? "pregunta pendiente"
                      : "preguntas pendientes"}
                  </strong>{" "}
                  de {listaActiva.length}. ¿Deseas cerrar la evaluación ahora?
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmarCierreSimulacro(false)}
                    className="px-3 py-1.5 rounded-lg bg-surface border border-surfaceBorder text-ink font-semibold hover:border-gold/40"
                  >
                    Seguir revisando
                  </button>
                  <button
                    type="button"
                    onClick={finalizarSimulacro}
                    className="px-3 py-1.5 rounded-lg bg-gold text-canvasDeep font-bold hover:bg-gold-bright"
                  >
                    Sí, finalizar
                  </button>
                </div>
              </div>
            )}
          </header>

          <main className="relative z-10 my-auto flex flex-col gap-6 pt-1">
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
                    {normalizarTematica(pregunta.tematica || pregunta.materia)}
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
                  type="button"
                  onClick={() => responder(true)}
                  className={`h-16 md:h-[72px] rounded-xl border-2 font-bold tracking-wider text-base md:text-lg flex items-center justify-center gap-2.5 transition-all duration-300 ${obtenerEstadoBoton(
                    true
                  )}`}
                >
                  {!esModoEvaluacionLibre &&
                    revelado &&
                    (pregunta.respuestaCorrecta === true ? (
                      <Check className="w-5 h-5" />
                    ) : (
                      <X className="w-5 h-5" />
                    ))}
                  VERDADERO
                </button>

                <button
                  type="button"
                  onClick={() => responder(false)}
                  className={`h-16 md:h-[72px] rounded-xl border-2 font-bold tracking-wider text-base md:text-lg flex items-center justify-center gap-2.5 transition-all duration-300 ${obtenerEstadoBoton(
                    false
                  )}`}
                >
                  {!esModoEvaluacionLibre &&
                    revelado &&
                    (pregunta.respuestaCorrecta === false ? (
                      <Check className="w-5 h-5" />
                    ) : (
                      <X className="w-5 h-5" />
                    ))}
                  FALSO
                </button>
              </div>

              {!esModoEvaluacionLibre && modoQuiz !== "estudio" && (
                <div className="shrink-0 mx-1">
                  <TemporizadorCircular
                    segundos={segundos}
                    offsetAnillo={offsetAnillo}
                    circunferencia={circunferencia}
                  />
                </div>
              )}

              {esModoEvaluacionLibre && (
                <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={anteriorPregunta}
                    className="h-14 sm:h-16 px-4 rounded-xl bg-surface border border-surfaceBorder text-ink font-semibold text-xs sm:text-sm hover:border-gold/50 transition flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Anterior</span>
                  </button>
                  <button
                    type="button"
                    onClick={siguientePregunta}
                    className="h-14 sm:h-16 px-5 rounded-xl bg-gold text-canvasDeep font-bold text-xs sm:text-sm hover:bg-gold-bright transition flex items-center gap-1.5"
                  >
                    <span>
                      {indiceSeguro + 1 >= listaActiva.length
                        ? "Terminar"
                        : "Siguiente"}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {!esModoEvaluacionLibre && (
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
                    {limpiarCita(pregunta.explicacion)}
                  </p>
                </div>
              </div>
            )}
          </main>
        </div>
      )}

      {/* RESULTADO DE SIMULACRO / EXAMEN */}
      {vista === "resultado" && (
        <div className="relative w-full max-w-[720px] overflow-hidden bg-gradient-to-b from-canvas to-canvasDeep border border-surfaceBorder rounded-3xl p-5 sm:p-8 shadow-2xl flex flex-col gap-6">
          <div className="absolute inset-x-0 top-0 h-36 bg-dot-pattern pointer-events-none opacity-80" />

          <div className="relative z-10 flex items-center justify-between">
            <span className="text-xs font-bold tracking-widest uppercase text-gold">
              RESULTADO · {ultimoSimulacro.tituloSesion || "SIMULACRO"}
            </span>
            <button
              type="button"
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
              {ultimoSimulacro.porcentaje >= 60
                ? "Sobre el 60% referencial"
                : "Bajo el 60% referencial"}
            </div>
            <div className="text-xs text-ink-muted">
              Contestadas: {ultimoSimulacro.contestadas ?? ultimoSimulacro.total} ·
              Incorrectas: {ultimoSimulacro.incorrectas ?? 0} · Sin responder:{" "}
              {ultimoSimulacro.sinResponder ?? 0}
            </div>
            <div className="text-[11px] text-ink-muted/80">
              {ultimoSimulacro.fecha}
            </div>
          </div>

          {respuestasRegistradas.length > 0 && (
            <div className="relative z-10 flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: "todas", label: `Todas (${respuestasRegistradas.length})` },
                  {
                    id: "correctas",
                    label: `Correctas (${
                      respuestasRegistradas.filter(
                        (r) => !r.sinResponder && r.esCorrecta
                      ).length
                    })`,
                  },
                  {
                    id: "incorrectas",
                    label: `Incorrectas (${
                      respuestasRegistradas.filter(
                        (r) => !r.sinResponder && !r.esCorrecta
                      ).length
                    })`,
                  },
                  {
                    id: "sin-responder",
                    label: `Sin responder (${
                      respuestasRegistradas.filter((r) => r.sinResponder).length
                    })`,
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFiltroResultado(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                      filtroResultado === tab.id
                        ? "bg-gold text-canvasDeep border-gold"
                        : "bg-surface text-ink-muted border-surfaceBorder hover:text-ink"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-1">
                {resultadosFiltrados.length === 0 ? (
                  <div className="bg-surface/80 border border-surfaceBorder rounded-xl p-5 text-xs text-ink-muted text-center">
                    No hay preguntas en este filtro.
                  </div>
                ) : (
                  resultadosFiltrados.map((item, idx) => {
                    const marcaUsuarioTexto = item.sinResponder
                      ? "Sin responder"
                      : item.respuestaUsuario
                      ? "VERDADERO"
                      : "FALSO";
                    const marcaCorrectaTexto = item.respuestaCorrecta
                      ? "VERDADERO"
                      : "FALSO";

                    return (
                      <div
                        key={`${item.id}-${idx}`}
                        className="bg-surface/85 border border-surfaceBorder rounded-xl p-4 flex flex-col gap-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-ink-muted">
                            Pregunta {idx + 1}
                          </span>
                          <span
                            className={`font-bold ${
                              item.sinResponder
                                ? "text-gold"
                                : item.esCorrecta
                                ? "text-ok-text"
                                : "text-err-text"
                            }`}
                          >
                            {item.sinResponder
                              ? "Sin responder"
                              : item.esCorrecta
                              ? "Correcta"
                              : "Incorrecta"}
                          </span>
                        </div>

                        <p className="text-sm font-semibold text-ink">
                          {item.enunciado}
                        </p>

                        <div className="flex flex-wrap items-center gap-4 text-xs">
                          <span
                            className={
                              item.sinResponder
                                ? "text-gold"
                                : item.esCorrecta
                                ? "text-ok-text"
                                : "text-err-text"
                            }
                          >
                            Tu respuesta: <strong>{marcaUsuarioTexto}</strong>
                          </span>
                          <span className="text-ok-text">
                            Respuesta correcta: <strong>{marcaCorrectaTexto}</strong>
                          </span>
                        </div>

                        <p className="text-xs text-ink-muted leading-relaxed">
                          {item.explicacion}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          <div className="relative z-10 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={repetirSesionResultado}
              className="flex-1 h-12 rounded-xl bg-gold text-canvasDeep font-bold text-sm hover:bg-gold-bright transition"
            >
              {modoQuiz === "examen" ? "Repetir examen" : "Repetir simulacro"}
            </button>
            <button
              type="button"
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
