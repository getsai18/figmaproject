import React, { useState, useEffect, useRef } from 'react';
import { getDoc, setDoc } from '../app/storage';
import { db } from '../app/db';
import { ArrowLeft, ClipboardList, AlertTriangle } from "lucide-react";
import { Sidebar, type SidebarMenuItem } from '../admin/Sidebar';
import LogoutModal from '../components/modals/LogoutModal';

/**
 * Instrucción 2: Normaliza una orden para garantizar que `actividades` siempre
 * sea un arreglo plano con la propiedad `area` inyectada.
 * Soporta tanto el formato del Empleado (actividades planas) como el del
 * Gestor (config.areas[].actividades anidadas).
 */
function normalizarOrden(orden: any): any {
  // Already flat — nothing to do
  if (Array.isArray(orden.actividades) && orden.actividades.length > 0) return orden;
  // Gestor format: config.areas[{ area, actividades[{ actividad, tags }] }]
  if (orden.config?.areas?.length) {
    const actividades = (orden.config.areas as any[]).flatMap((a: any) =>
      (a.actividades || []).map((act: any) => ({
        area: a.area || a.nombre || '',
        nombre: act.actividad || act.nombre || '',
        tipo: (act.tags || []).map((t: any) => t.opcion).join(', '),
        completada: false,
      }))
    );
    return { ...orden, actividades };
  }
  return { ...orden, actividades: [] };
}

function normalizarPedidos(raw: any[]): any[] {
  return raw.map(p => ({
    ...p,
    ordenes: (p.ordenes || []).map(normalizarOrden),
  }));
}

// ==========================================
// DATOS INICIALES POR DEFECTO (MOCK DATA V5)
// ==========================================
const DEFAULT_PEDIDOS: any[] = [
  {
    id: 'PED-001', equipo: 'Tigres FC', disciplina: 'Fútbol', entrega: '2026-06-11', prioridad: true, progreso: 65, ordenes: [
      {
        id: 'ORD-001A', nombre: 'Uniforme local', prendas: ['Jersey x11', 'Short x11', 'Medias x11'], estado: 'En progreso', actividades: [
          { area: 'Sublimación', nombre: 'Impresión de escudos', tipo: 'Tipo: Sublimación', completada: true },
          { area: 'Sublimación', nombre: 'Impresión de números', tipo: 'Tipo: 3D', completada: false },
          { area: 'Costura', nombre: 'Ensamble de piezas', tipo: '', completada: false }
        ]
      },
      {
        id: 'ORD-001B', nombre: 'Uniforme visita', prendas: ['Jersey x11', 'Short x11'], estado: 'En progreso', actividades: [
          { area: 'DTF', nombre: 'Estampado DTF', tipo: 'Tipo: DTF', completada: false },
          { area: 'Costura', nombre: 'Ensamble de piezas', tipo: '', completada: false }
        ]
      }
    ]
  },
  {
    id: 'PED-002', equipo: 'Águilas Basketball', disciplina: 'Basketball', entrega: '2026-06-18', prioridad: false, progreso: 30, ordenes: [
      {
        id: 'ORD-002A', nombre: 'Jersey local', prendas: ['Jersey x12', 'Short x12'], estado: 'En progreso', actividades: [
          { area: 'Sublimación', nombre: 'Impresión de escudos', tipo: 'Tipo: Sublimación', completada: false },
          { area: 'Costura', nombre: 'Ensamble de piezas', tipo: '', completada: false }
        ]
      }
    ]
  },
  {
    id: 'PED-003', equipo: 'Lobos Volleyball', disciplina: 'Volleyball', entrega: '2026-06-25', prioridad: false, progreso: 10, ordenes: [
      {
        id: 'ORD-003A', nombre: 'Uniforme damas', prendas: ['Jersey x8', 'Short x8'], estado: 'Pendiente', actividades: [
          { area: 'Sublimación', nombre: 'Impresión de logos', tipo: 'Tipo: UPT', completada: false }
        ]
      }
    ]
  },
  {
    id: 'PED-004', equipo: 'Rayos FC', disciplina: 'Fútbol', entrega: '2026-06-30', prioridad: false, progreso: 80, ordenes: [
      {
        id: 'ORD-004A', nombre: 'Set portero', prendas: ['Jersey portero x2', 'Pantalón x2'], estado: 'Completado', actividades: [
          { area: 'Sublimación', nombre: 'Impresión especial', tipo: 'Tipo: DTF', completada: true },
          { area: 'Costura', nombre: 'Ensamble', tipo: '', completada: true }
        ]
      }
    ]
  }
];

const DEFAULT_INCIDENCIAS: any[] = [
  { id: 'INC-001', pedido: 'PED-001', equipo: 'Tigres FC', orden: 'ORD-001A', areaReporta: 'Sublimación', areaAsignada: 'Costura', desc: 'Talla incorrecta en jersey #7', acciones: 'Rehacer pieza con medidas correctas', severidad: 'Alta', fecha: '2026-06-07', resuelta: false, tipo: 'enviadas' },
  { id: 'INC-002', pedido: 'PED-002', equipo: 'Águilas Basketball', orden: 'ORD-002A', areaReporta: 'Costura', areaAsignada: 'Sublimación', desc: 'Color desvanecido en escudo lateral', acciones: 'Reimpresión con calibración de tinta', severidad: 'Media', fecha: '2026-06-08', resuelta: false, tipo: 'recibidas' }
];

const SEV_BADGE: Record<string, string> = { Alta: 'badge-incident', Media: 'badge-priority', Baja: 'badge-pending' };

const AREA_COLOR_MAP: Record<string, string> = {
  'Corte': '#eab308', 'Costura': '#10b981', 'Sublimación': '#ec4899',
  'Control de Calidad': '#6b7280', 'Empaque y Envío': '#3b82f6', 'Bordado': '#8b5cf6',
  'DTF': '#c084fc', 'Escudos': '#3ecf8e', 'Íconos / Parches': '#f5a623',
  'Números': '#ff5c5c', 'Personalización': '#06b6d4',
};

function getAreaInitials(name: string) {
  const words = name.split(' ').filter(w => w.length > 2);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

// Calculates days remaining. Returns negative if overdue.
function calcDays(entrega: string): number {
  if (!entrega) return 999;
  return Math.ceil((new Date(entrega).getTime() - new Date().setHours(0,0,0,0)) / 86400000);
}

export default function CPManagerEmployee({ area = 'Sublimación', onLogout }: { area?: string; onLogout?: () => void }) {
  const [currentView, setCurrentView] = useState('pedidos');
  const [currentPedido, setCurrentPedido] = useState<any>(null);
  const [currentOrden, setCurrentOrden] = useState<any>(null);
  const [incFilter, setIncFilter] = useState('enviadas');

  const [pedidos, setPedidos] = useState<any[]>(DEFAULT_PEDIDOS);
  const [incidencias, setIncidencias] = useState<any[]>(DEFAULT_INCIDENCIAS);
  const loadedRef = useRef(false);
  const pedidosRef = useRef(pedidos);
  const incidenciasRef = useRef(incidencias);
  useEffect(() => { pedidosRef.current = pedidos; }, [pedidos]);
  useEffect(() => { incidenciasRef.current = incidencias; }, [incidencias]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [formAreaResp, setFormAreaResp] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formAcciones, setFormAcciones] = useState('');

  const [actividadAreaFilter, setActividadAreaFilter] = useState(area);

  const [areasCatalog, setAreasCatalog] = useState<any[]>([]);
  const areasCatalogRef = useRef<any[]>([]);
  useEffect(() => { areasCatalogRef.current = areasCatalog; }, [areasCatalog]);

  const [toast, setToast] = useState({ visible: false, msg: '', color: '', bg: '' });

  const effectiveColorMap: Record<string, string> = {
    ...AREA_COLOR_MAP,
    ...Object.fromEntries(areasCatalog.filter((a: any) => a.color).map((a: any) => [a.nombre, a.color])),
  };
  const areaColor = effectiveColorMap[area] || '#185FA5';
  const areaInitials = getAreaInitials(area);

  useEffect(() => {
    Promise.all([
      getDoc('cp_v5_pedidos', null),
      getDoc('cp_v5_incidencias', null),
      getDoc('cp_areas', []),
    ]).then(([savedPedidos, savedIncidencias, savedAreas]: [any, any, any]) => {
      loadedRef.current = true;
      if (savedPedidos) setPedidos(normalizarPedidos(savedPedidos));
      if (savedIncidencias) setIncidencias(savedIncidencias);
      if (savedAreas && savedAreas.length > 0) setAreasCatalog(savedAreas);
    });
  }, []);

  useEffect(() => {
    if (loadedRef.current) setDoc('cp_v5_pedidos', pedidos).catch(console.warn);
  }, [pedidos]);

  useEffect(() => {
    if (loadedRef.current) setDoc('cp_v5_incidencias', incidencias).catch(console.warn);
  }, [incidencias]);

  useEffect(() => {
    const feed = (db as any).changes({ live: true, since: 'now', include_docs: true })
      .on('change', (change: any) => {
        if (change.id === 'cp_v5_pedidos' && change.doc?.data) {
          const incoming = JSON.stringify(change.doc.data);
          if (incoming !== JSON.stringify(pedidosRef.current)) setPedidos(normalizarPedidos(change.doc.data));
        }
        if (change.id === 'cp_v5_incidencias' && change.doc?.data) {
          const incoming = JSON.stringify(change.doc.data);
          if (incoming !== JSON.stringify(incidenciasRef.current)) setIncidencias(change.doc.data);
        }
        if (change.id === 'cp_areas' && change.doc?.data) {
          const incoming = JSON.stringify(change.doc.data);
          if (incoming !== JSON.stringify(areasCatalogRef.current)) setAreasCatalog(change.doc.data);
        }
      });
    return () => feed.cancel();
  }, []);

  // Only show pedidos the Gestor has confirmed (sync already filters, but guard against explicit false)
  const myPedidos = pedidos.filter(p =>
    p.confirmado !== false &&
    p.ordenes?.some((o: any) => o.actividades?.some((a: any) => a.area === area))
  );

  // Instrucción 3: badge = received+accepted+unresolved; recibidas = only accepted
  const incidenciasPendientesTotales = incidencias.filter(i =>
    i.areaAsignada === area && i.estado === 'aceptada' && !i.resuelta
  ).length;
  const filteredIncidencias = incidencias.filter(i =>
    incFilter === 'enviadas'
      ? i.areaReporta === area                               // sent: always visible
      : i.areaAsignada === area && i.estado === 'aceptada'   // received: only when admin accepted
  );

  useEffect(() => { setActividadAreaFilter(area); }, [currentOrden, area]);

  useEffect(() => {
    if (currentPedido) {
      const pActualizado = pedidos.find(p => p.id === currentPedido.id);
      if (!pActualizado) {
        setCurrentPedido(null);
        setCurrentOrden(null);
        setCurrentView('pedidos');
        return;
      }
      setCurrentPedido(pActualizado);
      if (currentOrden) {
        const oActualizada = pActualizado.ordenes.find((o: any) => o.id === currentOrden.id);
        setCurrentOrden(oActualizada ?? null);
      }
    }
  }, [pedidos]);

  const showToast = (msg: string, color: string, bg: string) => {
    setToast({ visible: true, msg, color, bg });
    setTimeout(() => setToast(prev => ({ ...prev, visible: false })), 3000);
  };

  const handleOpenPedido = (pedidoId: string) => {
    const pedido = pedidos.find(p => p.id === pedidoId);
    if (!pedido) return;
    setCurrentPedido(pedido);
    const firstMyOrden = pedido.ordenes.find((o: any) => o.actividades?.some((a: any) => a.area === area));
    setCurrentOrden(firstMyOrden || pedido.ordenes[0] || null);
    setCurrentView('actividades');
  };

  const toggleActividad = (ordenId: string, actIdx: number) => {
    setPedidos(prevPedidos => prevPedidos.map(p => {
      if (p.id !== currentPedido.id) return p;
      const nuevasOrdenes = p.ordenes.map((o: any) => {
        if (o.id !== ordenId) return o;
        const nuevasActividades = o.actividades.map((a: any, idx: number) =>
          idx === actIdx ? { ...a, completada: !a.completada } : a
        );
        return { ...o, actividades: nuevasActividades };
      });
      return { ...p, ordenes: nuevasOrdenes };
    }));
  };

  const handleResolverIncidencia = (id: string) => {
    setIncidencias(prev => prev.map(inc => inc.id === id ? { ...inc, resuelta: true, estado: 'resuelta' } : inc));
    showToast(`Incidencia ${id} marcada como resuelta`, '#085041', '#E1F5EE');
  };

  const handleOpenModal = () => {
    if (!currentPedido || !currentOrden) return;
    setFormAreaResp('');
    setFormDesc('');
    setFormAcciones('');
    setIsModalOpen(true);
  };

  const handleSubmitIncident = () => {
    if (!formAreaResp || !formDesc.trim() || !formAcciones.trim()) {
      showToast('Completa todos los campos requeridos', '#A32D2D', '#FCEBEB');
      return;
    }
    const newInc = {
      id: `INC-00${incidencias.length + 1}`,
      pedido: currentPedido.id,
      equipo: currentPedido.equipo,
      orden: currentOrden.id,
      areaReporta: area,
      areaAsignada: formAreaResp,
      desc: formDesc.trim(),
      acciones: formAcciones.trim(),
      severidad: '',
      fecha: new Date().toISOString().slice(0, 10),
      resuelta: false,
      tipo: 'enviadas'
    };
    setIncidencias(prev => [...prev, newInc]);
    setIsModalOpen(false);
    showToast(`Incidencia enviada a ${formAreaResp}`, '#085041', '#E1F5EE');
  };

  // ─── RENDERS ────────────────────────────────────────────────────────

  const renderPedidosView = () => (
    <div className={`view ${currentView === 'pedidos' ? 'active' : ''}`}>
      <div className="topbar">
        <div>
          {/* Req: keep only the main title, remove subtitle */}
          <div className="page-title">Mis pedidos asignados</div>
        </div>
        <span className="badge badge-progress">
          <i className="ti ti-clock" style={{ fontSize: '12px', marginRight: '3px' }}></i>
          {myPedidos.length} activos
        </span>
      </div>
      <div className="content">
        {myPedidos.length === 0 && (
          <div className="empty-state-box">
            <i className="ti ti-clipboard-check" style={{ display: 'block', fontSize: '28px', marginBottom: '8px' }}></i>
            Sin pedidos asignados para {area}
          </div>
        )}
        {myPedidos.map(p => {
          const allAreaActs = p.ordenes.flatMap((o: any) => (o.actividades || []).filter((a: any) => a.area === area));
          const doneAreaActs = allAreaActs.filter((a: any) => a.completada).length;
          const areaProgress = allAreaActs.length ? Math.round(doneAreaActs / allAreaActs.length * 100) : 0;

          // Dynamic priority: urgent if ≤1 day remaining
          const days = calcDays(p.entrega);
          const isDynPriority = p.prioridad || days <= 2;
          const isUrgent = days <= 2 && days > -999;

          // All activities across all areas/orders complete → "Pedido completado"
          const allActs = p.ordenes.flatMap((o: any) => o.actividades || []);
          const isFullyCompleted = allActs.length > 0 && allActs.every((a: any) => a.completada);

          // Kit/Order counters
          const totalOrdenes = p.ordenes.length;
          const totalKits = [...new Set(p.ordenes.filter((o: any) => o.kitId).map((o: any) => o.kitId))].length;

          return (
            <div key={p.id} className={`order-card ${isDynPriority ? 'priority' : ''}`} onClick={() => handleOpenPedido(p.id)}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--color-text-primary)' }}>
                  <i className="ti ti-clipboard-list" style={{ fontSize: '14px', verticalAlign: '-2px', marginRight: '4px' }}></i>
                  {p.id} — {p.equipo}
                </span>
                {/* Dynamic badge: completed or days remaining */}
                {isFullyCompleted ? (
                  <span className="badge badge-done" style={{ fontSize: '11px' }}>
                    <i className="ti ti-circle-check" style={{ fontSize: '11px', marginRight: '3px' }}></i>
                    Pedido completado
                  </span>
                ) : isUrgent ? (
                  <span className="badge badge-urgent">
                    <i className="ti ti-alert-triangle" style={{ fontSize: '11px', marginRight: '3px' }}></i>
                    {days === 0 ? 'Hoy' : days < 0 ? 'Vencido' : `${days} día${days !== 1 ? 's' : ''}`}
                  </span>
                ) : isDynPriority ? (
                  <span className="badge badge-priority">
                    <i className="ti ti-alert-triangle" style={{ fontSize: '11px', marginRight: '3px' }}></i>
                    {days > 0 ? `${days} días` : days === 0 ? 'Hoy' : 'Vencido'}
                  </span>
                ) : (
                  <span className="badge badge-pending" style={{ marginLeft: 'auto' }}>
                    {days > 0 ? `${days} días` : days === 0 ? 'Hoy' : 'Vencido'}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' as const, marginBottom: '8px' }}>
                <span className="tag"><i className="ti ti-ball-football" style={{ fontSize: '11px' }}></i>{p.disciplina}</span>
                <span className="tag"><i className="ti ti-calendar" style={{ fontSize: '11px' }}></i>Entrega: {p.entrega}</span>
                {/* Kit & Order counters */}
                <span className="tag">
                  <i className="ti ti-file" style={{ fontSize: '11px' }}></i>
                  {totalOrdenes} orden{totalOrdenes !== 1 ? 'es' : ''}
                </span>
                {totalKits > 0 && (
                  <span className="tag" style={{ color: '#8b5cf6', borderColor: '#c4b5fd' }}>
                    <i className="ti ti-package" style={{ fontSize: '11px' }}></i>
                    {totalKits} kit{totalKits !== 1 ? 's' : ''}
                  </span>
                )}
                <span className="tag">{allAreaActs.length} actividades</span>
              </div>
              <div className="progress-bar-bg">
                <div className="progress-bar-fill" style={{ width: `${areaProgress}%` }}></div>
              </div>
              <div className="progress-label">{doneAreaActs}/{allAreaActs.length} actividades completadas</div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderActividadesView = () => {
    if (!currentPedido) return null;

    // Show ALL orders in the pedido (not just area-filtered) — Bug fix
    const allOrdenes = currentPedido.ordenes as any[];
    const ordIndep = allOrdenes.filter(o => !o.kitId);
    const ordKits = allOrdenes.filter(o => o.kitId);

    const areasDisponibles = currentOrden
      ? [...new Set((currentOrden.actividades || []).map((a: any) => a.area))] as string[]
      : [];
    const filterColor = actividadAreaFilter === '__todos__' ? '#185FA5' : (effectiveColorMap[actividadAreaFilter] || '#185FA5');
    const isOwnArea = actividadAreaFilter === area;
    const isTodos = actividadAreaFilter === '__todos__';

    // Filtered activities based on selected area
    const filteredActs = currentOrden
      ? isTodos
        ? (currentOrden.actividades as any[])
        : (currentOrden.actividades as any[]).filter((a: any) => a.area === actividadAreaFilter)
      : [];

    const completadasCount = filteredActs.filter(a => a.completada).length;
    const totalActividades = filteredActs.length;

    const myActs = currentOrden ? (currentOrden.actividades as any[]).filter((a: any) => a.area === area) : [];
    const myDone = myActs.filter(a => a.completada).length;
    const myPct = myActs.length ? Math.round(myDone / myActs.length * 100) : 0;

    const renderActItem = (a: any, origIdx: number) => {
      const canToggle = a.area === area;
      return (
        <div key={origIdx} className={`act-item${!canToggle ? ' act-readonly' : ''}`} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
          <div style={{ flex: 1 }}>
            <div className="act-item-area" style={{ color: effectiveColorMap[a.area] || filterColor }}>{a.area}</div>
            <div className="act-item-name">{a.nombre}</div>
            {a.tipo && <div style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>{a.tipo}</div>}
          </div>
          {canToggle
            ? <button className="check-btn" onClick={() => toggleActividad(currentOrden.id, origIdx)}><i className="ti ti-check"></i></button>
            : <span className="check-btn-lock"><i className="ti ti-lock"></i></span>
          }
        </div>
      );
    };

    const renderOrdenItem = (o: any) => (
      <div key={o.id} className={`act-item ${currentOrden && currentOrden.id === o.id ? 'selected' : ''}`} onClick={() => setCurrentOrden(o)}>
        <div className="act-item-area">{o.id}</div>
        <div className="act-item-name">{o.nombre}</div>
        <span className={`badge ${o.estado === 'Completado' ? 'badge-done' : o.estado === 'En progreso' ? 'badge-progress' : 'badge-pending'}`} style={{ fontSize: '11px' }}>
          {o.estado}
        </span>
      </div>
    );

    return (
      <div className={`view ${currentView === 'actividades' ? 'active' : ''}`}>
        <div className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Req: icon-only back button, no "Volver" text */}
            <button className="back-btn" style={{ padding: '5px 8px' }} onClick={() => setCurrentView('pedidos')}>
              <ArrowLeft />
              <p className="page-text">Volver</p>
            </button>
            <div style={{ width: '1px', height: '20px', background: 'var(--color-border-tertiary)' }}></div>
            <div>
              <div className="page-title">{currentPedido.id} — {currentPedido.equipo}</div>
              <div className="page-subtitle">{currentPedido.disciplina} · {allOrdenes.length} órdenes</div>
            </div>
          </div>
        </div>
        <div style={{ flex: 1, overflow: 'hidden', padding: '14px 18px', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div className="acts-grid">

            {/* COLUMNA 1: ALL orders split into Independientes / Kits */}
            <div className="col-panel">
              <div className="col-header">
                Órdenes <span className="col-count">{allOrdenes.length}</span>
              </div>
              <div className="col-body">
                {ordIndep.length > 0 && (
                  <>
                    <div className="section-divider-label" style={{ paddingTop: '4px' }}>
                      <i className="ti ti-file" style={{ fontSize: '10px', marginRight: '3px' }}></i>Independientes
                    </div>
                    {ordIndep.map(renderOrdenItem)}
                  </>
                )}
                {ordKits.length > 0 && (
                  <>
                    <div className="section-divider-label">
                      <i className="ti ti-package" style={{ fontSize: '10px', marginRight: '3px' }}></i>En Kits
                    </div>
                    {ordKits.map((o: any) => (
                      <div key={o.id}>
                        {o.kitNombre && (
                          <div style={{ fontSize: '10px', color: 'var(--color-text-secondary)', padding: '2px 12px 0', fontStyle: 'italic' }}>
                            Kit: {o.kitNombre}
                          </div>
                        )}
                        {renderOrdenItem(o)}
                      </div>
                    ))}
                  </>
                )}
                {allOrdenes.length === 0 && (
                  <div className="empty-col">Sin órdenes en este pedido</div>
                )}
              </div>
            </div>

            {/* COLUMNA 2: Activities with area filter + "Todos" option */}
            <div className="col-panel">
              <div className="col-header" style={{ alignItems: 'center' }}>
                <span>Actividades</span>
                {currentOrden && (
                  <select
                    className="area-select"
                    value={actividadAreaFilter}
                    onChange={e => setActividadAreaFilter(e.target.value)}
                    style={{ color: filterColor }}
                  >
                    {/* "Todos" global option */}
                    <option value="__todos__">Todos</option>
                    {areasDisponibles.map(a => (
                      <option key={a} value={a}>{a === area ? `${a} (tú)` : a}</option>
                    ))}
                  </select>
                )}
              </div>
              <div className="col-body">
                {!currentOrden ? (
                  <div className="empty-col"><i className="ti ti-arrow-left" style={{ display: 'block', marginBottom: '6px' }}></i>Selecciona una orden</div>
                ) : filteredActs.length === 0 ? (
                  <div className="empty-col">Sin actividades de {isTodos ? 'ningún área' : actividadAreaFilter}</div>
                ) : isTodos ? (
                  // "Todos": group by area, each area shows Por completar then Completadas
                  (() => {
                    const uniqueAreas = [...new Set(filteredActs.map((a: any) => a.area))] as string[];
                    return (
                      <>
                        {uniqueAreas.map(areaName => {
                          const areaActs = filteredActs.filter((a: any) => a.area === areaName);
                          const pending = areaActs.filter((a: any) => !a.completada);
                          const done = areaActs.filter((a: any) => a.completada);
                          return (
                            <div key={areaName} style={{ marginBottom: '8px' }}>
                              <div style={{
                                fontSize: '11px', fontWeight: 600,
                                color: effectiveColorMap[areaName] || '#185FA5',
                                padding: '6px 4px 4px',
                                borderBottom: '1px solid var(--color-border-tertiary)',
                                marginBottom: '4px'
                              }}>
                                {areaName}{areaName === area ? ' (tú)' : ''}
                              </div>
                              {pending.length > 0 && (
                                <>
                                  <div className="section-divider-label" style={{ paddingTop: '2px', fontSize: '9px' }}>Por completar</div>
                                  {pending.map((a: any) => {
                                    const idx = currentOrden.actividades.indexOf(a);
                                    return renderActItem(a, idx);
                                  })}
                                </>
                              )}
                              {done.length > 0 && (
                                <>
                                  <div className="section-divider-label" style={{ paddingTop: '2px', fontSize: '9px' }}>Completadas</div>
                                  {done.map((a: any) => {
                                    const idx = currentOrden.actividades.indexOf(a);
                                    return (
                                      <div key={idx} className="act-item act-done" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                                        <div style={{ flex: 1 }}>
                                          <div className="act-item-area" style={{ color: effectiveColorMap[a.area] || filterColor }}>{a.area}</div>
                                          <div className="act-item-name">{a.nombre}</div>
                                        </div>
                                        {a.area === area
                                          ? <button className="check-btn checked" onClick={() => toggleActividad(currentOrden.id, idx)}><i className="ti ti-check"></i></button>
                                          : <span className="check-btn-lock" style={{ background: '#eaecef', color: '#57606a' }}><i className="ti ti-lock"></i></span>
                                        }
                                      </div>
                                    );
                                  })}
                                </>
                              )}
                            </div>
                          );
                        })}
                      </>
                    );
                  })()
                ) : (
                  // Specific area: show pending + completed with subdivisions
                  <>
                    {!isOwnArea && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 8px', marginBottom: '4px', background: '#FFF8E5', borderRadius: '4px', fontSize: '11px', color: '#B07D00', border: '0.5px solid #f0c04a' }}>
                        <i className="ti ti-eye" style={{ fontSize: '12px' }}></i>
                        Solo lectura — área {actividadAreaFilter}
                      </div>
                    )}
                    {filteredActs.filter((a: any) => !a.completada).length > 0 && (
                      <div className="section-divider-label" style={{ paddingTop: '4px', fontSize: '9px' }}>Por completar</div>
                    )}
                    {filteredActs.filter((a: any) => !a.completada).map((a: any) => {
                      const origIdx = currentOrden.actividades.indexOf(a);
                      return renderActItem(a, origIdx);
                    })}
                    {completadasCount > 0 && (
                      <div className="section-divider-label" style={{ fontSize: '9px' }}>Completadas</div>
                    )}
                    {filteredActs.filter((a: any) => a.completada).map((a: any) => {
                      const origIdx = currentOrden.actividades.indexOf(a);
                      const canToggle = a.area === area;
                      return (
                        <div key={origIdx} className="act-item act-done" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                          <div style={{ flex: 1 }}>
                            <div className="act-item-area" style={{ color: effectiveColorMap[a.area] || filterColor }}>{a.area}</div>
                            <div className="act-item-name">{a.nombre}</div>
                          </div>
                          {canToggle
                            ? <button className="check-btn checked" onClick={() => toggleActividad(currentOrden.id, origIdx)}><i className="ti ti-check"></i></button>
                            : <span className="check-btn-lock" style={{ background: '#eaecef', color: '#57606a' }}><i className="ti ti-lock"></i></span>
                          }
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            </div>

            {/* COLUMNA 3: Order details */}
            <div className="col-panel">
              <div className="col-header">Detalles de orden</div>
              {!currentOrden ? (
                <div className="empty-col">Sin orden seleccionada</div>
              ) : (
                <div className="col-body" style={{ padding: 0, display: 'flex', flexDirection: 'column' }}>
                  <div className="detail-section">
                    <div className="detail-label">Orden</div>
                    <div className="detail-value" style={{ fontWeight: 500 }}>{currentOrden.nombre}</div>
                    <div style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>{currentOrden.id}</div>
                  </div>
                  <div className="detail-section">
                    <div className="detail-label" style={{ marginBottom: '7px' }}>Prendas</div>
                    {currentOrden.prendas.map((p: string, idx: number) => (
                      <div key={idx} style={{ fontSize: '13px', marginBottom: '3px' }}><i className="ti ti-shirt" style={{ marginRight: '5px', color: 'var(--color-text-secondary)' }}></i>{p}</div>
                    ))}
                  </div>
                  <div className="detail-section">
                    <div className="detail-label">Mi progreso — {area}</div>
                    <div className="progress-bar-bg" style={{ marginTop: '6px' }}>
                      <div className="progress-bar-fill" style={{ width: `${myPct}%`, background: areaColor }}></div>
                    </div>
                    <div className="progress-label">{myDone}/{myActs.length} completadas</div>
                  </div>
                  <div style={{ padding: '12px 14px', marginTop: 'auto' }}>
                    <div style={{ fontSize: '10px', color: 'var(--color-text-secondary)', marginBottom: '8px' }}>¿ALGO SALIÓ MAL?</div>
                    <button className="btn btn-danger" style={{ width: '100%', justifyContent: 'center' }} onClick={handleOpenModal}>
                      <i className="ti ti-alert-triangle"></i> Reportar incidencia
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    );
  };

  const renderIncidenciasView = () => (
    <div className={`view ${currentView === 'incidencias' ? 'active' : ''}`}>
      <div className="topbar">
        <div>
          <div className="page-title">Incidencias del sistema</div>
          <div className="page-subtitle">Gestiona reportes enviados y recibidos de tu área</div>
        </div>
      </div>
      <div className="tabs-container">
        <div className={`tab-item ${incFilter === 'enviadas' ? 'active' : ''}`} onClick={() => setIncFilter('enviadas')}>Enviadas por mí</div>
        <div className={`tab-item ${incFilter === 'recibidas' ? 'active' : ''}`} onClick={() => setIncFilter('recibidas')}>Recibidas en mi área</div>
      </div>
      <div className="content">
        {!filteredIncidencias.length ? (
          <div className="empty-state-box">
            <i className="ti ti-checks"></i> No hay incidencias en esta sección.
          </div>
        ) : (
          filteredIncidencias.map(inc => {
            // Admin decision label and style
            const adminEstado = inc.resuelta ? 'resuelta' : (inc.estado || 'pendiente');
            const adminLabelMap: Record<string, string> = {
              pendiente: 'Pendiente de revisión',
              aceptada: 'Aceptada por admin',
              rechazada: 'Rechazada por admin',
              resuelta: 'Incidencia resuelta',

            };
            const adminPillMap: Record<string, string> = {
              pendiente: 'status-en-proceso',
              aceptada: 'status-resuelta',
              rechazada: 'status-rechazada',
              resuelta: 'status-resuelta',
            };
            const isEnviada = incFilter === 'enviadas';
            return (
            <div key={inc.id} className={`inc-card ${inc.resuelta ? 'resolved' : ''}`}>
              <div className="inc-card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' as const }}>
                  <span style={{ fontSize: '13px', fontWeight: 600 }}><i className="ti ti-alert-triangle"></i> {inc.id}</span>
                  <span className={`badge ${SEV_BADGE[inc.severidad] || 'badge-pending'}`}>Severidad: {inc.severidad}</span>
                </div>
                {isEnviada ? (
                  /* Enviadas: show admin's decision */
                  <span className={`status-pill ${adminPillMap[adminEstado] || 'status-en-proceso'}`}>
                    <i className="ti ti-shield-check"></i> {adminLabelMap[adminEstado] || adminEstado}
                  </span>
                ) : (
                  /* Recibidas (only accepted): show employee resolution */
                  <span className={`status-pill ${inc.resuelta ? 'status-resuelta' : 'status-en-proceso'}`}>
                    <i className="ti ti-refresh"></i> {inc.resuelta ? 'Resuelta' : 'En proceso'}
                  </span>
                )}
              </div>
              <div className="inc-card-body">
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' as const, marginBottom: '10px' }}>
                  <span className="tag">Pedido: {inc.pedido}</span>
                  <span className="tag">Orden: {inc.orden}</span>
                  <span className="tag-area-reporta">Reporta: {inc.areaReporta}</span>
                  <span className="tag-area-asignada">Asignada a: {inc.areaAsignada}</span>
                  <span className="tag"><i className="ti ti-calendar"></i> {inc.fecha}</span>
                </div>
                <div className="inc-text-line"><span className="bold-lbl">Problema: </span>{inc.desc}</div>
                <div className="inc-text-line"><span className="bold-lbl">Acción sugerida: </span>{inc.acciones}</div>
              </div>
              <div className="inc-card-footer">
                <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                  {isEnviada
                    ? (adminEstado === 'rechazada' ? '✗ Incidencia rechazada' : adminEstado === 'aceptada' ? '✓ Validada — en corrección' : '⏱ Esperando revisión del admin')
                    : inc.resuelta ? '✓ Registro cerrado' : '⏱ Pendiente de completar'}
                </span>
                {/* Only the area RECEIVING the incidencia can mark it resolved, and only if accepted */}
                {!isEnviada && !inc.resuelta && (
                  <button className="btn btn-success" onClick={() => handleResolverIncidencia(inc.id)}>
                    <i className="ti ti-circle-check"></i> Marcar resuelta
                  </button>
                )}
              </div>
            </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div className="cp-employee-view-container">
      <style dangerouslySetInnerHTML={{ __html: `
        .cp-employee-view-container {
          --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          --color-background-primary: #ffffff;
          --color-background-secondary: #f6f8fa;
          --color-border-tertiary: #d0d7de;
          --color-text-primary: #24292f;
          --color-text-secondary: #57606a;
          --border-radius-md: 6px;
          --border-radius-sm: 4px;
          display: flex;
          height: 100vh;
          min-height: 600px;
          font-family: var(--font-sans);
          background: var(--color-background-secondary);
        }
        .cp-employee-view-container * { box-sizing: border-box; }
        .cp-employee-view-container .main,
        .cp-employee-view-container .main *,
        .cp-employee-view-container .modal-wrap,
        .cp-employee-view-container .modal-wrap * { margin: 0; padding: 0; }

        .cp-employee-view-container .main {
          flex: 1; background: var(--color-background-secondary);
          position: relative; overflow: hidden; height: 100%;
        }
        .cp-employee-view-container .view { display: none; height: 100%; flex-direction: column; }
        .cp-employee-view-container .view.active { display: flex; }

        .cp-employee-view-container .topbar {
          background: var(--color-background-primary);
          border-bottom: 0.5px solid var(--color-border-tertiary);
          padding: 14px 18px; display: flex; justify-content: space-between; align-items: center;
        }
        .cp-employee-view-container .page-title { font-size: 16px; font-weight: 600; color: var(--color-text-primary); }
        .cp-employee-view-container .page-subtitle { font-size: 12px; color: var(--color-text-secondary); margin-top: 2px; }
        .cp-employee-view-container .content { flex: 1; overflow-y: auto; padding: 16px 18px; }

        .cp-employee-view-container .back-btn {
          background: none; border: 1px solid var(--color-border-tertiary);
          padding: 5px 8px; border-radius: var(--border-radius-md);
          font-size: 13px; cursor: pointer; color: var(--color-text-secondary);
          display: flex; align-items: center; gap: 4px;
        }
        .cp-employee-view-container .back-btn:hover { background: var(--color-background-secondary); color: var(--color-text-primary); }

        .cp-employee-view-container .tabs-container {
          display: flex; background: var(--color-background-primary);
          border-bottom: 0.5px solid var(--color-border-tertiary); padding: 0 18px;
        }
        .cp-employee-view-container .tab-item {
          padding: 10px 16px; font-size: 13px; font-weight: 500;
          color: var(--color-text-secondary); cursor: pointer; border-bottom: 2px solid transparent;
        }
        .cp-employee-view-container .tab-item:hover { color: var(--color-text-primary); }
        .cp-employee-view-container .tab-item.active { color: #185FA5; border-bottom-color: #185FA5; font-weight: 600; }

        .cp-employee-view-container .order-card {
          background: var(--color-background-primary); border: 0.5px solid var(--color-border-tertiary);
          border-radius: var(--border-radius-md); padding: 14px; margin-bottom: 10px;
          cursor: pointer; transition: all 0.1s;
        }
        .cp-employee-view-container .order-card:hover { border-color: #85b0d9; box-shadow: 0 4px 12px rgba(140,149,160,0.08); }
        .cp-employee-view-container .order-card.priority { border-left: 3px solid #CF222E; }

        .cp-employee-view-container .acts-grid {
          display: grid; grid-template-columns: 240px 1fr 260px;
          gap: 14px; flex: 1; min-height: 0;
        }
        .cp-employee-view-container .col-panel {
          background: var(--color-background-primary); border: 0.5px solid var(--color-border-tertiary);
          border-radius: var(--border-radius-md); display: flex; flex-direction: column; overflow: hidden;
        }
        .cp-employee-view-container .col-header {
          padding: 10px 14px; font-size: 12px; font-weight: 600;
          background: var(--color-background-secondary); border-bottom: 0.5px solid var(--color-border-tertiary);
          display: flex; justify-content: space-between; align-items: center;
        }
        .cp-employee-view-container .col-count {
          background: var(--color-border-tertiary); border-radius: 10px; padding: 1px 6px; font-size: 11px; font-weight: 500;
        }
        .cp-employee-view-container .col-body { flex: 1; overflow-y: auto; padding: 8px; }
        .cp-employee-view-container .empty-col { text-align: center; color: var(--color-text-secondary); font-size: 12px; padding: 30px 10px; }

        .cp-employee-view-container .act-item {
          border: 0.5px solid var(--color-border-tertiary); border-radius: var(--border-radius-md);
          padding: 10px 12px; margin-bottom: 6px; cursor: pointer;
        }
        .cp-employee-view-container .act-item.selected { border-color: #185FA5; background: #F1F7FC; }
        .cp-employee-view-container .act-item-area { font-size: 10px; font-weight: 600; color: #185FA5; margin-bottom: 2px; }
        .cp-employee-view-container .act-item-name { font-size: 13px; font-weight: 500; color: var(--color-text-primary); }
        .cp-employee-view-container .act-done { opacity: 0.6; }
        .cp-employee-view-container .act-done .act-item-name { text-decoration: line-through; }

        .cp-employee-view-container .check-btn {
          width: 19px; height: 19px; border-radius: 50%; border: 1.5px solid var(--color-border-tertiary);
          background: white; cursor: pointer; display: inline-flex; align-items: center;
          justify-content: center; color: transparent; flex-shrink: 0;
        }
        .cp-employee-view-container .check-btn:hover { border-color: #2DA44E; color: #2DA44E; }
        .cp-employee-view-container .check-btn.checked { background: #2DA44E; border-color: #2DA44E; color: white; }
        .cp-employee-view-container .check-btn-lock {
          width: 19px; height: 19px; border-radius: 50%; border: 1.5px solid #d0d7de;
          background: #f6f8fa; display: inline-flex; align-items: center;
          justify-content: center; color: #8c95a0; font-size: 10px; flex-shrink: 0;
        }

        .cp-employee-view-container .section-divider-label {
          font-size: 10px; color: var(--color-text-secondary);
          text-transform: uppercase; padding: 8px 4px 4px;
        }
        .cp-employee-view-container .detail-section { padding: 12px 14px; border-bottom: 0.5px solid var(--color-border-tertiary); }
        .cp-employee-view-container .detail-label { font-size: 11px; font-weight: 600; color: var(--color-text-secondary); }
        .cp-employee-view-container .detail-value { font-size: 14px; color: var(--color-text-primary); margin-top: 2px; }

        .cp-employee-view-container .inc-card { background: var(--color-background-primary); border: 0.5px solid var(--color-border-tertiary); border-radius: var(--border-radius-md); margin-bottom: 12px; }
        .cp-employee-view-container .inc-card.resolved { opacity: 0.75; }
        .cp-employee-view-container .inc-card-header { padding: 10px 14px; border-bottom: 0.5px solid var(--color-border-tertiary); background: var(--color-background-secondary); display: flex; justify-content: space-between; }
        .cp-employee-view-container .status-pill { font-size: 11px; font-weight: 600; }
        .cp-employee-view-container .status-en-proceso { color: #B07D00; }
        .cp-employee-view-container .status-resuelta { color: #2DA44E; }
        .cp-employee-view-container .status-rechazada { color: #CF222E; }
        .cp-employee-view-container .inc-card-body { padding: 12px 14px; border-bottom: 0.5px solid var(--color-border-tertiary); }
        .cp-employee-view-container .inc-text-line { font-size: 13px; color: var(--color-text-secondary); margin-top: 4px; }
        .cp-employee-view-container .bold-lbl { font-weight: 500; color: var(--color-text-primary); }

        .cp-employee-view-container .badge { padding: 2px 8px; border-radius: 12px; font-size: 11px; font-weight: 500; }
        .cp-employee-view-container .badge-progress { background: #FFF8E5; color: #B07D00; }
        .cp-employee-view-container .badge-priority { background: #FFEBEB; color: #CC2431; }
        .cp-employee-view-container .badge-urgent { background: #CC2431; color: #fff; animation: pulse-urgent 1.4s ease-in-out infinite; }
        @keyframes pulse-urgent { 0%,100%{ opacity:1; } 50%{ opacity:.75; } }
        .cp-employee-view-container .badge-pending { background: #F6F8FA; color: #57606a; border: 0.5px solid var(--color-border-tertiary); }
        .cp-employee-view-container .badge-done { background: #E1F5EE; color: #085041; }
        .cp-employee-view-container .badge-incident { background: #FFEBEB; color: #CF222E; }

        .cp-employee-view-container .area-select {
          font-size: 11px; font-weight: 600; border: none; background: transparent;
          cursor: pointer; outline: none; max-width: 130px; font-family: var(--font-sans);
        }
        .cp-employee-view-container .area-select:focus { outline: none; }
        .cp-employee-view-container .act-readonly { opacity: 0.75; background: var(--color-background-secondary); cursor: default; }
        .cp-employee-view-container .act-readonly:hover { border-color: var(--color-border-tertiary); box-shadow: none; }

        .cp-employee-view-container .tag { background: #fff; border: 0.5px solid var(--color-border-tertiary); font-size: 11px; padding: 2px 6px; border-radius: 4px; color: var(--color-text-secondary); }
        .cp-employee-view-container .tag-area-reporta { background: #E6F1FB; border: 0.5px solid #b5d4f4; color: #185FA5; font-size: 11px; padding: 2px 6px; border-radius: 4px; }
        .cp-employee-view-container .tag-area-asignada { background: #F6F8FA; border: 0.5px solid var(--color-border-tertiary); color: var(--color-text-primary); font-size: 11px; padding: 2px 6px; border-radius: 4px; font-weight: 500; }

        .cp-employee-view-container .progress-bar-bg { background: #EAECEF; height: 6px; border-radius: 3px; overflow: hidden; }
        .cp-employee-view-container .progress-bar-fill { background: #2DA44E; height: 100%; transition: width 0.2s; }
        .cp-employee-view-container .progress-label { font-size: 11px; color: var(--color-text-secondary); margin-top: 4px; }

        .cp-employee-view-container .btn {
          display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px;
          font-size: 13px; font-weight: 500; border-radius: var(--border-radius-md);
          cursor: pointer; background: white; border: 1px solid var(--color-border-tertiary);
          font-family: var(--font-sans);
        }
        .cp-employee-view-container .btn-primary { background: #1F883D; color: white; border-color: rgba(27,31,36,0.15); }
        .cp-employee-view-container .btn-danger { background: #FFEBEB; color: #CC2431; border-color: rgba(204,36,49,0.2); }
        .cp-employee-view-container .btn-success { background: #E1F5EE; color: #085041; border-color: rgba(8,80,65,0.2); }

        .cp-employee-view-container .inc-card-footer { padding: 8px 14px; display: flex; justify-content: space-between; align-items: center; }
        .cp-employee-view-container .empty-state-box { text-align: center; color: var(--color-text-secondary); padding: 40px; font-size: 13px; }

        .cp-employee-view-container .modal-wrap {
          position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
          background: rgba(27,31,36,0.5); display: none; align-items: center;
          justify-content: center; z-index: 99;
        }
        .cp-employee-view-container .modal-wrap.open { display: flex; }
        .cp-employee-view-container .modal {
          background: white; border: 1px solid var(--color-border-tertiary);
          border-radius: var(--border-radius-md); width: 490px; max-width: 90%;
          padding: 16px; display: flex; flex-direction: column;
        }
        .cp-employee-view-container .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
        .cp-employee-view-container .modal-title { font-size: 15px; font-weight: 600; }
        .cp-employee-view-container .modal-close { background: none; border: none; cursor: pointer; color: var(--color-text-secondary); font-size: 16px; }
        .cp-employee-view-container .form-group { margin-bottom: 12px; }
        .cp-employee-view-container .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .cp-employee-view-container .form-label { display: block; font-size: 12px; font-weight: 500; margin-bottom: 4px; }
        .cp-employee-view-container .form-label span { color: #CF222E; }
        .cp-employee-view-container .modal input, .cp-employee-view-container .modal select, .cp-employee-view-container .modal textarea {
          width: 100%; padding: 6px 8px; font-size: 13px;
          border: 1px solid var(--color-border-tertiary); border-radius: var(--border-radius-md);
          font-family: var(--font-sans);
        }
        .cp-employee-view-container .readonly-input { background: var(--color-background-secondary); cursor: default; color: var(--color-text-secondary); }
        .cp-employee-view-container .modal-footer { margin-top: 14px; display: flex; justify-content: flex-end; gap: 8px; }

        .cp-employee-view-container .toast {
          position: fixed; bottom: 20px; right: 20px; padding: 10px 16px;
          border-radius: var(--border-radius-md); font-size: 13px; font-weight: 500;
          box-shadow: 0 6px 16px rgba(0,0,0,0.1); z-index: 100;
        }
      `}} />

      {/* SIDEBAR — shared Admin component in state-based mode */}
      <Sidebar
        title="UniformesPro"
        subtitle="Portal Empleados"
        menuItems={[
          {
            id: 'pedidos',
            label: 'Mis Pedidos',
            icon: ClipboardList,
            path: '#',
          },
          {
            id: 'incidencias',
            label: 'Incidencias',
            icon: AlertTriangle,
            path: '#',
            badge: incidenciasPendientesTotales,
          },
        ] as SidebarMenuItem[]}
        user={{
          initials: areaInitials,
          role: area,
          name: 'Portal Empleados',
        }}
        activeId={currentView === 'incidencias' ? 'incidencias' : 'pedidos'}
        onItemClick={(item) => {
          if (item.id === 'incidencias') setCurrentView('incidencias');
          else { setCurrentView('pedidos'); }
        }}
        onLogout={() => setIsLogoutModalOpen(true)}
      />

      {/* MAIN VIEWS */}
      <main className="main">
        {currentView === 'pedidos' && renderPedidosView()}
        {currentView === 'actividades' && renderActividadesView()}
        {currentView === 'incidencias' && renderIncidenciasView()}
      </main>

      {/* MODAL INCIDENCIA */}
      <div className={`modal-wrap ${isModalOpen ? 'open' : ''}`}>
        <div className="modal">
          <div className="modal-header">
            <div className="modal-title">Registrar Incidencia Interna</div>
            <button className="modal-close" onClick={() => setIsModalOpen(false)}><i className="ti ti-x"></i></button>
          </div>

          {/* Read-only: Orden identifier — traceability field */}
          <div className="form-group">
            <label className="form-label">Orden <span style={{ color: '#185FA5', fontSize: '10px', fontWeight: 400 }}>(solo lectura)</span></label>
            <input
              type="text"
              value={currentOrden ? `${currentOrden.id}${currentOrden.nombre ? ' — ' + currentOrden.nombre : ''}` : '-'}
              readOnly
              className="readonly-input"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Área de origen</label>
              <input type="text" value={area} readOnly className="readonly-input" />
            </div>
            <div className="form-group">
              <label className="form-label">Asignar a área responsable<span>*</span></label>
              <select value={formAreaResp} onChange={(e) => setFormAreaResp(e.target.value)}>
                <option value="">Seleccionar área</option>
                {(areasCatalog.length > 0
                  ? areasCatalog.filter((a: any) => a.nombre !== area && a.nombre !== 'Gestion de Ordenes')
                  : ['Corte','Costura','Sublimación','DTF','Bordado','Control de Calidad','Empaque y Envío']
                      .filter(n => n !== area).map(n => ({ nombre: n, id: n }))
                ).map((a: any) => (
                  <option key={a.id || a.nombre} value={a.nombre}>{a.nombre}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Descripción explícita de la falla<span>*</span></label>
            <textarea rows={3} placeholder="Ingresa detalles precisos..." value={formDesc} onChange={(e) => setFormDesc(e.target.value)}></textarea>
          </div>
          <div className="form-group">
            <label className="form-label">Acción inmediata requerida<span>*</span></label>
            <textarea rows={2} placeholder="¿Qué se necesita corregir?" value={formAcciones} onChange={(e) => setFormAcciones(e.target.value)}></textarea>
          </div>
          <div className="modal-footer">
            <button className="btn" onClick={() => setIsModalOpen(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={handleSubmitIncident}>
              <i className="ti ti-send"></i> Levantar reporte
            </button>
          </div>
        </div>
      </div>

      {/* MODAL LOGOUT */}
      <LogoutModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={() => onLogout?.()}
      />

      {/* TOAST */}
      <div className="toast" style={{ display: toast.visible ? 'block' : 'none', background: toast.bg, color: toast.color }}>
        {toast.msg}
      </div>
    </div>
  );
}
