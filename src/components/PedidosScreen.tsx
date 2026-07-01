import { useState } from 'react';
import { ChevronLeft, Plus, Eye, X, Paperclip, FileText, Package } from 'lucide-react';
import { displayStatus, statusBadgeCls } from '../utils/helpers';

// ── Reutilizar Modal ──────────────────────────────────────────────────────────

function ReutilizarModal({ pedido, onClose, onConfirm }: {
  pedido: any;
  onClose: () => void;
  onConfirm: (ordenIds: string[], kitIds: string[]) => void;
}) {
  const allOrdenIds: string[] = pedido.ordenes.map((o: any) => o.id);
  const allKitIds: string[] = pedido.kits.map((k: any) => k.id);

  const [selOrdenes, setSelOrdenes] = useState<string[]>(allOrdenIds);
  const [selKits, setSelKits] = useState<string[]>(allKitIds);

  function toggleOrden(id: string) {
    setSelOrdenes(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }
  function toggleKit(id: string) {
    setSelKits(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  const totalSelected = selOrdenes.length + selKits.length;
  const canConfirm = totalSelected > 0;

  return (
    <div
      className="modal-overlay visible"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal-box bg-white border border-gray-200 rounded-2xl w-full max-w-xl max-h-[88vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
          <div>
            <div className="text-base font-bold text-gray-900">Reutilizar diseño</div>
            <div className="text-xs text-gray-400 mt-0.5">
              Pedido origen: <span className="font-mono font-semibold text-gray-700">{pedido.id}</span>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
          {/* Info banner */}
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-blue-50 border border-blue-100 text-blue-700 text-xs leading-relaxed">
            <FileText className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <div>
              Se copiará: <strong>tipo de diseño, disciplina, calidad, tipo de solicitud, tipos de prenda y observaciones</strong>.
              Las cantidades y tallas deberán capturarse nuevamente en el nuevo pedido.
            </div>
          </div>

          {/* Orders */}
          {pedido.ordenes.length > 0 && (
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">
                Órdenes ({pedido.ordenes.length})
              </div>
              <div className="space-y-2">
                {pedido.ordenes.map((o: any) => {
                  const isChecked = selOrdenes.includes(o.id);
                  return (
                    <label
                      key={o.id}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                        isChecked ? 'border-[#050314] bg-[#f0f0ff]' : 'border-gray-200 bg-gray-50 hover:border-gray-300'
                      }`}
                      onClick={() => toggleOrden(o.id)}
                    >
                      <input type="checkbox" checked={isChecked} onChange={() => toggleOrden(o.id)} className="w-4 h-4 accent-[#050314] flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-gray-900">{o.id}</div>
                        <div className="text-xs text-gray-400 mt-0.5">
                          {o.disciplina && `${o.disciplina} · `}{o.tipoSolicitud || 'Sin tipo de solicitud'}
                        </div>
                        {o.code && <div className="font-mono text-[10px] text-indigo-500 mt-0.5 truncate">{o.code}</div>}
                      </div>
                      <div className="text-xs text-gray-400 text-right flex-shrink-0">
                        {(o.clothes || []).length} tipo{(o.clothes || []).length !== 1 ? 's' : ''} de prenda
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Kits */}
          {pedido.kits.length > 0 && (
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">
                Kits ({pedido.kits.length})
              </div>
              <div className="space-y-2">
                {pedido.kits.map((k: any) => {
                  const isChecked = selKits.includes(k.id);
                  const ordenesEnKit = k.ordenIds.filter((oid: string) => selOrdenes.includes(oid));
                  return (
                    <label
                      key={k.id}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                        isChecked ? 'border-purple-400 bg-purple-50' : 'border-gray-200 bg-gray-50 hover:border-gray-300'
                      }`}
                      onClick={() => toggleKit(k.id)}
                    >
                      <input type="checkbox" checked={isChecked} onChange={() => toggleKit(k.id)} className="w-4 h-4 accent-purple-600 flex-shrink-0" />
                      <Package className="w-4 h-4 text-purple-500 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-gray-900">{k.nombre}</div>
                        <div className="text-xs text-gray-400 mt-0.5">
                          {k.ordenIds.length} orden{k.ordenIds.length !== 1 ? 'es' : ''} en kit
                          {ordenesEnKit.length < k.ordenIds.length && (
                            <span className="text-amber-600"> · {ordenesEnKit.length} seleccionada{ordenesEnKit.length !== 1 ? 's' : ''} para copia</span>
                          )}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Adjuntos preview */}
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">
              Archivos adjuntos ({pedido.adjuntos?.length || 0}) — <span className="font-normal normal-case">se incluirán por defecto</span>
            </div>
            {!pedido.adjuntos?.length ? (
              <div className="text-xs text-gray-400 py-2">Sin archivos adjuntos en este pedido</div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {pedido.adjuntos.map((a: any, i: number) => (
                  <div key={i} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-600">
                    <Paperclip className="w-3 h-3 text-gray-400" />
                    <span className="max-w-[120px] truncate">{a.nombre}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {pedido.ordenes.length === 0 && pedido.kits.length === 0 && (
            <div className="text-center py-8 text-gray-400 text-sm">
              Este pedido no tiene órdenes ni kits para reutilizar.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-gray-100 flex-shrink-0">
          <div className="text-xs text-gray-400">
            {totalSelected > 0
              ? `${selOrdenes.length} orden${selOrdenes.length !== 1 ? 'es' : ''}${selKits.length > 0 ? ` · ${selKits.length} kit${selKits.length !== 1 ? 's' : ''}` : ''} seleccionado${totalSelected !== 1 ? 's' : ''}`
              : 'Nada seleccionado'
            }
          </div>
          <div className="flex gap-2">
            <button onClick={onClose} className="px-4 py-2 text-sm font-medium bg-white border border-gray-200 rounded-lg hover:bg-gray-50">
              Cancelar
            </button>
            <button
              onClick={() => { if (canConfirm) onConfirm(selOrdenes, selKits); }}
              disabled={!canConfirm}
              className="px-4 py-2 text-sm font-medium bg-[#050314] text-white rounded-lg hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Crear nuevo pedido con esta selección
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function PedidosScreen({
  clienteActivo,
  onGoTo,
  onCrearPedidoNuevo,
  onVerDetallePedido,
  onReutilizarConSeleccion,
}: any) {
  if (!clienteActivo) return null;
  const pedidos = clienteActivo.pedidos;

  const [reutilizarPedidoId, setReutilizarPedidoId] = useState<string | null>(null);

  const reutilizarPedido = reutilizarPedidoId
    ? pedidos.find((p: any) => p.id === reutilizarPedidoId)
    : null;

  function handleReutilizarConfirm(ordenIds: string[], kitIds: string[]) {
    onReutilizarConSeleccion(reutilizarPedidoId!, ordenIds, kitIds);
    setReutilizarPedidoId(null);
  }

  return (
    <div>
      <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{clienteActivo.nombre}</h1>
          <p className="text-sm text-gray-500 mt-1">
            {clienteActivo.totalPedidos} pedido{clienteActivo.totalPedidos !== 1 ? 's' : ''} · Tel: {clienteActivo.telefono}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onGoTo('clientes')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" /> Clientes
          </button>
          <button
            onClick={onCrearPedidoNuevo}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#050314] text-white rounded-lg hover:bg-gray-800 transition-colors"
          >
            <Plus className="w-4 h-4" /> Nuevo pedido
          </button>
        </div>
      </div>

      {pedidos.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-4xl mb-3">📦</div>
          <div className="text-sm">No hay pedidos registrados</div>
        </div>
      ) : (
        pedidos.map((p: any) => {
          const totalOrd = p.ordenes.length;
          const totalKits = p.kits.length;
          const stCls = statusBadgeCls(p.status);
          return (
            <div key={p.id} className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 mb-2.5 hover:border-gray-300 transition-colors pedido-card">
              
              {/* Fila superior en móvil: ID y Badge de estado (El badge se oculta aquí en desktop) */}
              <div className="flex items-center justify-between sm:w-auto">
                <div className="font-mono text-xs font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg whitespace-nowrap">{p.id}</div>
                <span className={`sm:hidden inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${stCls}`}>
                  {displayStatus(p.status)}
                </span>
              </div>
              
              {/* Info del pedido */}
              <div className="flex-1">
                <div className="text-sm font-semibold text-gray-900">{p.fecha}</div>
                <div className="text-xs text-gray-400 mt-0.5">
                  {totalOrd} orden{totalOrd !== 1 ? 'es' : ''}
                  {totalKits > 0 ? ` · ${totalKits} kit${totalKits !== 1 ? 's' : ''}` : ''}
                </div>
              </div>
              
              {/* Badge de estado en Desktop (oculto en móvil) */}
              <span className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${stCls}`}>
                {displayStatus(p.status)}
              </span>
              
              {/* Botones */}
              <div className="flex gap-2 w-full sm:w-auto border-t sm:border-t-0 pt-3 sm:pt-0 border-gray-100">
                <button
                  onClick={() => onVerDetallePedido(p.id)}
                  className="flex-1 sm:flex-none justify-center inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" /> Ver detalle
                </button>
                {(totalOrd > 0 || totalKits > 0) && (
                  <button
                    onClick={() => setReutilizarPedidoId(p.id)}
                    className="flex-1 sm:flex-none justify-center inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    ♻ Reutilizar
                  </button>
                )}
              </div>
            </div>
          );
        })
      )}

      {/* Reutilizar Modal */}
      {reutilizarPedido && (
        <ReutilizarModal
          pedido={reutilizarPedido}
          onClose={() => setReutilizarPedidoId(null)}
          onConfirm={handleReutilizarConfirm}
        />
      )}
    </div>
  );
}
