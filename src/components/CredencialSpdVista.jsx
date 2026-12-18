import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileCheck2,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

const STORAGE_KEY = "testos10_checklist_credencial_spd_v1";

const PASOS_CREDENCIAL = [
  {
    numero: 1,
    etapa: "curso",
    titulo: "Aprueba el curso de formación (90 horas)",
    resumen: "En una entidad capacitadora autorizada conforme a la normativa vigente.",
    detalle:
      "Para postular a guardia de seguridad debes cursar y aprobar la formación correspondiente (90 horas pedagógicas según la malla vigente). Verifica que la entidad esté debidamente autorizada y que cumplas con la asistencia exigida para rendir el examen.",
  },
  {
    numero: 2,
    etapa: "examen",
    titulo: "Rinde y aprueba el examen ante Carabineros de Chile",
    resumen: "Requisito previo para tramitar tu acreditación ante la SPD.",
    detalle:
      "Al finalizar la capacitación se rinde el examen ante Carabineros de Chile en su rol fiscalizador. Una vez aprobado, la aprobación queda registrada para continuar el proceso de acreditación y emisión/descarga de certificaciones en la plataforma oficial.",
  },
  {
    numero: 3,
    etapa: "documentos",
    titulo: "Revisa requisitos y reúne tu documentación",
    resumen: "Cédula, estudios, salud física/psíquica, antecedentes y curso.",
    detalle:
      "Asegúrate de cumplir los requisitos generales del artículo 46 de la Ley N° 21.659 (mayor de edad, enseñanza media o equivalente, castellano, salud física y psíquica compatible, antecedentes/inhabilidades y residencia definitiva si eres extranjero) y ten digitalizados los documentos solicitados en el formulario.",
  },
  {
    numero: 4,
    etapa: "tramite",
    titulo: "Ingresa con ClaveÚnica a la Plataforma de Seguridad Privada",
    resumen: "Portal oficial segprivada.minsegpublica.gob.cl · Trámite personal.",
    detalle:
      "Ingresa con tu RUN y ClaveÚnica en segprivada.minsegpublica.gob.cl. Es un trámite personal: completa los datos requeridos, adjunta cada archivo en el apartado correspondiente y guarda los cambios antes de enviar la solicitud.",
  },
  {
    numero: 5,
    etapa: "credencial",
    titulo: "Recibe tu resolución/credencial (vigencia de 4 años)",
    resumen: "Válida por 4 años según la Ley N° 21.659; descárgala y consúltala en línea.",
    detalle:
      "Una vez revisada y aprobada la solicitud por la Subsecretaría de Prevención del Delito, podrás consultar y descargar tus documentos/credencial en la plataforma oficial. Recuerda que la certificación de guardia de seguridad tiene una vigencia de 4 años (Art. 60 Ley N° 21.659).",
  },
];

const ITEMS_CHECKLIST = [
  {
    id: "clave_unica",
    etiqueta: "ClaveÚnica activa y correo electrónico de uso frecuente",
    nota: "Necesaria para ingresar a la Plataforma de Seguridad Privada y recibir notificaciones.",
  },
  {
    id: "cedula",
    etiqueta: "Cédula de identidad vigente por ambos lados",
    nota: "O comprobante de residencia definitiva vigente si eres persona extranjera.",
  },
  {
    id: "estudios",
    etiqueta: "Certificado de licencia de enseñanza media o equivalente",
    nota: "Emitido por el Ministerio de Educación (o legalizado/apostillado si corresponde).",
  },
  {
    id: "salud_fisica",
    etiqueta: "Certificado de salud física compatible",
    nota: "Emitido por médico cirujano habilitado; revisa plazos de vigencia exigidos.",
  },
  {
    id: "salud_psiquica",
    etiqueta: "Certificado de salud psíquica compatible",
    nota: "Emitido por psicólogo o médico psiquiatra habilitado; revisa plazos de vigencia exigidos.",
  },
  {
    id: "antecedentes",
    etiqueta: "Certificado de antecedentes para fines especiales",
    nota: "Suele exigirse con antigüedad acotada (ej. no superior a 30 días), sácalo al final.",
  },
  {
    id: "situacion_militar",
    etiqueta: "Situación militar al día (cuando corresponda)",
    nota: "Conforme a la normativa de reclutamiento y movilización aplicable a tu caso.",
  },
  {
    id: "curso_aprobado",
    etiqueta: "Certificado de aprobación del curso y examen rendido",
    nota: "Descargable o consultable en la plataforma oficial una vez procesado.",
  },
  {
    id: "declaraciones",
    etiqueta: "Declaraciones juradas / antecedentes del Art. 46",
    nota: "Revisa los formatos o indicaciones vigentes dentro del mismo formulario de la SPD.",
  },
];

const FILTROS_ETAPA = [
  { id: "todos", label: "Ver todos los pasos" },
  { id: "curso", label: "Haciendo el curso" },
  { id: "examen", label: "Esperando examen" },
  { id: "documentos", label: "Reuniendo papeles" },
  { id: "tramite", label: "Trámite SPD" },
  { id: "credencial", label: "Credencial y vigencia" },
];

export default function CredencialSpdVista({ onVolver, onIrSimulacro }) {
  const [etapaActiva, setEtapaActiva] = useState("todos");
  const [abiertos, setAbiertos] = useState({ 1: true, 4: true });
  const [marcados, setMarcados] = useState(() => {
    try {
      const guardado = localStorage.getItem(STORAGE_KEY);
      return guardado ? JSON.parse(guardado) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(marcados));
    } catch {
      // Ignorar errores de almacenamiento en modo privado
    }
  }, [marcados]);

  const togglePaso = (numero) => {
    setAbiertos((prev) => ({ ...prev, [numero]: !prev[numero] }));
  };

  const toggleItem = (id) => {
    setMarcados((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const reiniciarChecklist = () => {
    setMarcados({});
  };

  const pasosVisibles =
    etapaActiva === "todos"
      ? PASOS_CREDENCIAL
      : PASOS_CREDENCIAL.filter((p) => p.etapa === etapaActiva);

  const totalListos = ITEMS_CHECKLIST.filter((item) => Boolean(marcados[item.id])).length;
  const porcentajeChecklist = Math.round((totalListos / ITEMS_CHECKLIST.length) * 100);

  return (
    <div className="relative w-full max-w-[1040px] overflow-hidden bg-gradient-to-b from-[#0C1220] to-[#080C16] border border-gold/25 rounded-3xl shadow-2xl">
      <div className="absolute inset-x-0 top-0 h-44 bg-dot-pattern pointer-events-none opacity-75" />

      <header className="relative z-10 flex items-center justify-between gap-3 px-5 sm:px-8 py-4 border-b border-white/10 bg-[#0B101B]/90">
        <button
          type="button"
          onClick={onVolver}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gold/40 text-gold text-xs font-semibold hover:bg-gold/10 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Volver
        </button>

        <span className="text-[11px] sm:text-xs font-bold tracking-widest uppercase text-gold inline-flex items-center gap-1.5 text-center">
          <Award className="w-3.5 h-3.5 shrink-0" /> CREDENCIAL GUARDIA · SPD
        </span>

        <a
          href="https://segprivada.minsegpublica.gob.cl/"
          target="_blank"
          rel="noopener noreferrer"
          className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-gold hover:underline"
        >
          Portal SPD <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </header>

      <div className="relative z-10 p-5 sm:p-8 flex flex-col gap-7">
        {/* Encabezado */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-bold tracking-wider uppercase text-gold">
              LEY N° 21.659 · DECRETO N° 209 · CLAVEÚNICA
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-ink">
              Paso a paso para obtener tu <span className="text-gold">Credencial de Guardia</span>
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted max-w-2xl">
              Aprobar el curso es el inicio: primero debes rendir el examen ante Carabineros de Chile y luego
              gestionar tu acreditación en la Plataforma de Seguridad Privada con ClaveÚnica.
            </p>
          </div>

          {onIrSimulacro && (
            <button
              type="button"
              onClick={onIrSimulacro}
              className="self-start md:self-auto px-4 py-2.5 rounded-xl bg-gold text-canvasDeep font-bold text-xs hover:brightness-110 transition shrink-0"
            >
              Practicar para el examen →
            </button>
          )}
        </div>

        {/* Ruta visual en 4 hitos */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { paso: "1", titulo: "Curso 90h", sub: "Entidad autorizada" },
            { paso: "2", titulo: "Examen Carabineros", sub: "Aprobación previa" },
            { paso: "3", titulo: "Solicitud SPD", sub: "ClaveÚnica en línea" },
            { paso: "4", titulo: "Credencial (4 años)", sub: "Vigencia Art. 60" },
          ].map((hito) => (
            <div
              key={hito.paso}
              className="bg-surface/90 border border-white/10 rounded-2xl p-4 flex flex-col gap-1"
            >
              <span className="text-[11px] font-black text-gold">PASO {hito.paso}</span>
              <span className="text-sm font-extrabold text-ink">{hito.titulo}</span>
              <span className="text-xs text-ink-muted">{hito.sub}</span>
            </div>
          ))}
        </div>

        {/* Filtro rápido por etapa */}
        <div className="flex flex-col gap-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            ¿En qué etapa vas?
          </span>
          <div className="flex flex-wrap gap-2">
            {FILTROS_ETAPA.map((f) => {
              const activa = etapaActiva === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setEtapaActiva(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                    activa
                      ? "bg-gold text-canvasDeep border-gold"
                      : "bg-surface/80 text-ink-muted border-white/10 hover:border-gold/40 hover:text-ink"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Acordeón paso a paso */}
        <div className="flex flex-col gap-3">
          {pasosVisibles.map((paso) => {
            const estaAbierto = Boolean(abiertos[paso.numero]);
            return (
              <div
                key={paso.numero}
                className="bg-surface/90 border border-white/10 rounded-2xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => togglePaso(paso.numero)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] transition"
                >
                  <div className="flex items-start sm:items-center gap-3.5">
                    <span className="w-8 h-8 rounded-full bg-gold/15 border border-gold/40 text-gold font-black text-xs flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
                      {paso.numero}
                    </span>
                    <div>
                      <h2 className="text-sm sm:text-base font-extrabold text-ink">
                        {paso.titulo}
                      </h2>
                      <p className="text-xs text-ink-muted">{paso.resumen}</p>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-gold shrink-0 transition-transform ${
                      estaAbierto ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {estaAbierto && (
                  <div className="px-5 pb-4 pt-1 border-t border-white/5 text-xs sm:text-sm text-ink-muted leading-relaxed">
                    {paso.detalle}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Checklist de documentos */}
        <section className="bg-surface/90 border border-gold/25 rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-bold uppercase tracking-wider text-gold inline-flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4" /> Checklist de preparación
              </span>
              <h2 className="text-lg font-extrabold text-ink">
                Documentos y requisitos habituales a preparar
              </h2>
              <p className="text-xs text-ink-muted">
                Tu avance se guarda en este dispositivo ({totalListos} de {ITEMS_CHECKLIST.length} listos ·{" "}
                {porcentajeChecklist}%).
              </p>
            </div>

            <button
              type="button"
              onClick={reiniciarChecklist}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs font-semibold text-ink-muted hover:text-ink hover:border-white/30 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Limpiar marca
            </button>
          </div>

          <div className="w-full h-2 rounded-full bg-canvas overflow-hidden">
            <div
              className="h-full bg-gold transition-all duration-300"
              style={{ width: `${porcentajeChecklist}%` }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {ITEMS_CHECKLIST.map((item) => {
              const listo = Boolean(marcados[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition ${
                    listo
                      ? "bg-emerald-950/25 border-emerald-500/40"
                      : "bg-canvas/70 border-white/10 hover:border-gold/35"
                  }`}
                >
                  <CheckCircle2
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      listo ? "text-emerald-400" : "text-ink-muted/50"
                    }`}
                  />
                  <div className="flex flex-col gap-0.5">
                    <span
                      className={`text-xs font-bold ${
                        listo ? "text-emerald-200 line-through decoration-emerald-500/50" : "text-ink"
                      }`}
                    >
                      {item.etiqueta}
                    </span>
                    <span className="text-[11px] text-ink-muted leading-snug">{item.nota}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-white/10 flex items-start gap-2.5 text-[11px] text-ink-muted leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-gold shrink-0 mt-0.5" />
            <span>
              Esta guía es de apoyo orientativo y no reemplaza los canales oficiales. Antes de subir archivos o enviar
              tu solicitud, revisa siempre los requisitos, formatos y avisos vigentes en{" "}
              <a
                href="https://segprivada.minsegpublica.gob.cl/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gold underline"
              >
                segprivada.minsegpublica.gob.cl
              </a>{" "}
              y en el texto vigente de la Ley N° 21.659 y el Decreto N° 209.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
