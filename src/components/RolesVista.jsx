import { useState, useMemo } from "react";
import {
  ArrowLeft,
  ShieldCheck,
  ArrowRight,
  Users,
  BookOpen,
  GraduationCap,
  ClipboardCheck,
  SlidersHorizontal,
} from "lucide-react";
import preguntasData from "../data/preguntas.json";

const ROLES_SEGURIDAD = [
  {
    id: "guardia",
    categoria: "operativos",
    nombre: "Guardia de Seguridad",
    normativa: "LEY ART. 49–56 · D.S. 209 ART. 87–94",
    resumen:
      "Protección personal de personas y bienes en un recinto o área delimitada, sin uso de armas de fuego ni cortopunzantes.",
    badges: ["90H FORMACIÓN", "4 AÑOS VIGENCIA"],
    resaltado: false,
    claves: [
      "guardia",
      "90 horas",
      "4 años",
      "anticortes",
      "nij 0115",
      "armas de fuego",
      "cortopunzantes",
      "directiva de funcionamiento",
    ],
  },
  {
    id: "vigilante",
    categoria: "operativos",
    nombre: "Vigilante Privado",
    normativa: "LEY ART. 26–29 · D.S. 209 ART. 26–43",
    resumen:
      "Protección en recinto o área autorizada con porte de arma limitado a jornada y lugar, uniforme gris perla azulado y registro audiovisual.",
    badges: ["100H FORMACIÓN", "2 AÑOS VIGENCIA"],
    resaltado: true,
    claves: [
      "vigilante",
      "100 horas",
      "2 años",
      "gris perla",
      "audiovisual",
      "chaleco antibalas",
      "blindado",
      "arma",
    ],
  },
  {
    id: "portero-nochero-rondin",
    categoria: "operativos",
    nombre: "Portero, Nochero y Rondín",
    normativa: "LEY ART. 55–56 · D.S. 209 ART. 95–99",
    resumen:
      "Protección personal de personas o bienes en recinto delimitado con prohibición absoluta de portar armas de fuego.",
    badges: ["60H FORMACIÓN", "SIN ARMAS DE FUEGO"],
    resaltado: false,
    claves: [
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
  },
  {
    id: "conserje",
    categoria: "operativos",
    nombre: "Conserje",
    normativa: "LEY ART. 55 · D.S. 209 ART. 95",
    resumen:
      "Cuando desempeña funciones de seguridad puede someterse voluntariamente al régimen de porteros, nocheros y rondines.",
    badges: ["RÉGIMEN VOLUNTARIO", "ART. 95 D.S. 209"],
    resaltado: false,
    claves: [
      "conserje",
      "artículo 95",
      "denunciar",
      "24 horas",
      "privacidad",
      "discrimin",
      "evacuación",
    ],
  },
  {
    id: "operador-cctv",
    categoria: "operativos",
    nombre: "Operador CCTV y Alarmas",
    normativa: "D.S. 209 ART. 111",
    resumen:
      "Opera cámaras o alarmas en centros de control para detectar riesgos o amenazas y coordinar a nivel interno y policial.",
    badges: ["REQUISITOS ART. 46", "CAPACITACIÓN ÁREA"],
    resaltado: true,
    claves: [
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
  },
  {
    id: "encargado-seguridad",
    categoria: "mando",
    nombre: "Encargado de Seguridad",
    normativa: "LEY ART. 24 · D.S. 209 ART. 25",
    resumen:
      "Vela por el cumplimiento del estudio de seguridad en cada recinto, oficina, agencia o sucursal en coordinación con el jefe.",
    badges: ["CURSO 120H", "REQUISITOS VIGILANTE"],
    resaltado: false,
    claves: [
      "encargado de seguridad",
      "estudio de seguridad",
      "120 horas",
      "audiovisual",
      "artículo 25",
      "artículo 39",
      "artículo 40",
    ],
  },
  {
    id: "jefe-seguridad",
    categoria: "mando",
    nombre: "Jefe de Seguridad",
    normativa: "LEY ART. 23 · D.S. 209 ART. 22–24",
    resumen:
      "Dirige el sistema de vigilancia privada, visa y ejecuta el estudio de seguridad y coordina con la autoridad fiscalizadora.",
    badges: ["TÍTULO ≥ 8 SEM.", "DIPLOMADO ≥ 400H"],
    resaltado: false,
    claves: [
      "jefe de seguridad",
      "400 horas",
      "ocho semestres",
      "8 semestres",
      "estudio de seguridad",
      "invalidez",
      "artículo 23",
      "artículo 24",
    ],
  },
  {
    id: "supervisor",
    categoria: "mando",
    nombre: "Supervisor de Seguridad",
    normativa: "D.S. 209 ART. 108",
    resumen:
      "Supervigila y controla recursos, medios y procedimientos; exige curso de supervisión de 120h (o 20h–30h según perfil previo).",
    badges: ["SUPERVISIÓN Y CONTROL", "ART. 108 D.S. 209"],
    resaltado: false,
    claves: [
      "supervisor",
      "120 horas",
      "30 horas",
      "20 horas",
      "supervigil",
      "artículo 108",
    ],
  },
  {
    id: "capacitador",
    categoria: "capacitacion",
    nombre: "Capacitador",
    normativa: "LEY ART. 60 · D.S. 209 ART. 103–105",
    resumen:
      "Imparte formación y perfeccionamiento con título/licenciatura, diplomado ≥ 400h (o excepciones) y requisitos por asignatura.",
    badges: ["DIPLOMADO ≥ 400H", "POR ASIGNATURA"],
    resaltado: false,
    claves: [
      "capacitador",
      "diplomado",
      "400 horas",
      "asignatura",
      "examen práctico",
      "artículo 103",
      "artículo 104",
      "artículo 105",
    ],
  },
];

const FILTROS_CATEGORIA = [
  { id: "todos", label: "Todos los roles (9)" },
  { id: "operativos", label: "Operativos (5)" },
  { id: "mando", label: "Mando y supervisión (3)" },
  { id: "capacitacion", label: "Capacitación (1)" },
];

const ENFOQUES_CCTV = [
  {
    id: "todos",
    label: "Todo Operador CCTV y Alarmas",
    palabras: [],
  },
  {
    id: "monitoreo-alarmas",
    label: "Cámaras, CCTV y detección de alarmas",
    palabras: ["cámara", "cámaras", "cctv", "alarma", "monitore", "control"],
  },
  {
    id: "grabacion-privacidad",
    label: "Grabación, respaldo y privacidad de datos",
    palabras: [
      "grabacion",
      "grabación",
      "filmación",
      "registro",
      "privacidad",
      "reserva",
      "datos",
    ],
  },
  {
    id: "coordinacion-protocolo",
    label: "Protocolos de alerta y coordinación policial",
    palabras: ["policía", "policial", "denuncia", "emergencia", "protocolo", "incidente"],
  },
];

function obtenerPreguntasRolBase(rol) {
  if (!rol) return [];
  const directas = preguntasData.filter(
    (p) => p.rol === rol.id || (Array.isArray(p.roles) && p.roles.includes(rol.id))
  );
  const idsIncluidos = new Set(directas.map((p) => p.id));
  const claves = rol.claves || [];

  const afines = preguntasData.filter((p) => {
    if (idsIncluidos.has(p.id)) return false;
    const texto = `${p.enunciado || ""} ${p.unidad || ""} ${p.tematica || ""}`.toLowerCase();
    return claves.some((clave) => texto.includes(clave.toLowerCase()));
  });

  return [...directas, ...afines.slice(0, Math.max(0, 14 - directas.length))];
}

function obtenerPreguntasEnfoqueCCTV(rolCCTV, enfoqueId) {
  const base = obtenerPreguntasRolBase(rolCCTV);
  if (enfoqueId === "todos") return base;

  const enfoque = ENFOQUES_CCTV.find((e) => e.id === enfoqueId);
  if (!enfoque || enfoque.palabras.length === 0) return base;

  const filtradas = base.filter((p) => {
    const texto = `${p.enunciado || ""} ${p.unidad || ""} ${p.tematica || ""} ${p.explicacion || ""}`.toLowerCase();
    return enfoque.palabras.some((kw) => texto.includes(kw.toLowerCase()));
  });

  return filtradas.length > 0 ? filtradas : base;
}

export default function RolesVista({ onVolver, onIniciarTestRol }) {
  const [categoriaActiva, setCategoriaActiva] = useState("todos");
  const [configurandoCCTV, setConfigurandoCCTV] = useState(false);
  const [enfoqueCCTV, setEnfoqueCCTV] = useState("todos");
  const [modoCCTV, setModoCCTV] = useState("estudio"); // "estudio" | "examen"

  const rolCCTV = useMemo(
    () => ROLES_SEGURIDAD.find((r) => r.id === "operador-cctv"),
    []
  );

  const rolesConConteo = useMemo(
    () =>
      ROLES_SEGURIDAD.map((rol) => ({
        ...rol,
        totalPreguntas: obtenerPreguntasRolBase(rol).length,
      })),
    []
  );

  const rolesVisibles = useMemo(
    () =>
      categoriaActiva === "todos"
        ? rolesConConteo
        : rolesConConteo.filter((r) => r.categoria === categoriaActiva),
    [categoriaActiva, rolesConConteo]
  );

  const preguntasCCTVSeleccionadas = useMemo(
    () => obtenerPreguntasEnfoqueCCTV(rolCCTV, enfoqueCCTV),
    [rolCCTV, enfoqueCCTV]
  );

  const handleSeleccionRol = (rol) => {
    if (rol.id === "operador-cctv") {
      setConfigurandoCCTV(true);
      return;
    }
    onIniciarTestRol?.(rol, { modo: "estudio", preguntasPersonalizadas: null });
  };

  const iniciarTestCCTVConfigurado = () => {
    if (!rolCCTV) return;
    onIniciarTestRol?.(rolCCTV, {
      modo: modoCCTV,
      preguntasPersonalizadas: preguntasCCTVSeleccionadas,
      subtemaLabel:
        ENFOQUES_CCTV.find((e) => e.id === enfoqueCCTV)?.label || null,
    });
  };

  if (configurandoCCTV && rolCCTV) {
    return (
      <div className="relative w-full max-w-[820px] overflow-hidden bg-gradient-to-b from-[#0C1220] to-[#080C16] border border-gold/30 rounded-3xl shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
        <div className="absolute inset-x-0 top-0 h-44 bg-[radial-gradient(ellipse_at_top,rgba(212,175,55,0.16),transparent_70%)] pointer-events-none" />
        <div className="absolute inset-x-0 top-0 h-36 bg-dot-pattern pointer-events-none opacity-75" />

        <header className="relative z-10 flex items-center justify-between gap-3 px-5 sm:px-8 py-4 border-b border-white/10 bg-[#0B101B]/90">
          <button
            type="button"
            onClick={() => setConfigurandoCCTV(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-surface/90 border border-gold/40 text-gold text-xs font-bold hover:bg-gold/10 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Roles
          </button>

          <span className="text-[11px] sm:text-xs font-bold tracking-[0.14em] uppercase text-gold text-center">
            ROL OPERADOR CCTV Y ALARMAS · D.S. 209 ART. 111
          </span>

          <span className="text-xs font-bold text-ink-muted tabular-nums">
            {preguntasCCTVSeleccionadas.length} preg.
          </span>
        </header>

        <div className="relative z-10 p-5 sm:p-8 flex flex-col gap-6">
          <section className="text-center flex flex-col items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-ink">
              Test <span className="text-gold">Operador CCTV y Alarmas</span>
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted max-w-xl">
              Configura tu enfoque operativo y el tipo de corrección antes de iniciar la práctica. Referencia orientadora: 60% mínimo.
            </p>
          </section>

          <section className="bg-surface/90 border border-white/10 rounded-2xl p-5 flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label
                htmlFor="selector-enfoque-cctv"
                className="text-[11px] font-bold tracking-wider uppercase text-ink-muted flex items-center gap-1.5"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-gold" />
                ¿Qué enfoque quieres practicar?
              </label>
              <select
                id="selector-enfoque-cctv"
                value={enfoqueCCTV}
                onChange={(e) => setEnfoqueCCTV(e.target.value)}
                className="w-full rounded-xl bg-canvas border border-white/15 focus:border-gold px-4 py-3 text-sm font-semibold text-ink outline-none transition"
              >
                {ENFOQUES_CCTV.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
              <p className="text-xs text-ink-muted">
                Se cargarán{" "}
                <strong className="text-gold">
                  {preguntasCCTVSeleccionadas.length} preguntas
                </strong>{" "}
                vinculadas a monitoreo, alarmas y normativa del rol.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-bold tracking-wider uppercase text-ink-muted">
                ¿Cómo quieres que se corrija?
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setModoCCTV("estudio")}
                  className={`text-left rounded-xl p-4 border transition flex flex-col gap-1 ${
                    modoCCTV === "estudio"
                      ? "bg-gold/15 border-gold text-ink"
                      : "bg-canvas/85 border-white/10 text-ink-muted hover:border-gold/40"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-ink">
                    <GraduationCap className="w-4 h-4 text-gold" /> Estudio
                  </span>
                  <span className="text-xs text-ink-muted">
                    Corrige cada pregunta al momento con su explicación normativa.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setModoCCTV("examen")}
                  className={`text-left rounded-xl p-4 border transition flex flex-col gap-1 ${
                    modoCCTV === "examen"
                      ? "bg-gold/15 border-gold text-ink"
                      : "bg-canvas/85 border-white/10 text-ink-muted hover:border-gold/40"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-ink">
                    <ClipboardCheck className="w-4 h-4 text-gold" /> Examen
                  </span>
                  <span className="text-xs text-ink-muted">
                    Avanza y revisa respuestas sin pistas hasta cerrar el intento.
                  </span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={iniciarTestCCTVConfigurado}
              className="w-full min-h-[52px] py-3.5 rounded-xl bg-gradient-to-b from-[#E5C158] to-[#C5A059] hover:brightness-110 text-canvasDeep font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition shadow-[0_4px_18px_rgba(212,175,55,0.25)]"
            >
              <span>Iniciar test CCTV</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </section>

          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="bg-surface/80 border border-white/10 rounded-xl p-3.5">
              <div className="text-xl font-black text-gold tabular-nums">
                {preguntasCCTVSeleccionadas.length}
              </div>
              <div className="text-[11px] text-ink-muted mt-0.5">
                Preguntas en la sesión
              </div>
            </div>
            <div className="bg-surface/80 border border-white/10 rounded-xl p-3.5">
              <div className="text-xl font-black text-ink">Art. 111</div>
              <div className="text-[11px] text-ink-muted mt-0.5">
                Referencia D.S. N° 209
              </div>
            </div>
            <div className="bg-surface/80 border border-white/10 rounded-xl p-3.5">
              <div className="text-xl font-black text-ok-text">60%</div>
              <div className="text-[11px] text-ink-muted mt-0.5">
                Umbral referencial
              </div>
            </div>
            <div className="bg-surface/80 border border-white/10 rounded-xl p-3.5">
              <div className="text-xl font-black text-ink">V / F</div>
              <div className="text-[11px] text-ink-muted mt-0.5">
                Verdadero o Falso
              </div>
            </div>
          </section>

          <section className="bg-canvas/75 border border-white/10 rounded-2xl p-4 sm:p-5 text-xs text-ink-muted leading-relaxed">
            <strong className="text-ink block mb-1">
              ¿Qué abarca este rol en el marco normativo?
            </strong>
            Cubre operación de cámaras y sistemas de alarma en centros de control, detección temprana de incidencias, resguardo y confidencialidad de registros, y coordinación oportuna a nivel interno y con las policías conforme a la Ley N° 21.659 y el Decreto N° 209.
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full max-w-[1060px] overflow-hidden bg-gradient-to-b from-[#0C1220] to-[#080C16] border border-gold/25 rounded-3xl shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
      <div className="absolute inset-x-0 top-0 h-48 bg-[radial-gradient(ellipse_at_top,rgba(212,175,55,0.14),transparent_70%)] pointer-events-none" />
      <div className="absolute inset-x-0 top-0 h-40 bg-dot-pattern pointer-events-none opacity-75" />

      <header className="relative z-10 flex items-center justify-between gap-3 px-5 sm:px-8 py-4 border-b border-white/10 bg-[#0B101B]/90">
        <button
          type="button"
          onClick={onVolver}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-surface/90 border border-gold/40 text-gold text-xs font-bold hover:bg-gold/10 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Volver
        </button>

        <span className="text-[11px] sm:text-xs font-bold tracking-[0.14em] uppercase text-gold inline-flex items-center gap-1.5 text-center">
          <ShieldCheck className="w-4 h-4 shrink-0" /> ROLES DE SEGURIDAD · LEY 21.659 &amp; D.S. 209
        </span>

        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted shrink-0">
          <Users className="w-3.5 h-3.5 text-gold" /> {ROLES_SEGURIDAD.length} roles
        </span>
      </header>

      <div className="relative z-10 p-5 sm:p-8 flex flex-col gap-6">
        <section className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-ink">
              Roles y funciones en <span className="text-gold">Seguridad Privada</span>
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted">
              Revisa el marco normativo, carga horaria o vigencia de cada rol y lanza una práctica enfocada sin límite de tiempo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {FILTROS_CATEGORIA.map((filtro) => (
              <button
                key={filtro.id}
                type="button"
                onClick={() => setCategoriaActiva(filtro.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
                  categoriaActiva === filtro.id
                    ? "bg-gold text-canvasDeep border-gold"
                    : "bg-surface/90 text-ink-muted border-white/10 hover:text-ink hover:border-gold/40"
                }`}
              >
                {filtro.label}
              </button>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rolesVisibles.map((rol) => (
            <article
              key={rol.id}
              className={`rounded-2xl p-5 flex flex-col justify-between gap-4 border transition ${
                rol.resaltado
                  ? "bg-[#111827] border-gold/55 shadow-[0_0_24px_rgba(212,175,55,0.08)]"
                  : "bg-surface/90 border-white/10 hover:border-gold/35"
              }`}
            >
              <div className="flex flex-col gap-2.5">
                <span className="text-[10px] sm:text-[11px] font-bold tracking-wider uppercase text-gold">
                  {rol.normativa}
                </span>

                <h2
                  className={`text-lg sm:text-xl font-extrabold leading-snug ${
                    rol.resaltado ? "text-gold" : "text-ink"
                  }`}
                >
                  {rol.nombre}
                </h2>

                <p className="text-xs sm:text-[13px] text-ink-muted leading-relaxed">
                  {rol.resumen}
                </p>
              </div>

              <div className="flex flex-col gap-3.5 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {rol.badges.map((badge) => (
                      <span
                        key={badge}
                        className="px-2.5 py-1 rounded-md bg-canvas border border-white/10 text-[10px] font-bold tracking-wider uppercase text-ink whitespace-nowrap"
                      >
                        {badge}
                      </span>
                    ))}
                  </div>

                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gold/10 border border-gold/30 text-[10px] font-bold text-gold tabular-nums whitespace-nowrap">
                    <BookOpen className="w-3 h-3" /> {rol.totalPreguntas} preg.
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleSeleccionRol(rol)}
                  className="w-full py-2.5 px-4 rounded-xl bg-canvas/90 hover:bg-gold/15 border border-white/15 hover:border-gold/50 text-ink hover:text-gold font-bold text-xs sm:text-sm transition flex items-center justify-center gap-1.5"
                >
                  <span>
                    {rol.id === "operador-cctv" ? "Configurar test CCTV" : "Hacer el test"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
