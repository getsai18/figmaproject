import { useState, useEffect, useRef } from 'react'
import { Search, CheckCircle, XCircle, Clock, Eye, AlertTriangle } from 'lucide-react'
import { getDoc, setDoc } from '../../app/storage'
// 1. Importamos el componente de Paginación
import { Pagination } from './Pagination' 

/**
 * Cascade reset: when admin accepts an incidencia, mark as incomplete every
 * activity in the affected order from the responsible area onwards (by sequence).
 */
async function resetActividadesCascada(inc: any) {
  // Support both Empleado format (orden, areaAsignada) and Admin format (ordenAfectada, areaResponsable)
  const ordenId: string = inc.orden || inc.ordenAfectada || '';
  const areaResp: string = inc.areaAsignada || inc.areaResponsable || '';
  if (!ordenId || !areaResp) return;

  const pedidos: any[] = await getDoc('cp_v5_pedidos', []);

  const updated = pedidos.map((pedido: any) => {
    // The pedido that contains the matching orden
    const matchingOrden = (pedido.ordenes || []).find((o: any) => o.id === ordenId);
    if (!matchingOrden) return pedido;

    const nuevasOrdenes = pedido.ordenes.map((orden: any) => {
      if (orden.id !== ordenId) return orden;

      // Build the unique area sequence preserving the order they appear in activities
      const areaSequence: string[] = [];
      (orden.actividades || []).forEach((a: any) => {
        if (!areaSequence.includes(a.area)) areaSequence.push(a.area);
      });

      const startIdx = areaSequence.indexOf(areaResp);
      if (startIdx === -1) return orden; // area not found in this order — no change

      // All areas from startIdx onwards must be reset
      const areasToReset = new Set(areaSequence.slice(startIdx));

      const nuevasActividades = (orden.actividades || []).map((a: any) =>
        areasToReset.has(a.area) ? { ...a, completada: false } : a
      );

      return { ...orden, actividades: nuevasActividades };
    });

    return { ...pedido, ordenes: nuevasOrdenes };
  });

  await setDoc('cp_v5_pedidos', updated);
}

// 2. Definimos el tamaño de la página
const PAGE_SIZE = 10;

export function Incidencias() {
  const [incidencias, setIncidencias] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [detalleModal, setDetalleModal] = useState<any>(null)
  const [procesando, setProcesando] = useState<string | null>(null) // id of incident being processed
  
  // 3. Añadimos el estado para la paginación
  const [page, setPage] = useState(1)

  const loadedRef = useRef(false)

  useEffect(() => {
    getDoc('cp_v5_incidencias', [])
      .then((saved: any) => {
        if (saved && Array.isArray(saved)) setIncidencias(saved)
      })
      .catch(console.warn)
      .finally(() => { loadedRef.current = true })
  }, [])

  useEffect(() => {
    if (!loadedRef.current) return
    setDoc('cp_v5_incidencias', incidencias).catch(console.warn)
  }, [incidencias])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && detalleModal) setDetalleModal(null)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [detalleModal])

  // 4. Reseteamos la página a 1 cuando cambian los filtros de búsqueda o estado
  useEffect(() => {
    setPage(1)
  }, [search, filtroEstado])

  // ── Aceptar/Rechazar con cascada ─────────────────────────────────────────
  const resolverIncidencia = async (id: string, nuevoEstado: string) => {
    setProcesando(id);
    try {
      if (nuevoEstado === 'aceptada') {
        const inc = incidencias.find(i => i.id === id);
        if (inc) await resetActividadesCascada(inc);
      }
    } catch (e) {
      console.warn('resetActividadesCascada error:', e);
    }

    setIncidencias(prev =>
      prev.map(inc =>
        inc.id === id
          ? { ...inc, estado: nuevoEstado, fechaResolucion: new Date().toISOString() }
          : inc
      )
    );
    if (detalleModal && detalleModal.id === id) {
      setDetalleModal((prev: any) => ({ ...prev, estado: nuevoEstado }));
    }
    setProcesando(null);
  }

  const filtered = incidencias.filter(inc => {
    const q = search.toLowerCase();
    const cumpleBusqueda =
      inc.pedido?.toLowerCase().includes(q) ||
      inc.ordenAfectada?.toLowerCase().includes(q) ||
      inc.orden?.toLowerCase().includes(q) ||
      inc.areaOrigen?.toLowerCase().includes(q) ||
      inc.areaReporta?.toLowerCase().includes(q)
    const cumpleFiltro = filtroEstado === 'todos' || inc.estado === filtroEstado
    return cumpleBusqueda && cumpleFiltro
  })

  // 5. Cálculos para la paginación
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const conteo = {
    todos: incidencias.length,
    pendiente: incidencias.filter(i => !i.estado || i.estado === 'pendiente').length,
    aceptada: incidencias.filter(i => i.estado === 'aceptada').length,
    rechazada: incidencias.filter(i => i.estado === 'rechazada').length,
  }

  const badgeStyles: Record<string, string> = {
    pendiente: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    aceptada: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    rechazada: 'bg-destructive/10 text-destructive border-destructive/20',
  }

  // Helper: normalize incidencia field names (Empleado ↔ Admin format)
  function field(inc: any, adminKey: string, empleadoKey: string) {
    return inc[adminKey] || inc[empleadoKey] || '—';
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1>Gestión de Incidencias Internas</h1>
        <p className="text-muted-foreground mt-1">Panel de revisión y dictamen para reportes de fallas de producción.</p>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Buscar por pedido, orden o área..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-border bg-input-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <button onClick={() => console.log('Texto')} className='flex items-center mr-auto px-4 py-2 rounded-lg bg-transparent border border-primary text-transparent-foreground hover:opacity-75 transition-opacity'>
          <Search className="w-5 h-5" />
        </button>
        <div className="flex flex-wrap gap-2">
          {Object.keys(conteo).map(tipo => (
            <button
              key={tipo}
              onClick={() => setFiltroEstado(tipo)}
              className={`px-4 py-2 text-xs font-medium rounded-lg border transition-all capitalize ${
                filtroEstado === tipo
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-card text-muted-foreground border-border hover:bg-accent'
              }`}
            >
              {tipo} ({conteo[tipo as keyof typeof conteo]})
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-card border border-border rounded-xl">
          <AlertTriangle className="w-12 h-12 mb-4 text-muted-foreground opacity-40" />
          <p className="text-muted-foreground">No se encontraron incidencias bajo estos criterios</p>
        </div>
      ) : (
        <>
          <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="bg-muted/50 border-b border-border text-muted-foreground font-medium">
                  <tr>
                    <th className="p-4">Pedido / Orden</th>
                    <th className="p-4">Origen → Responsable</th>
                    <th className="p-4">Falla reportada</th>
                    <th className="p-4">Estado</th>
                    <th className="p-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {/* 6. Iteramos sobre 'paginated' en lugar de 'filtered' */}
                  {paginated.map(inc => {
                    const isPending = !inc.estado || inc.estado === 'pendiente';
                    const isLoading = procesando === inc.id;
                    return (
                      <tr key={inc.id} className="hover:bg-muted/20 transition-colors">
                        <td className="p-4 whitespace-nowrap">
                          <div className="font-semibold">{field(inc, 'pedido', 'pedido')}</div>
                          <div className="text-xs text-muted-foreground">{field(inc, 'ordenAfectada', 'orden')}</div>
                        </td>
                        <td className="p-4">
                          <div className="text-xs font-medium text-primary bg-primary/5 px-2 py-0.5 rounded-md inline-block mb-1">
                            {field(inc, 'areaOrigen', 'areaReporta')}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            ↳ Responsable: <span className="font-medium text-foreground">{field(inc, 'areaResponsable', 'areaAsignada')}</span>
                          </div>
                        </td>
                        <td className="p-4 max-w-xs md:max-w-md truncate">
                          <div className="font-medium text-foreground">{field(inc, 'descripcionFalla', 'desc')}</div>
                          <div className="text-xs text-muted-foreground italic truncate">Acción: {field(inc, 'accionInmediata', 'acciones')}</div>
                        </td>
                        <td className="p-4 whitespace-nowrap">
                          <span className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${badgeStyles[inc.estado || 'pendiente']}`}>
                            {inc.estado || 'pendiente'}
                          </span>
                        </td>
                        <td className="p-4 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => setDetalleModal(inc)}
                              title="Ver detalle completo"
                              className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {isPending && (
                              <>
                                <button
                                  onClick={() => resolverIncidencia(inc.id, 'aceptada')}
                                  disabled={isLoading}
                                  title="Aceptar — resetea actividades en cascada"
                                  className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-500/10 transition-colors disabled:opacity-50"
                                >
                                  {isLoading ? <Clock className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                                </button>
                                <button
                                  onClick={() => resolverIncidencia(inc.id, 'rechazada')}
                                  disabled={isLoading}
                                  title="Rechazar"
                                  className="p-2 rounded-lg text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          
          {/* 7. Agregamos el componente Pagination debajo de la tabla */}
          <Pagination 
            page={page} 
            totalPages={totalPages} 
            onPage={setPage} 
            totalItems={filtered.length} 
            pageSize={PAGE_SIZE} 
          />
        </>
      )}

      {/* Detail modal */}
      {detalleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setDetalleModal(null)}>
          <div className="bg-card border border-border rounded-xl shadow-xl w-full max-w-md mx-4 p-6 max-h-[90vh] overflow-y-auto" onClick={(e: React.MouseEvent) => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b border-border pb-4 mb-4">
              <div>
                <h2 className="text-base font-bold">Detalle de Incidencia Interna</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Pedido: {field(detalleModal, 'pedido', 'pedido')}</p>
              </div>
              <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${badgeStyles[detalleModal.estado || 'pendiente']}`}>
                {detalleModal.estado || 'pendiente'}
              </span>
            </div>

            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-2 bg-muted/30 p-3 rounded-lg border border-border">
                <div>
                  <span className="text-xs text-muted-foreground block">Área de Origen</span>
                  <span className="font-medium">{field(detalleModal, 'areaOrigen', 'areaReporta')}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Área Responsable</span>
                  <span className="font-medium">{field(detalleModal, 'areaResponsable', 'areaAsignada')}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Orden afectada</span>
                  <span className="font-medium font-mono">{field(detalleModal, 'ordenAfectada', 'orden')}</span>
                </div>
                {(detalleModal.severidad) && (
                  <div>
                    <span className="text-xs text-muted-foreground block">Severidad</span>
                    <span className="font-medium">{detalleModal.severidad}</span>
                  </div>
                )}
              </div>

              <div>
                <span className="text-xs text-muted-foreground font-semibold block mb-1">Descripción explícita de la falla</span>
                <div className="p-3 bg-input-background border border-border rounded-lg text-foreground whitespace-pre-wrap">
                  {field(detalleModal, 'descripcionFalla', 'desc')}
                </div>
              </div>

              <div>
                <span className="text-xs text-muted-foreground font-semibold block mb-1">Acción inmediata requerida</span>
                <div className="p-3 bg-input-background border border-border rounded-lg text-foreground italic">
                  {field(detalleModal, 'accionInmediata', 'acciones')}
                </div>
              </div>

              {/* Cascade warning shown only for pending incidencias */}
              {(!detalleModal.estado || detalleModal.estado === 'pendiente') && (
                <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
                  <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-amber-600" />
                  <span>Al <strong>Aceptar</strong>, se desmarcará automáticamente el progreso de la orden desde el área responsable en adelante, obligando al equipo a repetir el trabajo.</span>
                </div>
              )}

              {detalleModal.fechaResolucion && (
                <div className="text-xs text-muted-foreground flex items-center gap-1.5 pt-2">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Dictaminado el: {new Date(detalleModal.fechaResolucion).toLocaleString('es-MX')}</span>
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-6 mt-4 border-t border-border">
              <button
                type="button"
                onClick={() => setDetalleModal(null)}
                className="flex-1 px-4 py-2 rounded-lg border border-border text-sm hover:bg-accent transition-colors"
              >
                Cerrar
              </button>
              {(!detalleModal.estado || detalleModal.estado === 'pendiente') && (
                <>
                  <button
                    onClick={() => { resolverIncidencia(detalleModal.id, 'rechazada'); }}
                    disabled={procesando === detalleModal.id}
                    className="px-4 py-2 rounded-lg bg-destructive text-destructive-foreground text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    Rechazar
                  </button>
                  <button
                    onClick={() => { resolverIncidencia(detalleModal.id, 'aceptada'); }}
                    disabled={procesando === detalleModal.id}
                    className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    {procesando === detalleModal.id ? 'Procesando…' : 'Aceptar'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}