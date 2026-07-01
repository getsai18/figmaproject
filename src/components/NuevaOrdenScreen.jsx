import { useState, useEffect, useMemo, useRef } from 'react';
import {
  ChevronLeft, ChevronRight, ChevronDown,
  ClipboardList, Shirt, Image, Pencil, Upload,
  Plus, PlusCircle, Info, TriangleAlert, CheckCircle,
  GripVertical, ArrowDownUp,
} from 'lucide-react';
import AdjuntoItem from './AdjuntoItem';
import { prendasCatalogo, tallasConfig } from '../data/catalogos';
import { generarCodigo, tipoSolicitudLimpio } from '../utils/helpers';

function StepBar({ substepActual, maxSubstep, onGoSubstepNav }) {
  const steps = [
    { n: 1, label: 'General' },
    { n: 2, label: 'Prendas' },
    { n: 3, label: 'Áreas' },
    { n: 4, label: 'Secuencia' },
    { n: 5, label: 'Resumen' },
  ];
  return (
    <div className="flex items-center mb-7 flex-wrap gap-1">
      {steps.map((s, idx) => {
        const isDone = s.n < substepActual;
        const isActive = s.n === substepActual;
        const isVisited = s.n <= maxSubstep;
        const cls = `step${isActive ? ' active' : ''}${isDone ? ' done' : ''}`;
        return (
          <div key={s.n} style={{ display: 'contents' }}>
            <div
              className={cls}
              style={{ cursor: isVisited ? 'pointer' : 'default', opacity: isVisited ? 1 : 0.4 }}
              onClick={() => isVisited && onGoSubstepNav(s.n)}
              title={s.label}
            >
              <div className="step-dot">{isDone ? '✓' : s.n}</div>
              {s.label}
            </div>
            {idx < steps.length - 1 && <div className="step-line"></div>}
          </div>
        );
      })}
    </div>
  );
}

function ActividadOpciones({ act, areaIdx, actIdx, onSelectTagOp, onToggleMulti, onTextChange, onCustomOtroToggle, onCustomOtroChange }: any) {
  if (act.tipo === 'texto') {
    return (
      <textarea
        className="w-full min-h-16 p-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 resize-y outline-none focus:border-gray-400 font-sans mt-1"
        placeholder="Escribe aquí…"
        value={act.selectedOptions?.[0] || ''}
        onChange={e => onTextChange(areaIdx, actIdx, e.target.value)}
      />
    );
  }
  const multi = act.tipo === 'checkbox';
  return (
    <div className="tag-group">
      {act.opciones.map((op: string) => {
        const esOtro = op === '__otro__' || op === 'Otro';
        const isSelected = esOtro
          ? act.selectedOptions?.some((o: string) => o.startsWith('Otro: ') || o === '__otro__' || o === 'Otro')
          : act.selectedOptions?.includes(op);

        if (esOtro) {
          const otroVal = act.selectedOptions?.find((o: string) => o.startsWith('Otro: ') || o === '__otro__' || o === 'Otro') || '';
          const otroText = otroVal.startsWith('Otro: ') ? otroVal.substring(6) : '';
          return (
            <div key={op} className="flex items-center gap-2 flex-wrap mt-1">
              <div
                className={`tag-option ${multi ? 'multi' : ''} ${isSelected ? 'selected' : ''}`}
                onClick={() => {
                  if (isSelected) {
                    if (multi) {
                      const newOpts = (act.selectedOptions || []).filter((o: string) => !(o.startsWith('Otro: ') || o === '__otro__' || o === 'Otro'));
                      onCustomOtroToggle(areaIdx, actIdx, newOpts);
                    }
                  } else {
                    if (multi) {
                      onCustomOtroToggle(areaIdx, actIdx, [...(act.selectedOptions || []), '__otro__']);
                    } else {
                      onCustomOtroToggle(areaIdx, actIdx, ['__otro__']);
                    }
                  }
                }}
              >
                Otro
              </div>
              {isSelected && (
                <input
                  type="text"
                  placeholder="Especificar..."
                  value={otroText}
                  onChange={e => onCustomOtroChange(areaIdx, actIdx, e.target.value, multi)}
                  className="px-2.5 py-1 text-xs border border-gray-300 rounded-md outline-none focus:border-gray-500 bg-white min-w-[150px] flex-1 max-w-[250px]"
                />
              )}
            </div>
          );
        }

        return (
          <div
            key={op}
            className={`tag-option ${multi ? 'multi' : ''} ${isSelected ? 'selected' : ''}`}
            onClick={() => {
              if (multi) onToggleMulti(areaIdx, actIdx, op);
              else onSelectTagOp(areaIdx, actIdx, op);
            }}
          >
            {op}
          </div>
        );
      })}
    </div>
  );
}


function AreasForm({ areasActivas, onToggleArea, onQuitarActividad, onAbrirModalActividades, onSelectTagOp, onToggleMulti, onTextChange, tpuAlert }) {
  return (
    <div>
      {areasActivas.map((area, ai) => {
        const activa = area.activa;
        return (
          <div key={area.nombre} className="area-block">
            <div className={`area-header${activa ? '' : ' area-header-inactive'}`}>
              <div className="area-dot" style={{ background: area.color, opacity: activa ? 1 : 0.4 }}></div>
              <span style={{ opacity: activa ? 1 : 0.5 }}>{area.nombre}</span>
              {activa && area.actividades.length > 0 && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-blue-50 text-blue-700">{area.actividades.length}</span>
              )}
              <div className="flex items-center gap-2 ml-auto">
                <span className="text-xs text-gray-400">{activa ? 'Participa' : 'No participa'}</span>
                <label className="switch" onClick={e => e.stopPropagation()}>
                  <input type="checkbox" checked={activa} onChange={e => onToggleArea(ai, e.target.checked)} />
                  <div className="switch-track"></div>
                  <div className="switch-thumb"></div>
                </label>
              </div>
            </div>
            {activa && (
              <div className="area-body">
                {area.actividades.map((act, li) => (
                  <div key={`${act.nombre}-${li}`} className="actividad-simple-row">
                    <div className="actividad-simple-inner">
                      <div className="actividad-label flex items-center gap-2">
                        {act.nombre}
                        {act.tipo === 'checkbox'
                          ? <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-green-100 text-green-700 normal-case tracking-normal">opción múltiple</span>
                          : act.tipo === 'radio'
                          ? <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 normal-case tracking-normal">opción única</span>
                          : act.tipo === 'texto'
                          ? <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 normal-case tracking-normal">texto libre</span>
                          : null
                        }
                      </div>
                      <ActividadOpciones
                        act={act}
                        areaIdx={ai}
                        actIdx={li}
                        onSelectTagOp={onSelectTagOp}
                        onToggleMulti={onToggleMulti}
                        onTextChange={onTextChange}
                      />
                      {act.nota && (
                        <div className="flex items-start gap-2 mt-2.5 p-2.5 rounded-lg bg-yellow-50 border border-yellow-200">
                          <Info className="w-3.5 h-3.5 text-yellow-600 flex-shrink-0 mt-0.5" />
                          <div className="text-xs text-yellow-800 leading-relaxed font-medium">
                            {act.nota}
                          </div>
                        </div>
                      )}
                    </div>
                    <button
                      className="flex-shrink-0 px-2.5 py-1 rounded-md text-xs font-semibold text-red-500 border border-red-200 hover:bg-red-50 mt-5 transition-colors"
                      onClick={() => onQuitarActividad(ai, li)}
                    >
                      Quitar
                    </button>
                  </div>
                ))}
                <div className="add-actividad-row" onClick={() => onAbrirModalActividades(ai)}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar actividad</span>
                </div>
              </div>
            )}
          </div>
        );
      })}
      {tpuAlert && (
        <div className="flex items-start gap-3 p-3.5 rounded-lg bg-yellow-50 border border-yellow-200 text-yellow-700 mb-4">
          <TriangleAlert className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <div className="text-xs leading-relaxed">
            <strong className="font-semibold block">TPU 3D seleccionado</strong>
            El tiempo de fabricación se extiende 10–15 días hábiles. Coordina con el cliente.
          </div>
        </div>
      )}
    </div>
  );
}

const ITEM_H = 84; // card height (72px) + gap (12px) — fixed for smooth absolute-position animations

function SecuenciaStep({ areasActivas, areasSecuencia, setAreasSecuencia, onGoSubstep }) {
  const [dragIdx, setDragIdx] = useState(null);
  const [dropIdx, setDropIdx] = useState(null);
  const gripPressed = useRef(false);

  useEffect(() => {
    const activeNames = (areasActivas || []).filter(a => a.activa).map(a => a.nombre);
    const currentValid = areasSecuencia.filter(n => activeNames.includes(n));
    const newNames = activeNames.filter(n => !areasSecuencia.includes(n));
    if (currentValid.length !== areasSecuencia.length || newNames.length > 0) {
      setAreasSecuencia([...currentValid, ...newNames]);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Live preview order — recomputed on every dragOver so numbers and positions update in real time
  const previewOrder = useMemo(() => {
    if (dragIdx === null || dropIdx === null || dragIdx === dropIdx) return areasSecuencia;
    const next = [...areasSecuencia];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(dropIdx, 0, moved);
    return next;
  }, [areasSecuencia, dragIdx, dropIdx]);

  // Name → preview slot index for positioning and numbering
  const slotOf = useMemo(() => {
    const m = {};
    previewOrder.forEach((n, i) => { m[n] = i; });
    return m;
  }, [previewOrder]);

  function commitDrop() {
    if (dragIdx === null || dropIdx === null || dragIdx === dropIdx) {
      setDragIdx(null); setDropIdx(null); return;
    }
    const next = [...areasSecuencia];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(dropIdx, 0, moved);
    setAreasSecuencia(next);
    setDragIdx(null); setDropIdx(null);
  }

  const activeAreas = (areasActivas || []).filter(a => a.activa);
  const anyDragging = dragIdx !== null;

  if (activeAreas.length === 0) {
    return (
      <div>
        <div className="flex items-center gap-3 px-4 py-3 mb-4 bg-yellow-50 border border-yellow-100 rounded-xl">
          <TriangleAlert className="w-4 h-4 text-yellow-500 flex-shrink-0" />
          <p className="text-xs text-yellow-700 font-medium">
            No hay áreas activas. Regresa al paso anterior y activa al menos un área para configurar la secuencia de producción.
          </p>
        </div>
        <div className="form-nav">
          <button onClick={() => onGoSubstep(3)} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-white border border-gray-200 rounded-lg hover:bg-gray-50">
            <ChevronLeft className="w-4 h-4" /> Anterior
          </button>
          <div></div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-3 px-4 py-3 mb-5 bg-blue-50 border border-blue-100 rounded-xl">
        <ArrowDownUp className="w-4 h-4 text-blue-500 flex-shrink-0" />
        <p className="text-xs text-blue-700 font-medium">
          Usa el ícono <strong className="font-black">⠿</strong> de cada tarjeta para arrastrarla y reordenar el flujo de producción.
        </p>
      </div>

      {/*
        Absolute-positioned container: each card renders at `top = slot * ITEM_H`.
        When dropIdx changes, slotOf updates → cards transition smoothly to new positions.
        The source card does NOT transition (stays under cursor), others do.
      */}
      <div
        className="relative mb-6"
        style={{ height: `${areasSecuencia.length * ITEM_H}px` }}
        onDragOver={e => e.preventDefault()}
        onDrop={e => { e.preventDefault(); commitDrop(); }}
      >
        {areasSecuencia.map((nombre, originalIdx) => {
          const area = (areasActivas || []).find(a => a.nombre === nombre);
          if (!area) return null;
          const isSource = dragIdx === originalIdx;
          const isTarget = dropIdx === originalIdx && anyDragging && !isSource;
          const slot = slotOf[nombre] ?? originalIdx;
          const seqNum = slot + 1;

          return (
            <div
              key={nombre}
              draggable
              onDragStart={e => {
                if (!gripPressed.current) { e.preventDefault(); return; }
                gripPressed.current = false;
                e.dataTransfer.effectAllowed = 'move';
                setDragIdx(originalIdx);
                setDropIdx(null);
              }}
              onDragEnd={() => { setDragIdx(null); setDropIdx(null); }}
              onDragEnter={e => { e.preventDefault(); if (!isSource) setDropIdx(originalIdx); }}
              onDragOver={e => { e.preventDefault(); if (!isSource) setDropIdx(originalIdx); }}
              onDrop={e => { e.preventDefault(); e.stopPropagation(); commitDrop(); }}
              className={`
                group absolute left-0 right-0 h-[72px]
                flex items-center gap-4 rounded-2xl px-4 select-none border-2
                ${isSource
                  ? 'bg-gray-50 border-dashed border-gray-300 opacity-40 shadow-none'
                  : isTarget
                  ? 'bg-white border-[#050314] shadow-2xl'
                  : 'bg-white border-transparent shadow-sm hover:shadow-md hover:border-gray-100'
                }
              `}
              style={{
                top: `${slot * ITEM_H}px`,
                zIndex: isSource ? 0 : isTarget ? 20 : 1,
                cursor: isSource ? 'grabbing' : 'default',
                transition: isSource
                  ? 'opacity 150ms ease'
                  : 'top 220ms cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 150ms ease, border-color 150ms ease',
              }}
            >
              {/* Sequence number badge — updates in real time via seqNum */}
              <div
                className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center font-black text-base"
                style={{
                  backgroundColor: isSource ? '#f9fafb' : `${area.color}18`,
                  border: `2.5px solid ${isSource ? '#e5e7eb' : area.color}`,
                  color: isSource ? '#d1d5db' : area.color,
                  boxShadow: isSource ? 'none' : `0 0 0 3px ${area.color}14`,
                  transition: 'all 220ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                }}
              >
                {seqNum}
              </div>

              {/* Area info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ background: isSource ? '#e5e7eb' : area.color }}
                  />
                  <span className={`text-sm font-semibold truncate ${isSource ? 'text-gray-300' : 'text-gray-900'}`}>
                    {area.nombre}
                  </span>
                </div>
                <p className={`text-xs ml-4 transition-colors duration-150 ${isTarget ? 'text-[#050314] font-semibold' : isSource ? 'text-gray-300' : 'text-gray-400'}`}>
                  {isTarget ? '↕ Suelta aquí para colocar' : isSource ? 'Moviendo…' : `Etapa ${seqNum}`}
                </p>
              </div>

              {/* Grip handle — only activator for drag */}
              <div
                className={`flex-shrink-0 p-2 rounded-xl transition-all duration-150 cursor-grab active:cursor-grabbing ${
                  isSource
                    ? 'text-gray-200 bg-transparent'
                    : isTarget
                    ? 'text-[#050314] bg-gray-100'
                    : 'text-gray-300 group-hover:text-gray-500 group-hover:bg-gray-50'
                }`}
                onMouseDown={() => { gripPressed.current = true; }}
                onMouseUp={() => { gripPressed.current = false; }}
              >
                <GripVertical className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="form-nav">
        <button onClick={() => onGoSubstep(3)} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-white border border-gray-200 rounded-lg hover:bg-gray-50">
          <ChevronLeft className="w-4 h-4" /> Anterior
        </button>
        <button onClick={() => onGoSubstep(5)} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#050314] text-white rounded-lg hover:bg-gray-800">
          Ver resumen <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function ResumenView({ disciplina, categoria, tipoSolicitud, observaciones, tipoDiseno, prendasSeleccionadas, clothesData, adjuntosData, areasActivas, areasSecuencia, pedidoActivo }) {
  const code = generarCodigo(disciplina, tipoSolicitud, pedidoActivo?.id);
  const grupos = { hombre: [], mujer: [], niño: [] };
  clothesData.forEach(c => { if (grupos[c.conf.type]) grupos[c.conf.type].push(c); });
  const totalPiezas = clothesData.reduce((s, c) => s + (c.conf.tot || 0), 0);

  const disenoBadgeMap = {
    Nuevo: 'bg-blue-50 text-blue-700',
    Pasado: 'bg-green-50 text-green-700',
    Ambos: 'bg-purple-50 text-purple-700',
  };
  const disenoCls = disenoBadgeMap[tipoDiseno] || 'bg-gray-100 text-gray-700';
  const tipoSolDisplay = tipoSolicitudLimpio(tipoSolicitud);

  const areasActuales = areasActivas || [];

  return (
    <div>
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">Código de orden</div>
        <div className="code-box">{code}</div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3 pb-2.5 border-b border-gray-100">Información general</div>
        <div className="resumen-grid">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1">Tipo de diseño</div>
            <span className={`inline-flex px-2.5 py-1 rounded text-sm font-semibold ${disenoCls}`}>{tipoDiseno}</span>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1">Disciplina</div>
            <div className="text-sm font-semibold text-gray-900">{disciplina || '—'}</div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1">Categoría</div>
            <div className="text-sm font-semibold text-gray-900">{categoria || '—'}</div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1">Tipo de solicitud</div>
            <div className="text-sm font-semibold text-gray-900">
              {tipoSolDisplay !== '—' ? tipoSolDisplay : <span className="text-gray-400">Sin especificar</span>}
            </div>
          </div>
          <div style={{ gridColumn: '1/-1' }}>
            <div className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1">Prendas seleccionadas</div>
            <div className="text-sm text-gray-700">{prendasSeleccionadas.join(', ')}</div>
          </div>
        </div>
        {observaciones && (
          <div className="mt-3 pt-3 border-t border-gray-100">
            <div className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1">Observaciones</div>
            <div className="text-sm text-gray-600">{observaciones}</div>
          </div>
        )}
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3 pb-2.5 border-b border-gray-100">
          Prendas y cantidades · <span className="text-green-600 font-bold">{totalPiezas} piezas total</span>
        </div>
        {clothesData.length === 0 ? (
          <div className="text-sm text-gray-400">Sin prendas capturadas</div>
        ) : Object.entries({ Hombre: 'hombre', Mujer: 'mujer', Niño: 'niño' }).map(([label, key]) => {
          const items = grupos[key];
          if (!items.length) return null;
          return (
            <div key={key}>
              <div className="cloth-group-title">{label}</div>
              <div className="cloth-resumen-grid">
                {items.map(c => (
                  <div key={c.id} className="cloth-resumen-card">
                    <div className="cloth-resumen-qty">{c.conf.tot}</div>
                    <div className="cloth-resumen-detail">
                      <div className="cloth-resumen-name">{c.name}</div>
                      <div className="cloth-resumen-talla">Talla {c.conf.size}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3 pb-2.5 border-b border-gray-100">Flujo de producción</div>
        {(() => {
          const areasOrdenadas = areasSecuencia && areasSecuencia.length > 0
            ? areasSecuencia.map(n => areasActuales.find(a => a.nombre === n)).filter(a => a && a.activa && a.actividades.length > 0)
            : areasActuales.filter(a => a.activa && a.actividades.length > 0);
          if (areasOrdenadas.length === 0) {
            return <div className="text-sm text-gray-400">Sin áreas activas</div>;
          }
          return areasOrdenadas.map((area, seqIdx) => (
            <div key={area.nombre}>
              <div className="mb-3">
                <div className="flex items-center gap-2 mb-1.5">
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0"
                    style={{ backgroundColor: area.color + '20', color: area.color, border: `1.5px solid ${area.color}` }}
                  >
                    {seqIdx + 1}
                  </div>
                  <div className="text-xs font-semibold" style={{ color: area.color }}>{area.nombre}</div>
                </div>
                {area.actividades.map((act, ai) => {
                  const opts = act.selectedOptions || [];
                  if (!opts.length) return null;
                  return (
                    <div key={ai} className="mb-1.5 text-xs ml-7">
                      <span className="text-gray-400">{act.nombre}: </span>
                      {act.tipo === 'texto' ? (
                        <span className="text-gray-700 italic">{opts[0]}</span>
                      ) : (
                        <span className="flex flex-wrap gap-1 mt-1 inline-flex">
                          {opts.map(op => (
                            <span key={op} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">{op}</span>
                          ))}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
              {seqIdx < areasOrdenadas.length - 1 && (
                <div className="flex flex-col items-center my-0.5 ml-2.5">
                  <div className="w-0.5 h-3 bg-gray-200"></div>
                  <ChevronDown className="w-3 h-3 text-gray-300" />
                </div>
              )}
            </div>
          ));
        })()}
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3 pb-2.5 border-b border-gray-100">Archivos adjuntos</div>
        <div className="flex flex-wrap gap-2">
          {adjuntosData.length === 0
            ? <span className="text-xs text-gray-400">Sin adjuntos</span>
            : adjuntosData.map(a => (
              <span key={a.id} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">📎 {a.nombre}</span>
            ))
          }
        </div>
      </div>

      <div className="flex items-start gap-3 p-3.5 rounded-xl bg-yellow-50 border border-yellow-200 text-yellow-700 mb-4">
        <TriangleAlert className="w-4 h-4 mt-0.5 flex-shrink-0" />
        <div className="text-xs leading-relaxed">Revisa toda la información antes de confirmar. Una vez confirmada, la orden quedará con estado Pendiente en el pedido.</div>
      </div>
    </div>
  );
}

export default function NuevaOrdenScreen({
  pedidoActivo, kitDestino,
  esReutilizado, tipoDiseno, setTipoDiseno,
  prendasSeleccionadas, setPrendasSeleccionadas,
  clothesData, setClothesData,
  adjuntosData,
  areasActivas, setAreasActivas,
  areasSecuencia, setAreasSecuencia,
  substepActual, maxSubstep,
  generoSeleccionado, setGeneroSeleccionado,
  disciplina, setDisciplina,
  categoria, setCategoria,
  tipoSolicitud, setTipoSolicitud,
  observaciones, setObservaciones,
  snapshotOriginal,
  onSalirNuevaOrden, onConfirmarOrden,
  onAbrirModalActividades,
  onHandleAdjuntos, onQuitarAdjunto,
  onGoSubstep, onGoSubstepNav,
  onShowAlert,
}) {
  const [collapsed, setCollapsed] = useState({});

  const codePreview = generarCodigo(disciplina, tipoSolicitud, pedidoActivo?.id);

  function toggleSection(id) {
    setCollapsed(prev => ({ ...prev, [id]: !prev[id] }));
  }

  function actualizarBadgeDiseno(newDisciplina, newPrendasSeleccionadas) {
    if (!esReutilizado) {
      setTipoDiseno('Nuevo');
      return;
    }
    const disc = newDisciplina !== undefined ? newDisciplina : disciplina;
    const prendas = (newPrendasSeleccionadas || prendasSeleccionadas).slice().sort().join(',');
    const snap = snapshotOriginal;
    if (snap && (disc !== snap.disciplina || prendas !== snap.prendas)) {
      setTipoDiseno('Ambos');
    } else if (snap) {
      setTipoDiseno('Pasado');
    }
  }

  function handleDisciplinaChange(val) {
    setDisciplina(val);
    if (esReutilizado) actualizarBadgeDiseno(val, prendasSeleccionadas);
  }

  function togglePrenda(nombre) {
    if (prendasSeleccionadas.includes(nombre)) {
      if (prendasSeleccionadas.length === 1) return;
      const newList = prendasSeleccionadas.filter(p => p !== nombre);
      setPrendasSeleccionadas(newList);
      if (esReutilizado) actualizarBadgeDiseno(disciplina, newList);
    } else {
      const newList = [...prendasSeleccionadas, nombre];
      setPrendasSeleccionadas(newList);
      if (esReutilizado) actualizarBadgeDiseno(disciplina, newList);
    }
  }

  function selGenero(gen) {
    setGeneroSeleccionado(gen);
  }

  function agregarCloth() {
    const tipoEl = document.getElementById('cloth-tipo');
    const tallaEl = document.getElementById('cloth-talla');
    const qtyEl = document.getElementById('cloth-qty');
    const tipo = tipoEl?.value || '';
    const talla = tallaEl?.value || '';
    const qtyRaw = qtyEl?.value || '0';
    const qty = Math.floor(Number(qtyRaw));
    const gen = generoSeleccionado;
    const faltantes = [];
    if (!tipo) faltantes.push('Tipo de prenda');
    if (!gen) faltantes.push('Género');
    if (!talla) faltantes.push('Talla');
    if (!qty || qty <= 0) faltantes.push('Cantidad (debe ser un número entero mayor a 0)');
    if (faltantes.length) {
      onShowAlert('Campos requeridos', `Por favor completa: ${faltantes.join(', ')}.`, 'alert-circle');
      return;
    }
    const existente = clothesData.find(c => c.name === tipo && c.conf.type === gen && c.conf.size === talla);
    if (existente) {
      setClothesData(clothesData.map(c =>
        c.name === tipo && c.conf.type === gen && c.conf.size === talla
          ? { ...c, conf: { ...c.conf, tot: c.conf.tot + qty } }
          : c
      ));
    } else {
      setClothesData([...clothesData, { id: 'c' + Date.now(), name: tipo, conf: { type: gen, size: talla, tot: qty } }]);
    }
    if (tipoEl) tipoEl.value = '';
    if (tallaEl) tallaEl.value = '';
    if (qtyEl) qtyEl.value = '0';
    setGeneroSeleccionado('');
  }

  function quitarCloth(id) {
    setClothesData(clothesData.filter(c => c.id !== id));
  }

  function onToggleArea(areaIdx, activa) {
    setAreasActivas(prev => prev.map((a, i) => i === areaIdx ? { ...a, activa } : a));
  }

  function onQuitarActividad(areaIdx, actIdx) {
    setAreasActivas(prev => prev.map((a, i) =>
      i === areaIdx ? { ...a, actividades: a.actividades.filter((_, li) => li !== actIdx) } : a
    ));
  }

  function onSelectTagOp(areaIdx, actIdx, option) {
    setAreasActivas(prev => prev.map((a, i) =>
      i !== areaIdx ? a : {
        ...a,
        actividades: a.actividades.map((act, li) =>
          li !== actIdx ? act : { ...act, selectedOptions: [option] }
        )
      }
    ));
  }

  function onToggleMulti(areaIdx, actIdx, option) {
    setAreasActivas(prev => prev.map((a, i) =>
      i !== areaIdx ? a : {
        ...a,
        actividades: a.actividades.map((act, li) => {
          if (li !== actIdx) return act;
          const opts = act.selectedOptions || [];
          const newOpts = opts.includes(option) ? opts.filter(o => o !== option) : [...opts, option];
          return { ...act, selectedOptions: newOpts };
        })
      }
    ));
  }

  function onTextChange(areaIdx, actIdx, value) {
    setAreasActivas(prev => prev.map((a, i) =>
      i !== areaIdx ? a : {
        ...a,
        actividades: a.actividades.map((act, li) =>
          li !== actIdx ? act : { ...act, selectedOptions: value ? [value] : [] }
        )
      }
    ));
  }

  const tpuAlert = (areasActivas || []).some(area =>
    area.activa && area.actividades.some(act => act.selectedOptions?.some(op => op.includes('TPU 3D')))
  );

  const tallaOptions = tallasConfig[generoSeleccionado] || [];

  const genLabel = { hombre: 'Hombre', mujer: 'Mujer', niño: 'Niño' };

  const kitInfo = pedidoActivo?.kits?.find(k => k.id === kitDestino);
  const noSubText = kitDestino && kitInfo ? `Nueva orden para el kit "${kitInfo.nombre}"` : 'Completa los datos de producción';

  return (
    <div>
      <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Nueva orden</h1>
          <p className="text-sm text-gray-500 mt-1">{noSubText}</p>
        </div>
        <button
          onClick={onSalirNuevaOrden}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-white border border-gray-200 rounded-lg hover:bg-gray-50"
        >
          <ChevronLeft className="w-4 h-4" /> Volver
        </button>
      </div>

      <StepBar substepActual={substepActual} maxSubstep={maxSubstep} onGoSubstepNav={onGoSubstepNav} />

      {/* STEP 1: GENERAL */}
      {substepActual === 1 && (
        <div>
          {/* Info general */}
          <div className={`form-section bg-white border border-gray-200 rounded-xl mb-4${collapsed['general'] ? ' collapsed' : ''}`}>
            <div className="form-section-header flex items-center justify-between px-5 py-3.5 border-b border-gray-100 cursor-pointer hover:bg-gray-50 rounded-t-xl" onClick={() => toggleSection('general')}>
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                <ClipboardList className="w-4 h-4 text-gray-500" /> Información general
              </div>
              <ChevronDown className="w-4 h-4 text-gray-400 chevron-icon" />
            </div>
            <div className="form-section-body p-5">
              <div className="field-row">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1.5">Tipo de diseño</label>
                  <div className="tag-group">
                    {['Nuevo','Pasado','Ambos'].map(val => (
                      <div
                        key={val}
                        className={`tag-option${tipoDiseno === val ? ' selected' : ''}`}
                        onClick={() => setTipoDiseno(val)}
                      >
                        {val}
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1.5">Disciplina</label>
                  <input
                    type="text"
                    value={disciplina}
                    onChange={e => handleDisciplinaChange(e.target.value)}
                    placeholder="Ej. Fútbol, Básquetbol…"
                    className="field-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1.5">Calidad de producto</label>
                  <select value={categoria} onChange={e => setCategoria(e.target.value)} className="field-input">
                    <option value="">Seleccionar…</option>
                    <option>Amateur</option>
                    <option>Semi</option>
                    <option>Profesional</option>
                    <option>Pro Elite</option>
                  </select>
                </div>
              </div>
              <div className="field-row">
                <div style={{ gridColumn: '1/-1' }}>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1.5">
                    Tipo de solicitud <span className="normal-case font-normal text-gray-400">(forma parte del código de orden)</span>
                  </label>
                  <input
                    type="text"
                    value={tipoSolicitud}
                    onChange={e => setTipoSolicitud(e.target.value)}
                    placeholder="Ej. JuegoLocal, Entrenamiento, Portero, JuegoVisita…"
                    className="field-input"
                  />
                </div>
              </div>
              <div className="mt-4">
                <div className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1.5">Código de orden generado</div>
                <div className="code-box">{codePreview}</div>
              </div>
            </div>
          </div>

          {/* Prendas */}
          <div className={`form-section bg-white border border-gray-200 rounded-xl mb-4${collapsed['prendas'] ? ' collapsed' : ''}`}>
            <div className="form-section-header flex items-center justify-between px-5 py-3.5 border-b border-gray-100 cursor-pointer hover:bg-gray-50 rounded-t-xl" onClick={() => toggleSection('prendas')}>
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                <Shirt className="w-4 h-4 text-gray-500" /> Tipos de prenda
              </div>
              <ChevronDown className="w-4 h-4 text-gray-400 chevron-icon" />
            </div>
            <div className="form-section-body p-5">
              <div className="prendas-grid">
                {prendasCatalogo.map(p => (
                  <div
                    key={p.nombre}
                    className={`prenda-chip${prendasSeleccionadas.includes(p.nombre) ? ' selected' : ''}`}
                    onClick={() => togglePrenda(p.nombre)}
                  >
                    <span className="icon">{p.icon}</span>
                    {p.nombre}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Adjuntos */}
          <div className={`form-section bg-white border border-gray-200 rounded-xl mb-4${collapsed['adjuntos'] ? ' collapsed' : ''}`}>
            <div className="form-section-header flex items-center justify-between px-5 py-3.5 border-b border-gray-100 cursor-pointer hover:bg-gray-50 rounded-t-xl" onClick={() => toggleSection('adjuntos')}>
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                <Image className="w-4 h-4 text-gray-500" />
                Archivos adjuntos <span className="text-xs font-normal text-gray-400 ml-1">(se guardan en el pedido)</span>
              </div>
              <ChevronDown className="w-4 h-4 text-gray-400 chevron-icon" />
            </div>
            <div className="form-section-body p-5">
              <div className="adjuntos-layout">
                <div>
                  <div
                    className="border-2 border-dashed border-gray-200 rounded-xl bg-gray-50 p-7 text-center cursor-pointer hover:border-gray-400 transition-colors"
                    onClick={() => document.getElementById('adj-input').click()}
                  >
                    <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                    <div className="text-sm font-medium text-gray-500">Haz clic para agregar archivos</div>
                    <div className="text-xs text-gray-400 mt-1">PNG, JPG, WEBP, SVG, GIF…</div>
                  </div>
                  <input
                    type="file"
                    id="adj-input"
                    multiple
                    accept="image/*,.pdf,.txt,.doc,.docx"
                    className="hidden"
                    onChange={onHandleAdjuntos}
                  />
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">Archivos agregados</div>
                  {adjuntosData.length === 0 ? (
                    <div className="text-xs text-gray-400 text-center py-4">Sin archivos adjuntos</div>
                  ) : (
                    <div className="adjunto-grid">
                      {adjuntosData.map((a, i) => (
                        <AdjuntoItem key={a.id || i} adjunto={a} index={i} scope="orden" onQuitar={onQuitarAdjunto} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Observaciones */}
          <div className={`form-section bg-white border border-gray-200 rounded-xl mb-4${collapsed['observaciones'] ? ' collapsed' : ''}`}>
            <div className="form-section-header flex items-center justify-between px-5 py-3.5 border-b border-gray-100 cursor-pointer hover:bg-gray-50 rounded-t-xl" onClick={() => toggleSection('observaciones')}>
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                <Pencil className="w-4 h-4 text-gray-500" /> Observaciones generales
              </div>
              <ChevronDown className="w-4 h-4 text-gray-400 chevron-icon" />
            </div>
            <div className="form-section-body p-5">
              <textarea
                value={observaciones}
                onChange={e => setObservaciones(e.target.value)}
                placeholder="Notas especiales, indicaciones para el equipo de producción…"
                className="w-full min-h-20 p-3 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 resize-y outline-none focus:border-gray-400 font-sans"
              />
            </div>
          </div>

          <div className="form-nav">
            <div></div>
            <button onClick={() => onGoSubstep(2)} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#050314] text-white rounded-lg hover:bg-gray-800">
              Siguiente <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: PRENDAS */}
      {substepActual === 2 && (
        <div>
          <div className="bg-white border border-gray-200 rounded-xl mb-4">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                <Shirt className="w-4 h-4 text-gray-500" /> Prendas y cantidades
              </div>
            </div>
            <div className="p-5">
              <div className="clothes-layout">
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                  <div className="text-sm font-semibold mb-4 flex items-center gap-2 text-gray-800">
                    <PlusCircle className="w-4 h-4 text-gray-500" /> Agregar prenda
                  </div>
                  <div className="mb-3">
                    <label className="block text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1.5">Tipo de prenda</label>
                    <select id="cloth-tipo" className="field-input">
                      <option value="">Seleccionar…</option>
                      {prendasSeleccionadas.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="block text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1.5">Género</label>
                    <div className="tag-group">
                      {['hombre','mujer','niño'].map(gen => (
                        <div
                          key={gen}
                          className={`tag-option${generoSeleccionado === gen ? ' selected' : ''}`}
                          onClick={() => selGenero(gen)}
                        >
                          {gen.charAt(0).toUpperCase() + gen.slice(1)}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="block text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1.5">Talla</label>
                    <select id="cloth-talla" className="field-input">
                      <option value="">Seleccionar…</option>
                      {tallaOptions.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="mb-4">
                    <label className="block text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1.5">Cantidad</label>
                    <input type="number" id="cloth-qty" min="0" defaultValue="0" className="field-input" />
                  </div>
                  <button onClick={agregarCloth} className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium bg-[#050314] text-white rounded-lg hover:bg-gray-800">
                    <Plus className="w-4 h-4" /> Agregar
                  </button>
                </div>

                <div>
                  {clothesData.length === 0 ? (
                    <div className="text-center p-8 border border-dashed border-gray-200 rounded-xl text-sm text-gray-400">
                      Sin prendas agregadas todavía.<br />Usa el formulario para agregar.
                    </div>
                  ) : (
                    <div className="clothes-cards-grid">
                      {clothesData.map(c => (
                        <div key={c.id} className="cloth-card">
                          <button
                            className="absolute top-1.5 right-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 p-1 rounded text-xs transition-colors"
                            onClick={() => quitarCloth(c.id)}
                          >
                            ✕
                          </button>
                          <div className="cloth-qty">{c.conf.tot}</div>
                          <div className="cloth-name">{c.name}</div>
                          <div className="cloth-badges">
                            <span className="cloth-badge-gen">{genLabel[c.conf.type] || c.conf.type}</span>
                            <span className="cloth-badge-talla">T. {c.conf.size}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="form-nav">
            <button onClick={() => onGoSubstep(1)} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-white border border-gray-200 rounded-lg hover:bg-gray-50">
              <ChevronLeft className="w-4 h-4" /> Anterior
            </button>
            <button onClick={() => onGoSubstep(3)} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#050314] text-white rounded-lg hover:bg-gray-800">
              Siguiente <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: ÁREAS */}
      {substepActual === 3 && (
        <div>
          <div className="flex items-center gap-3 px-4 py-3 mb-4 bg-yellow-50 border border-blue-100 rounded-xl">
            <Info className="w-4 h-4 text-yellow-500 flex-shrink-0" />
            <p className="text-xs text-yellow-700 font-medium">Activa las áreas que participarán en la producción de esta orden. Puedes agregar actividades específicas a cada área activa.</p>
          </div>
          {areasActivas && (
            <AreasForm
              areasActivas={areasActivas}
              onToggleArea={onToggleArea}
              onQuitarActividad={onQuitarActividad}
              onAbrirModalActividades={onAbrirModalActividades}
              onSelectTagOp={onSelectTagOp}
              onToggleMulti={onToggleMulti}
              onTextChange={onTextChange}
              tpuAlert={tpuAlert}
            />
          )}
          <div className="form-nav">
            <button onClick={() => onGoSubstep(2)} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-white border border-gray-200 rounded-lg hover:bg-gray-50">
              <ChevronLeft className="w-4 h-4" /> Anterior
            </button>
            <button onClick={() => onGoSubstep(4)} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#050314] text-white rounded-lg hover:bg-gray-800">
              Siguiente <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: SECUENCIA */}
      {substepActual === 4 && (
        <SecuenciaStep
          areasActivas={areasActivas}
          areasSecuencia={areasSecuencia}
          setAreasSecuencia={setAreasSecuencia}
          onGoSubstep={onGoSubstep}
        />
      )}

      {/* STEP 5: RESUMEN */}
      {substepActual === 5 && (
        <div>
          <ResumenView
            disciplina={disciplina}
            categoria={categoria}
            tipoSolicitud={tipoSolicitud}
            observaciones={observaciones}
            tipoDiseno={tipoDiseno}
            prendasSeleccionadas={prendasSeleccionadas}
            clothesData={clothesData}
            adjuntosData={adjuntosData}
            areasActivas={areasActivas}
            areasSecuencia={areasSecuencia}
            pedidoActivo={pedidoActivo}
          />
          <div className="form-nav">
            <button onClick={() => onGoSubstep(4)} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-white border border-gray-200 rounded-lg hover:bg-gray-50">
              <ChevronLeft className="w-4 h-4" /> Editar
            </button>
            <button onClick={onConfirmarOrden} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#050314] text-white rounded-lg hover:bg-gray-800">
              <CheckCircle className="w-4 h-4" /> Confirmar orden
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

