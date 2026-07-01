import React, { useState, useEffect, useRef } from 'react';
import { getDoc, setDoc } from '../app/storage';
import { db } from '../app/db';
import EmpleadoSidebar from './components/EmpleadoSidebar';

// ==========================================
// DATOS INICIALES CORREGIDOS CON EL NUEVO ESQUEMA UNIFICADO
// ==========================================
const DEFAULT_PEDIDOS = [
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
  }
];

const DEFAULT_INCIDENCIAS = [
  { 
    id: 'INC-001', 
    pedido: 'PED-001', 
    equipo: 'Tigres FC', 
    ordenAfectada: 'ORD-001A', 
    areaOrigen: 'Sublimación', 
    areaResponsable: 'Costura', 
    descripcionFalla: 'Talla incorrecta en jersey #7', 
    accionInmediata: 'Rehacer pieza con medidas correctas', 
    severidad: 'Alta', 
    fecha: '2026-06-07', 
    estado: 'pendiente' 
  },
  { 
    id: 'INC-002', 
    pedido: 'PED-002', 
    equipo: 'Águilas Basketball', 
    ordenAfectada: 'ORD-002A', 
    areaOrigen: 'Costura', 
    areaResponsable: 'Sublimación', 
    descripcionFalla: 'Color desvanecido en escudo lateral', 
    accionInmediata: 'Reimpresión con calibración de tinta', 
    severidad: 'Media', 
    fecha: '2026-06-08', 
    estado: 'pendiente' 
  }
];

const SEV_BADGE = { Alta: 'badge-incident', Media: 'badge-priority', Baja: 'badge-pending' };

const AREA_COLOR_MAP = {
  'Corte': '#eab308', 'Costura': '#10b981', 'Sublimación': '#ec4899',
  'Control de Calidad': '#6b7280', 'Empaque y Envío': '#3b82f6', 'Bordado': '#8b5cf6',
  'DTF': '#c084fc', 'Escudos': '#3ecf8e', 'Íconos / Parches': '#f5a623',
  'Números': '#ff5c5c', 'Personalización': '#06b6d4',
};

function getAreaInitials(name) {
  const words = name.split(' ').filter(w => w.length > 2);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export default function CPManagerEmployee({ area = 'Sublimación', onLogout }) {
  // --- ESTADOS DE NAVEGACIÓN Y SELECCIÓN ---
  const [currentView, setCurrentView] = useState('pedidos'); 
  const [currentPedido, setCurrentPedido] = useState(null);
  const [currentOrden, setCurrentOrden] = useState(null);
  const [incFilter, setIncFilter] = useState('enviadas'); 

  // --- ESTADOS CON PERSISTENCIA POUCH ---
  const [pedidos, setPedidos] = useState(DEFAULT_PEDIDOS);
  const [incidencias, setIncidencias] = useState(DEFAULT_INCIDENCIAS);
  const loadedRef = useRef(false);
  const pedidosRef = useRef(pedidos);
  const incidenciasRef = useRef(incidencias);
  useEffect(() => { pedidosRef.current = pedidos; }, [pedidos]);
  useEffect(() => { incidenciasRef.current = incidencias; }, [incidencias]);

  // --- ESTADOS DEL MODAL ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [formAreaResp, setFormAreaResp] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formAcciones, setFormAcciones] = useState('');

  // --- ESTADO FILTRO ÁREA EN COLUMNA ACTIVIDADES ---
  const [actividadAreaFilter, setActividadAreaFilter] = useState(area);

  // --- ESTADO DEL TOAST ---
  const [toast, setToast] = useState({ visible: false, msg: '', color: '', bg: '' });

  // --- CONSTANTES DERIVADAS DEL ÁREA ---
  const areaColor = AREA_COLOR_MAP[area] || '#185FA5';
  const areaInitials = getAreaInitials(area);

  // --- SINCRONIZACIÓN Y GUARDADO AUTOMÁTICO ---
  useEffect(() => {
    Promise.all([
      getDoc('cp_v5_pedidos', null),
      getDoc('cp_v5_incidencias', null),
    ]).then(([savedPedidos, savedIncidencias]) => {
      loadedRef.current = true;
      if (savedPedidos) setPedidos(savedPedidos);
      if (savedIncidencias && Array.isArray(savedIncidencias)) setIncidencias(savedIncidencias);
    });
  }, []);

  useEffect(() => {
    if (loadedRef.current) setDoc('cp_v5_pedidos', pedidos).catch(console.warn);
  }, [pedidos]);

  useEffect(() => {
    if (loadedRef.current) setDoc('cp_v5_incidencias', incidencias).catch(console.warn);
  }, [incidencias]);

  // Escuchador en tiempo real para cambios externos
  useEffect(() => {
    const feed = db.changes({ live: true, since: 'now', include_docs: true })
      .on('change', (change) => {
        if (change.id === 'cp_v5_pedidos' && change.doc?.data) {
          const incoming = JSON.stringify(change.doc.data);
          if (incoming !== JSON.stringify(pedidosRef.current)) setPedidos(change.doc.data);
        }
        if (change.id === 'cp_v5_incidencias' && change.doc?.data) {
          const incoming = JSON.stringify(change.doc.data);
          if (incoming !== JSON.stringify(incidenciasRef.current)) setIncidencias(change.doc.data);
        }
      });
    return () => feed.cancel();
  }, []);

  // Pedidos relevantes para el empleado
  const myPedidos = pedidos.filter(p =>
    p.ordenes?.some(o => o.actividades?.some(a => a.area === area))
  );

  // CONTADOR SIDEBAR: Buscar estado === 'pendiente' asignado a su área
  const incidenciasPendientesTotales = incidencias.filter(i =>
    i.areaResponsable === area && (i.estado === 'pendiente' || !i.estado)
  ).length;

  // FILTRADO CON EL ESQUEMA DE PROPIEDADES UNIFICADO
  const filteredIncidencias = incidencias.filter(i =>
    incFilter === 'enviadas' ? i.areaOrigen === area : i.areaResponsable === area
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
        const oActualizada = pActualizado.ordenes.find(o => o.id === currentOrden.id);
        setCurrentOrden(oActualizada ?? null);
      }
    }
  }, [pedidos]);

  // --- MANEJADORES DE LÓGICA ---
  const showToast = (msg, color, bg) => {
    setToast({ visible: true, msg, color, bg });
    setTimeout(() => setToast(prev => ({ ...prev, visible: false })), 3000);
  };

  const handleOpenPedido = (pedidoId) => {
    const pedido = pedidos.find(p => p.id === pedidoId);
    if (!pedido) return;
    setCurrentPedido(pedido);
    const firstMyOrden = pedido.ordenes.find(o => o.actividades?.some(a => a.area === area));
    setCurrentOrden(firstMyOrden || pedido.ordenes[0] || null);
    setCurrentView('actividades');
  };

  const toggleActividad = (ordenId, actIdx) => {
    setPedidos(prevPedidos => prevPedidos.map(p => {
      if (p.id !== currentPedido.id) return p;
      const nuevasOrdenes = p.ordenes.map(o => {
        if (o.id !== ordenId) return o;
        const nuevasActividades = o.actividades.map((a, idx) => 
          idx === actIdx ? { ...a, completada: !a.completada } : a
        );
        return { ...o, actividades: nuevasActividades };
      });
      return { ...p, ordenes: nuevasOrdenes };
    }));
  };

  const handleResolverIncidencia = (id) => {
    setIncidencias(prev => prev.map(inc => 
      inc.id === id ? { ...inc, estado: 'aceptada', fechaResolucion: new Date().toISOString() } : inc
    ));
    showToast(`Incidencia ${id} marcada como aceptada/resuelta`, '#085041', '#E1F5EE');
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
      ordenAfectada: currentOrden.id,
      areaOrigen: area,
      areaResponsable: formAreaResp,
      descripcionFalla: formDesc.trim(),
      accionInmediata: formAcciones.trim(),
      severidad: 'Media',
      fecha: new Date().toISOString().slice(0, 10),
      estado: 'pendiente'
    };

    setIncidencias(prev => [...prev, newInc]);
    setIsModalOpen(false);
    showToast(`Incidencia enviada a ${formAreaResp}`, '#085041', '#E1F5EE');
  };

  // --- RENDERS DE VISTA ---
  const renderPedidosView = () => (
    <div className={`view ${currentView === 'pedidos' ? 'active' : ''}`}>
      <div className="topbar">
        <div>
          <div className="page-title">Mis pedidos asignados</div>
          <div className="page-subtitle">Pedidos con actividades pendientes para {area}</div>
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
          const allAreaActs = p.ordenes.flatMap(o => (o.actividades || []).filter(a => a.area === area));
          const doneAreaActs = allAreaActs.filter(a => a.completada).length;
          const areaProgress = allAreaActs.length ? Math.round(doneAreaActs / allAreaActs.length * 100) : 0;
          const days = Math.ceil((new Date(p.entrega) - new Date()) / 86400000);
          const isUrgent = p.prioridad && days <= 3;
          return (
            <div key={p.id} className={`order-card ${p.prioridad ? 'priority' : ''}`} onClick={() => handleOpenPedido(p.id)}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--color-text-primary)' }}>
                  <i className="ti ti-clipboard-list" style={{ fontSize: '14px', verticalAlign: '-2px', marginRight: '4px' }}></i>
                  {p.id} — {p.equipo}
                </span>
                {p.prioridad ? (
                  <span className={`badge ${isUrgent ? 'badge-urgent' : 'badge-priority'}`}>
                    <i className="ti ti-alert-triangle" style={{ fontSize: '11px', marginRight: '3px' }}></i>
                    {days > 0 ? `${days} días` : days === 0 ? 'Hoy' : 'Vencido'}
                  </span>
                ) : (
                  <span className="badge badge-pending" style={{ marginLeft: 'auto' }}>
                    {days > 0 ? `${days} días` : days === 0 ? 'Hoy' : 'Vencido'}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '8px' }}>
                <span className="tag">{p.disciplina}</span>
                <span className="tag">Entrega: {p.entrega}</span>
                <span className="tag">{allAreaActs.length} actividades</span>
              </div>
              <div className="progress-bar-bg">
                <div className="progress-bar-fill" style={{ width: `${areaProgress}%` }}></div>
              </div>
              <div className="progress-label">{doneAreaActs}/{allAreaActs.length} completadas</div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderActividadesView = () => {
    if (!currentPedido) return null;

    const myOrdenes = currentPedido.ordenes.filter(o => o.actividades?.some(a => a.area === area));
    const ordIndep = myOrdenes.filter(o => !o.kitId);
    const ordKits = myOrdenes.filter(o => o.kitId);

    const areasDisponibles = currentOrden ? [...new Set((currentOrden.actividades || []).map(a => a.area))] : [];
    const filterColor = AREA_COLOR_MAP[actividadAreaFilter] || '#185FA5';
    const isOwnArea = actividadAreaFilter === area;

    const filteredActs = currentOrden ? currentOrden.actividades.filter(a => a.area === actividadAreaFilter) : [];
    const completadasCount = filteredActs.filter(a => a.completada).length;

    const myActs = currentOrden ? currentOrden.actividades.filter(a => a.area === area) : [];
    const myDone = myActs.filter(a => a.completada).length;
    const myPct = myActs.length ? Math.round(myDone / myActs.length * 100) : 0;

    const renderOrdenItem = (o) => (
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
            <button className="back-btn" onClick={() => setCurrentView('pedidos')}>
              <i className="ti ti-arrow-left"></i> Volver
            </button>
            <div style={{ width: '1px', height: '20px', background: 'var(--color-border-tertiary)' }}></div>
            <div>
              <div className="page-title">{currentPedido.id} — {currentPedido.equipo}</div>
              <div className="page-subtitle">{currentPedido.disciplina} · {myOrdenes.length} órdenes</div>
            </div>
          </div>
        </div>
        <div style={{ flex: 1, overflow: 'hidden', padding: '14px 18px', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div className="acts-grid">
            <div className="col-panel">
              <div className="col-header">Órdenes <span className="col-count">{myOrdenes.length}</span></div>
              <div className="col-body">
                {ordIndep.length > 0 && (
                  <>
                    <div className="section-divider-label" style={{ paddingTop: '4px' }}>Independientes</div>
                    {ordIndep.map(renderOrdenItem)}
                  </>
                )}
                {ordKits.length > 0 && (
                  <>
                    <div className="section-divider-label">En Kits</div>
                    {ordKits.map(o => (
                      <div key={o.id}>
                        {o.kitNombre && <div style={{ fontSize: '10px', color: 'var(--color-text-secondary)', padding: '2px 12px 0', fontStyle: 'italic' }}>Kit: {o.kitNombre}</div>}
                        {renderOrdenItem(o)}
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>

            <div className="col-panel">
              <div className="col-header" style={{ alignItems: 'center' }}>
                <span>Actividades</span>
                {currentOrden && areasDisponibles.length > 1 && (
                  <select className="area-select" value={actividadAreaFilter} onChange={e => setActividadAreaFilter(e.target.value)} style={{ color: filterColor }}>
                    {areasDisponibles.map(a => <option key={a} value={a}>{a === area ? `${a} (tú)` : a}</option>)}
                  </select>
                )}
              </div>
              <div className="col-body">
                {!currentOrden ? (
                  <div className="empty-col">Selecciona una orden</div>
                ) : filteredActs.length === 0 ? (
                  <div className="empty-col">Sin actividades</div>
                ) : (
                  <>
                    {!isOwnArea && <div style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 8px', marginBottom: '4px', background: '#FFF8E5', borderRadius: '4px', fontSize: '11px', color: '#B07D00', border: '0.5px solid #f0c04a' }}>Solo lectura — área {actividadAreaFilter}</div>}
                    {filteredActs.filter(a => !a.completada).map(a => {
                      const origIdx = currentOrden.actividades.indexOf(a);
                      const canToggle = a.area === area;
                      return (
                        <div key={origIdx} className={`act-item${!canToggle ? ' act-readonly' : ''}`} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                          <div style={{ flex: 1 }}>
                            <div className="act-item-area" style={{ color: AREA_COLOR_MAP[a.area] || filterColor }}>{a.area}</div>
                            <div className="act-item-name">{a.nombre}</div>
                            {a.tipo && <div style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>{a.tipo}</div>}
                          </div>
                          {canToggle ? <button className="check-btn" onClick={() => toggleActividad(currentOrden.id, origIdx)}><i className="ti ti-check"></i></button> : <span className="check-btn-lock"><i className="ti ti-lock"></i></span>}
                        </div>
                      );
                    })}
                    {completadasCount > 0 && <div className="section-divider-label">Completadas</div>}
                    {filteredActs.filter(a => a.completada).map(a => {
                      const origIdx = currentOrden.actividades.indexOf(a);
                      const canToggle = a.area === area;
                      return (
                        <div key={origIdx} className="act-item act-done" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                          <div style={{ flex: 1 }}>
                            <div className="act-item-area" style={{ color: AREA_COLOR_MAP[a.area] || filterColor }}>{a.area}</div>
                            <div className="act-item-name">{a.nombre}</div>
                          </div>
                          {canToggle ? <button className="check-btn checked" onClick={() => toggleActividad(currentOrden.id, origIdx)}><i className="ti ti-check"></i></button> : <span className="check-btn-lock" style={{ background: '#eaecef', color: '#57606a' }}><i className="ti ti-lock"></i></span>}
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            </div>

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
                    {currentOrden.prendas.map((p, idx) => (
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
        <div className={`tab-item ${incFilter === 'enviadas' ? 'active' : ''}`} onClick={() => setIncFilter('enviadas')}>
          Enviadas por mí
        </div>
        <div className={`tab-item ${incFilter === 'recibidas' ? 'active' : ''}`} onClick={() => setIncFilter('recibidas')}>
          Recibidas en mi área
        </div>
      </div>

      <div className="content">
        {!filteredIncidencias.length ? (
          <div className="empty-state-box">
            <i className="ti ti-checks"></i> No hay incidencias en esta sección.
          </div>
        ) : (
          filteredIncidencias.map(inc => {
            const esPendiente = inc.estado === 'pendiente' || !inc.estado;
            return (
              <div key={inc.id} className={`inc-card ${!esPendiente ? 'resolved' : ''}`}>
                <div className="inc-card-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '13px', fontWeight: 600 }}><i className="ti ti-alert-triangle"></i> {inc.id}</span>
                    <span className={`badge ${SEV_BADGE[inc.severidad] || 'badge-pending'}`}>Severidad: {inc.severidad || 'Media'}</span>
                  </div>
                  <span className={`status-pill ${!esPendiente ? 'status-resuelta' : 'status-en-proceso'}`}>
                    <i className="ti ti-refresh"></i> {inc.estado || 'pendiente'}
                  </span>
                </div>
                <div className="inc-card-body">
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
                    <span className="tag">Pedido: {inc.pedido}</span>
                    <span className="tag">Orden: {inc.ordenAfectada}</span>
                    <span className="tag-area-reporta">Origen: {inc.areaOrigen}</span>
                    <span className="tag-area-asignada">Responsable: {inc.areaResponsable}</span>
                    <span className="tag"><i className="ti ti-calendar"></i> {inc.fecha}</span>
                  </div>
                  <div className="inc-text-line"><span className="bold-lbl">Problema: </span>{inc.descripcionFalla}</div>
                  <div className="inc-text-line"><span className="bold-lbl">Acción requerida: </span>{inc.accionInmediata}</div>
                </div>
                <div className="inc-card-footer">
                  <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                    {!esPendiente ? '✓ Dictamen cerrado' : '⏱ Esperando tu resolución'}
                  </span>
                  {esPendiente && inc.areaResponsable === area && (
                    <button className="btn btn-success" onClick={() => handleResolverIncidencia(inc.id)}>
                      <i className="ti ti-circle-check"></i> Marcar Aceptada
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
          display: flex; height: 100vh; min-height: 600px;
          font-family: var(--font-sans); background: var(--color-background-secondary);
        }
        .cp-employee-view-container * { box-sizing: border-box; margin: 0; padding: 0; }
        .cp-employee-view-container .sidebar {
          width: 230px; min-width: 230px; background: var(--color-background-primary);
          border-right: 0.5px solid var(--color-border-tertiary); display: flex; flex-direction: column; height: 100%;
        }
        .cp-employee-view-container .sidebar-top { padding: 20px 16px; border-bottom: 0.5px solid var(--color-border-tertiary); }
        .cp-employee-view-container .sidebar-nav { flex: 1; padding: 12px 8px; }
        .cp-employee-view-container .nav-item {
          display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: var(--border-radius-md);
          cursor: pointer; font-size: 14px; color: var(--color-text-secondary); margin-bottom: 4px; position: relative; transition: all 0.1s;
        }
        .cp-employee-view-container .nav-item:hover { background: var(--color-background-secondary); color: var(--color-text-primary); }
        .cp-employee-view-container .nav-item.active { background: #F1F7FC; color: #185FA5; font-weight: 600; border-left: 3px solid #185FA5; border-radius: 0 var(--border-radius-md) var(--border-radius-md) 0; }
        .cp-employee-view-container .nav-badge { position: absolute; right: 10px; background: #CF222E; color: white; font-size: 11px; padding: 1px 6px; border-radius: 10px; font-weight: 600; }
        .cp-employee-view-container .sidebar-bottom { padding: 16px; border-top: 0.5px solid var(--color-border-tertiary); background: #fafafa; }
        .cp-employee-view-container .user-avatar { width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600; }
        .cp-employee-view-container .logout-btn { width: 100%; background: none; border: none; color: #8c95a0; font-size: 12px; padding: 10px 0 0; cursor: pointer; display: flex; align-items: center; gap: 6px; font-family: var(--font-sans); border-top: 1px dashed #e1e4e8; margin-top: 10px; }
        .cp-employee-view-container .logout-btn:hover { color: #cf222e; }
        .cp-employee-view-container .main { flex: 1; background: var(--color-background-secondary); position: relative; overflow: hidden; height: 100%; }
        .cp-employee-view-container .view { display: none; height: 100%; flex-direction: column; }
        .cp-employee-view-container .view.active { display: flex; }
        .cp-employee-view-container .topbar { background: var(--color-background-primary); border-bottom: 0.5px solid var(--color-border-tertiary); padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; }
        .cp-employee-view-container .page-title { font-size: 16px; font-weight: 600; color: var(--color-text-primary); }
        .cp-employee-view-container .page-subtitle { font-size: 12px; color: var(--color-text-secondary); margin-top: 2px; }
        .cp-employee-view-container .content { flex: 1; overflow-y: auto; padding: 16px 18px; }
        .cp-employee-view-container .back-btn { background: none; border: 1px solid var(--color-border-tertiary); padding: 5px 10px; border-radius: var(--border-radius-md); font-size: 12px; cursor: pointer; color: var(--color-text-secondary); display: flex; align-items: center; gap: 4px; }
        .cp-employee-view-container .tabs-container { display: flex; background: var(--color-background-primary); border-bottom: 0.5px solid var(--color-border-tertiary); padding: 0 18px; }
        .cp-employee-view-container .tab-item { padding: 12px 16px; font-size: 13px; font-weight: 500; color: var(--color-text-secondary); cursor: pointer; border-bottom: 2px solid transparent; }
        .cp-employee-view-container .tab-item.active { color: #185FA5; border-bottom-color: #185FA5; font-weight: 600; }
        .cp-employee-view-container .order-card { background: var(--color-background-primary); border: 0.5px solid var(--color-border-tertiary); border-radius: var(--border-radius-md); padding: 14px; margin-bottom: 10px; cursor: pointer; }
        .cp-employee-view-container .order-card:hover { border-color: #85b0d9; box-shadow: 0 4px 12px rgba(140,149,160,0.08); }
        .cp-employee-view-container .order-card.priority { border-left: 3px solid #CF222E; }
        .cp-employee-view-container .acts-grid { display: grid; grid-template-columns: 240px 1fr 260px; gap: 14px; flex: 1; min-height: 0; }
        .cp-employee-view-container .col-panel { background: var(--color-background-primary); border: 0.5px solid var(--color-border-tertiary); border-radius: var(--border-radius-md); display: flex; flex-direction: column; overflow: hidden; }
        .cp-employee-view-container .col-header { padding: 10px 14px; font-size: 12px; font-weight: 600; background: var(--color-background-secondary); border-bottom: 0.5px solid var(--color-border-tertiary); display: flex; justify-content: space-between; }
        .cp-employee-view-container .col-body { flex: 1; overflow-y: auto; padding: 8px; }
        .cp-employee-view-container .empty-col { text-align: center; color: var(--color-text-secondary); font-size: 12px; padding: 30px 10px; }
        .cp-employee-view-container .act-item { border: 0.5px solid var(--color-border-tertiary); border-radius: var(--border-radius-md); padding: 10px 12px; margin-bottom: 6px; cursor: pointer; }
        .cp-employee-view-container .act-item.selected { border-color: #185FA5; background: #F1F7FC; }
        .cp-employee-view-container .act-item-area { font-size: 10px; font-weight: 600; color: #185FA5; margin-bottom: 2px; }
        .cp-employee-view-container .act-item-name { font-size: 13px; font-weight: 500; color: var(--color-text-primary); }
        .cp-employee-view-container .act-done { opacity: 0.6; }
        .cp-employee-view-container .act-done .act-item-name { text-decoration: line-through; }
        .cp-employee-view-container .check-btn { width: 19px; height: 19px; border-radius: 50%; border: 1.5px solid var(--color-border-tertiary); background: white; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; color: transparent; }
        .cp-employee-view-container .check-btn.checked { background: #2DA44E; border-color: #2DA44E; color: white; }
        .cp-employee-view-container .section-divider-label { font-size: 10px; color: var(--color-text-secondary); text-transform: uppercase; padding: 8px 4px 4px; font-weight:600; }
        .cp-employee-view-container .detail-section { padding: 12px 14px; border-bottom: 0.5px solid var(--color-border-tertiary); }
        .cp-employee-view-container .detail-label { font-size: 11px; font-weight: 600; color: var(--color-text-secondary); }
        .cp-employee-view-container .detail-value { font-size: 14px; color: var(--color-text-primary); margin-top: 2px; }
        .cp-employee-view-container .inc-card { background: var(--color-background-primary); border: 0.5px solid var(--color-border-tertiary); border-radius: var(--border-radius-md); margin-bottom: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); }
        .cp-employee-view-container .inc-card.resolved { opacity: 0.75; background: #fafafa; }
        .cp-employee-view-container .inc-card-header { padding: 10px 14px; border-bottom: 0.5px solid var(--color-border-tertiary); background: var(--color-background-secondary); display: flex; justify-content: space-between; }
        .cp-employee-view-container .status-pill { font-size: 11px; font-weight: 600; text-transform: capitalize; }
        .cp-employee-view-container .status-en-proceso { color: #b45309; }
        .cp-employee-view-container .status-resuelta { color: #15803d; }
        .cp-employee-view-container .inc-card-body { padding: 12px 14px; border-bottom: 0.5px solid var(--color-border-tertiary); }
        .cp-employee-view-container .inc-text-line { font-size: 13px; color: var(--color-text-secondary); margin-top: 6px; }
        .cp-employee-view-container .bold-lbl { font-weight: 600; color: var(--color-text-primary); }
        .cp-employee-view-container .badge { padding: 2px 8px; border-radius: 12px; font-size: 11px; font-weight: 500; }
        .cp-employee-view-container .badge-progress { background: #FFF8E5; color: #B07D00; }
        .cp-employee-view-container .badge-priority { background: #FFEBEB; color: #CC2431; }
        .cp-employee-view-container .badge-pending { background: #F6F8FA; color: #57606a; border: 0.5px solid var(--color-border-tertiary); }
        .cp-employee-view-container .badge-done { background: #E1F5EE; color: #085041; }
        .cp-employee-view-container .badge-incident { background: #FFEBEB; color: #CF222E; }
        .cp-employee-view-container .area-select { font-size: 11px; font-weight: 600; border: none; background: transparent; cursor: pointer; outline: none; }
        .cp-employee-view-container .act-readonly { opacity: 0.75; background: var(--color-background-secondary); cursor: default; }
        .cp-employee-view-container .check-btn-lock { width: 19px; height: 19px; border-radius: 50%; border: 1.5px solid #d0d7de; background: #f6f8fa; display: inline-flex; align-items: center; justify-content: center; color: #8c95a0; font-size: 10px; }
        .cp-employee-view-container .tag { background: #fff; border: 0.5px solid var(--color-border-tertiary); font-size: 11px; padding: 2px 6px; border-radius: 4px; color: var(--color-text-secondary); }
        .cp-employee-view-container .tag-area-reporta { background: #E6F1FB; border: 0.5px solid #b5d4f4; color: #185FA5; font-size: 11px; padding: 2px 6px; border-radius: 4px; font-weight:500; }
        .cp-employee-view-container .tag-area-asignada { background: #E1F5EE; border: 0.5px solid #a3e2cb; color: #085041; font-size: 11px; padding: 2px 6px; border-radius: 4px; font-weight: 500; }
        .cp-employee-view-container .progress-bar-bg { background: #EAECEF; height: 6px; border-radius: 3px; overflow: hidden; }
        .cp-employee-view-container .progress-bar-fill { background: #2DA44E; height: 100%; transition: width 0.2s; }
        .cp-employee-view-container .progress-label { font-size: 11px; color: var(--color-text-secondary); margin-top: 4px; }
        .cp-employee-view-container .btn { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; font-size: 13px; font-weight: 500; border-radius: var(--border-radius-md); cursor: pointer; background: white; border: 1px solid var(--color-border-tertiary); }
        .cp-employee-view-container .btn-primary { background: #1F883D; color: white; border-color: rgba(27,31,36,0.15); }
        .cp-employee-view-container .btn-danger { background: #FFEBEB; color: #CC2431; border-color: rgba(204,36,49,0.2); }
        .cp-employee-view-container .btn-success { background: #E1F5EE; color: #085041; border-color: rgba(8,80,65,0.2); }
        .cp-employee-view-container .inc-card-footer { padding: 8px 14px; display: flex; justify-content: space-between; align-items: center; background: #fafafa; border-top: 0.5px solid var(--color-border-tertiary); }
        .cp-employee-view-container .empty-state-box { text-align: center; color: var(--color-text-secondary); padding: 40px; font-size: 13px; }
        .cp-employee-view-container .modal-wrap { position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(27,31,36,0.4); display: none; align-items: center; justify-content: center; z-index: 99; }
        .cp-employee-view-container .modal-wrap.open { display: flex; }
        .cp-employee-view-container .modal { background: white; border: 1px solid var(--color-border-tertiary); border-radius: var(--border-radius-md); width: 490px; max-width: 90%; padding: 16px; display: flex; flex-direction: column; }
        .cp-employee-view-container .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
        .cp-employee-view-container .modal-title { font-size: 15px; font-weight: 600; }
        .cp-employee-view-container .modal-close { background: none; border: none; cursor: pointer; color: var(--color-text-secondary); font-size: 16px; }
        .cp-employee-view-container .form-group { margin-bottom: 12px; }
        .cp-employee-view-container .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .cp-employee-view-container .form-label { display: block; font-size: 12px; font-weight: 500; margin-bottom: 4px; }
        .cp-employee-view-container .form-label span { color: #CF222E; }
        .cp-employee-view-container .modal input, .cp-employee-view-container .modal select, .cp-employee-view-container .modal textarea { width: 100%; padding: 6px 8px; font-size: 13px; border: 1px solid var(--color-border-tertiary); border-radius: var(--border-radius-md); }
        .cp-employee-view-container .readonly-input { background: var(--color-background-secondary); cursor: default; }
        .cp-employee-view-container .modal-footer { margin-top: 14px; display: flex; justify-content: flex-end; gap: 8px; }
        .cp-employee-view-container .toast { position: fixed; bottom: 20px; right: 20px; padding: 10px 16px; border-radius: var(--border-radius-md); font-size: 13px; font-weight: 500; box-shadow: 0 6px 16px rgba(0,0,0,0.1); z-index: 100; }
      `}} />

      {/* LÓGICA DE RUTAS Y SIDEBAR EXTRAÍDO */}
      <EmpleadoSidebar 
        currentView={currentView}
        setCurrentView={setCurrentView}
        incidenciasPendientesTotales={incidenciasPendientesTotales}
        area={area}
        areaInitials={areaInitials}
        areaColor={areaColor}
        onLogoutClick={() => setIsLogoutModalOpen(true)}
      />

      {/* CONTENEDOR VISTAS */}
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
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Área de origen</label>
              <input type="text" value={area} readOnly className="readonly-input" />
            </div>
            <div className="form-group">
              <label className="form-label">Área Responsable<span>*</span></label>
              <select value={formAreaResp} onChange={(e) => setFormAreaResp(e.target.value)}>
                <option value="">Seleccionar área</option>
                {Object.keys(AREA_COLOR_MAP).map(a => <option key={a} value={a}>{a}</option>)}
                <option value="Gestión de órdenes">Gestión de órdenes</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Descripción de la falla<span>*</span></label>
            <textarea rows="3" placeholder="Ingresa detalles precisos..." value={formDesc} onChange={(e) => setFormDesc(e.target.value)}></textarea>
          </div>
          <div className="form-group">
            <label className="form-label">Acción inmediata requerida<span>*</span></label>
            <textarea rows="2" placeholder="¿Qué se necesita corregir?" value={formAcciones} onChange={(e) => setFormAcciones(e.target.value)}></textarea>
          </div>
          <div className="modal-footer">
            <button className="btn" onClick={() => setIsModalOpen(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={handleSubmitIncident}>
              <i className="ti ti-send"></i> Levantar reporte
            </button>
          </div>
        </div>
      </div>

      {/* MODAL CONFIRMACIÓN CIERRE DE SESIÓN */}
      <div className={`modal-wrap ${isLogoutModalOpen ? 'open' : ''}`}>
        <div className="modal" style={{ width: '360px', textAlign: 'center' }}>
          <div style={{ marginBottom: '14px' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: '#FFEBEB', display: 'flex', alignItems: 'center', justifycontent: 'center', margin: '0 auto 10px' }}>
              <i className="ti ti-logout" style={{ fontSize: '20px', color: '#CC2431', marginTop:'10px' }}></i>
            </div>
            <div className="modal-title" style={{ marginBottom: '6px' }}>¿Cerrar sesión?</div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setIsLogoutModalOpen(false)}>Permanecer</button>
            <button className="btn" style={{ flex: 1, justifyContent: 'center', background: '#CF222E', color: 'white', border: 'none' }} onClick={() => { setIsLogoutModalOpen(false); onLogout?.(); }}>Salir</button>
          </div>
        </div>
      </div>

      {/* FLOATING TOAST */}
      <div className="toast" style={{ display: toast.visible ? 'block' : 'none', background: toast.bg, color: toast.color }}>
        {toast.msg}
      </div>
    </div>
  );
}