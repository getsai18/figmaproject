import { useState, useRef, useEffect } from 'react';
import Topbar from '../components/Topbar';
import ClientesScreen from '../components/ClientesScreen';
import PedidosScreen from '../components/PedidosScreen';
import DetallePedidoScreen from '../components/DetallePedidoScreen';
import NuevaOrdenScreen from '../components/NuevaOrdenScreen';
import IncidenciasGestorScreen from './components/IncidenciasGestorScreen';
import ConfirmModal from '../components/modals/ConfirmModal';
import OrdenDetalleModal from '../components/modals/OrdenDetalleModal';
import ActividadesModal from '../components/modals/ActividadesModal';
import KitModal from '../components/modals/KitModal';
import KitOrdenesModal from '../components/modals/KitOrdenesModal';
import LogoutModal from '../components/modals/LogoutModal';
import {
  getMockClientesInitial, guardarDB, cargarDB,
  areasConfig, getCatalogoActividad,
  LS_KEY, LS_KEY_OIDS,
} from '../data/catalogos';
import { deleteDoc, getDoc, setDoc } from './storage';
import { db } from './db';
import GestorSidebar from '../components/GestorSidebar';
import {
  pedidoVencido, tipoSolicitudLimpio,
  generarOrdenDisplayId, generarOrdenInternalCode,
  disciplinaAbrev,
} from '../utils/helpers';

export default function OrderManager({ onLogout = null }: { onLogout?: (() => void) | null }) {
  // ─── Data ───────────────────────────────────────────────
  const [clientes, setClientes] = useState<any[]>([]);
  const [dbLoading, setDbLoading] = useState(true);
  const countersRef = useRef({ ordenIdCounter: 10, pedidoIdCounter: 60, pedidoLastDate: '', pedidoDayCounter: 0 });

  // ─── Pedido ID generator: PED-ddMMyyyyHHmmss-0000 ────────
  function generarNuevoPedidoId(): { id: string; fStr: string } {
    const hoy = new Date();
    const dd = String(hoy.getDate()).padStart(2, '0');
    const mm = String(hoy.getMonth() + 1).padStart(2, '0');
    const yyyy = hoy.getFullYear();
    const HH = String(hoy.getHours()).padStart(2, '0');
    const min = String(hoy.getMinutes()).padStart(2, '0');
    const ss = String(hoy.getSeconds()).padStart(2, '0');
    const dateStr = `${dd}${mm}${yyyy}`;
    if (countersRef.current.pedidoLastDate !== dateStr) {
      countersRef.current.pedidoLastDate = dateStr;
      countersRef.current.pedidoDayCounter = 0;
    }
    countersRef.current.pedidoDayCounter++;
    const id = `PED-${dd}${mm}${yyyy}${HH}${min}${ss}-${String(countersRef.current.pedidoDayCounter).padStart(4, '0')}`;
    const fStr = hoy.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
    return { id, fStr };
  }

  useEffect(() => {
    cargarDB().then((stored: any) => {
      if (stored) {
        setClientes(stored.clientes);
        countersRef.current = stored.counters;
      } else {
        setClientes(getMockClientesInitial());
      }
      setDbLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!dbLoading) {
      guardarDB(clientes, countersRef.current).catch(console.warn);
    }
  }, [clientes, dbLoading]);


  function mapClientesAPedidosEmpleado(clientesList: any[]): any[] {
    const pedidosParaEmpleado: any[] = [];
    clientesList.forEach((cliente: any) => {
      (cliente.pedidos || []).forEach((pedido: any) => {
        const primeraOrden = (pedido.ordenes || [])[0];
        pedidosParaEmpleado.push({
          id: pedido.id,
          equipo: cliente.nombre || '',
          disciplina: primeraOrden?.disciplina || '',
          entrega: pedido.fechaLimite || '',
          confirmado: pedido.confirmado === true,
          progreso: 0,
          ordenes: (pedido.ordenes || []).map((orden: any) => ({
            id: orden.id,
            nombre: orden.code || orden.tipoSolicitud || orden.disciplina || orden.id,
            estado: orden.status || 'En progreso',
            // Shape real capturado en NuevaOrdenScreen: { id, name, conf:{type,size,tot} }
            prendas: (orden.clothes || []).map(
              (c: any) => `${c.name} x${c.conf?.tot ?? ''}`.trim(),
            ),
            config: orden.config || { areas: [] },
          })),
        });
      });
    });
    return pedidosParaEmpleado;
  }

  useEffect(() => {
    if (!dbLoading) {
      const pedidosParaEmpleado = mapClientesAPedidosEmpleado(clientes);
      setDoc('cp_v5_pedidos', pedidosParaEmpleado).catch(console.warn);
    }
  }, [clientes, dbLoading]);

  // ─── Incidencias (read-only, synced from PouchDB) ────────
  const [incidencias, setIncidencias] = useState<any[]>([]);
  const incidenciasRef = useRef<any[]>([]);
  useEffect(() => { incidenciasRef.current = incidencias; }, [incidencias]);

  useEffect(() => {
    getDoc('cp_v5_incidencias', []).then((saved: any) => {
      if (saved && Array.isArray(saved)) setIncidencias(saved);
    }).catch(console.warn);
  }, []);

  useEffect(() => {
    const feed = (db as any).changes({ live: true, since: 'now', include_docs: true })
      .on('change', (change: any) => {
        if (change.id === 'cp_v5_incidencias' && change.doc?.data) {
          const incoming = JSON.stringify(change.doc.data);
          if (incoming !== JSON.stringify(incidenciasRef.current)) setIncidencias(change.doc.data);
        }
      });
    return () => feed.cancel();
  }, []);

  // Pending count for sidebar badge (both Empleado and Admin formats)
  const incidenciasPendientes = incidencias.filter(i => {
    if (typeof i.resuelta === 'boolean') return !i.resuelta;
    return !i.estado || i.estado === 'pendiente';
  }).length;

  // ─── Navigation ─────────────────────────────────────────
  const [screen, setScreen] = useState('clientes');
  const [clienteActivoId, setClienteActivoId] = useState<string | null>(null);
  const [pedidoActivoId, setPedidoActivoId] = useState<string | null>(null);

  const clienteActivo = clientes.find(c => c.id === clienteActivoId) || null;
  const pedidoActivo = clienteActivo?.pedidos.find((p: any) => p.id === pedidoActivoId) || null;

  // ─── Nueva Orden form state ──────────────────────────────
  const [esReutilizado, setEsReutilizado] = useState(false);
  const [snapshotOriginal, setSnapshotOriginal] = useState<any>(null);
  const [tipoDiseno, setTipoDiseno] = useState('Nuevo');
  const [prendasSeleccionadas, setPrendasSeleccionadas] = useState([]);
  const [clothesData, setClothesData] = useState<any[]>([]);
  const [adjuntosData, setAdjuntosData] = useState<any[]>([]);
  const [areasActivas, setAreasActivas] = useState<any[] | null>(null);
  const [areasSecuencia, setAreasSecuencia] = useState<string[]>([]);
  const [substepActual, setSubstepActual] = useState(1);
  const [maxSubstep, setMaxSubstep] = useState(1);
  const [generoSeleccionado, setGeneroSeleccionado] = useState('');
  const [kitDestino, setKitDestino] = useState<string | null>(null);
  const [disciplina, setDisciplina] = useState('');
  const [categoria, setCategoria] = useState('');
  const [tipoSolicitud, setTipoSolicitud] = useState('');
  const [observaciones, setObservaciones] = useState('');

  // ─── Modals ─────────────────────────────────────────────
  const [confirmModal, setConfirmModal] = useState<any>(null);
  const [ordenDetalleOrdenId, setOrdenDetalleOrdenId] = useState<string | null>(null);
  const [actividadesModalAreaIdx, setActividadesModalAreaIdx] = useState<number | null>(null);
  const [kitOrdenesModalKitId, setKitOrdenesModalKitId] = useState<string | null>(null);
  const [kitModalVisible, setKitModalVisible] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  // ─── Helpers ────────────────────────────────────────────
  function showConfirm({ title, body, confirmLabel, confirmCls, icon, iconCls, onConfirm, hideCancelBtn }: any) {
    setConfirmModal({ title, body, confirmLabel, confirmCls, icon, iconCls, onConfirm, hideCancelBtn });
  }
  function showAlert(title: string, body: string, icon = 'alert-circle') {
    showConfirm({
      title, body,
      confirmLabel: 'Entendido',
      confirmCls: 'bg-[#050314] hover:bg-gray-800 text-white',
      icon, iconCls: 'bg-gray-100',
      hideCancelBtn: true,
      onConfirm: () => { },
    });
  }

  function updateCliente(clienteId: string, updater: (c: any) => any) {
    setClientes(prev => prev.map(c => c.id === clienteId ? updater(c) : c));
  }
  function updatePedido(clienteId: string, pedidoId: string, updater: (p: any) => any) {
    updateCliente(clienteId, c => ({
      ...c,
      pedidos: c.pedidos.map((p: any) => p.id === pedidoId ? updater(p) : p),
    }));
  }

  function goTo(screenName: string) {
    setScreen(screenName);
    window.scrollTo(0, 0);
  }

  // ─── SCREEN: CLIENTES ───────────────────────────────────
  function verPedidos(clienteId: string) {
    setClienteActivoId(clienteId);
    goTo('pedidos');
  }
  function crearPedidoDesdeCliente(clienteId: string) {
    setClienteActivoId(clienteId);
    crearPedidoNuevo(clienteId);
  }

  // ─── SCREEN: PEDIDOS ────────────────────────────────────
  function crearPedidoNuevo(forClienteId?: string) {
    const cid = forClienteId || clienteActivoId!;
    const cl = clientes.find(c => c.id === cid);
    showConfirm({
      title: 'Crear nuevo pedido',
      body: `Se creará un pedido vacío para ${cl?.nombre || 'el cliente'}. Podrás agregar órdenes y kits después.`,
      confirmLabel: 'Crear pedido',
      confirmCls: 'bg-[#050314] hover:bg-gray-800 text-white',
      icon: 'package', iconCls: 'bg-gray-100',
      onConfirm: () => _ejecutarCrearPedido(cid),
    });
  }
  function _ejecutarCrearPedido(cid: string) {
    const { id: idStr, fStr } = generarNuevoPedidoId();
    const nuevoPedido = { id: idStr, fecha: fStr, fechaLimite: '', status: 'En progreso', confirmado: false, adjuntos: [], kits: [], ordenes: [] };
    setClientes(prev => prev.map(c => {
      if (c.id !== cid) return c;
      return { ...c, pedidos: [nuevoPedido, ...c.pedidos], totalPedidos: c.totalPedidos + 1, ultimoPedido: fStr };
    }));
    setClienteActivoId(cid);
    setPedidoActivoId(idStr);
    goTo('detalle-pedido');
  }

  // ─── REUTILIZAR CON SELECCIÓN (nuevo flujo modal) ────────
  function confirmarReutilizarConSeleccion(sourcePedidoId: string, selectedOrdenIds: string[], selectedKitIds: string[]) {
    const cid = clienteActivoId!;
    const cl = clientes.find(c => c.id === cid);
    const sourcePedido = cl?.pedidos.find((p: any) => p.id === sourcePedidoId);
    if (!sourcePedido) return;

    const { id: newPedidoId, fStr } = generarNuevoPedidoId();

    const ordenIdMap: Record<string, string> = {};
    const nuevasOrdenes = (sourcePedido.ordenes as any[])
      .filter(o => selectedOrdenIds.includes(o.id))
      .map(o => {
        countersRef.current.ordenIdCounter++;
        const displayId = generarOrdenDisplayId(countersRef.current.ordenIdCounter);
        const internalCode = generarOrdenInternalCode(displayId, o.disciplina || '', o.tipoSolicitud || '');
        ordenIdMap[o.id] = displayId;
        return {
          id: displayId,
          code: internalCode,
          status: 'En progreso',
          disciplina: o.disciplina || '',
          categoria: o.categoria || '',
          tipoSolicitud: o.tipoSolicitud || '',
          tipoDiseno: o.tipoDiseno || 'Pasado',
          observaciones: o.observaciones || '',
          config: o.config ? JSON.parse(JSON.stringify(o.config)) : { areas: [] },
          clothes: [], // quantities must be re-captured
        };
      });

    const nuevosKits = (sourcePedido.kits as any[])
      .filter(k => selectedKitIds.includes(k.id))
      .map(k => ({
        id: 'KIT-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        nombre: k.nombre,
        fecha: fStr,
        ordenIds: (k.ordenIds as string[])
          .filter(oid => selectedOrdenIds.includes(oid))
          .map(oid => ordenIdMap[oid])
          .filter(Boolean),
      }));

    const nuevoPedido = {
      id: newPedidoId,
      fecha: fStr,
      fechaLimite: '',
      status: 'En progreso',
      confirmado: true,
      adjuntos: [...(sourcePedido.adjuntos || [])],
      kits: nuevosKits,
      ordenes: nuevasOrdenes,
    };

    setClientes(prev => prev.map(c => {
      if (c.id !== cid) return c;
      return { ...c, pedidos: [nuevoPedido, ...c.pedidos], totalPedidos: c.totalPedidos + 1, ultimoPedido: fStr };
    }));
    setPedidoActivoId(newPedidoId);
    goTo('detalle-pedido');
  }

  // ─── SCREEN: DETALLE PEDIDO ─────────────────────────────
  function verDetallePedido(pedidoId: string) {
    setPedidoActivoId(pedidoId);
    goTo('detalle-pedido');
  }
  function guardarFechaLimite(val: string) {
    updatePedido(clienteActivoId!, pedidoActivoId!, p => ({ ...p, fechaLimite: val }));
  }
  function confirmarPedido() {
    if (!pedidoActivo?.fechaLimite || pedidoActivo.fechaLimite.trim() === '') {
      showAlert('Fecha requerida', 'Debes ingresar una fecha límite antes de confirmar el pedido.', 'calendar');
      return;
    }
    if (!pedidoActivo?.ordenes.length) {
      showAlert('Pedido vacío', 'El pedido debe tener al menos una orden antes de confirmarse.', 'alert-circle');
      return;
    }
    showConfirm({
      title: 'Confirmar pedido',
      body: 'Al confirmar, el pedido pasará a estado En progreso. Aún podrás agregar órdenes y kits mientras la fecha límite esté vigente.',
      confirmLabel: 'Confirmar pedido',
      confirmCls: 'bg-green-600 hover:bg-green-700 text-white',
      icon: 'check-circle', iconCls: 'bg-green-100',
      onConfirm: () => {
        updatePedido(clienteActivoId!, pedidoActivoId!, p => ({ ...p, confirmado: true, status: 'En progreso' }));
      },
    });
  }
  function eliminarPedidoActivo() {
    const p = pedidoActivo;
    if (!p) return;
    if (p.confirmado) return;
    showConfirm({
      title: 'Eliminar pedido',
      body: `¿Eliminar el pedido ${p.id}? Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar',
      confirmCls: 'bg-red-600 hover:bg-red-700 text-white',
      icon: 'trash-2', iconCls: 'bg-red-100',
      onConfirm: () => {
        updateCliente(clienteActivoId!, c => ({
          ...c,
          pedidos: c.pedidos.filter((ped: any) => ped.id !== pedidoActivoId),
          totalPedidos: Math.max(0, c.totalPedidos - 1),
        }));
        setPedidoActivoId(null);
        goTo('pedidos');
      },
    });
  }

  function eliminarOrden(ordenId: string) {
    updatePedido(clienteActivoId!, pedidoActivoId!, p => ({
      ...p,
      // Filtramos (borramos) la orden de la lista principal
      ordenes: p.ordenes.filter((o: any) => o.id !== ordenId),
      // También la quitamos de cualquier kit que la contenga
      kits: p.kits.map((k: any) => ({
        ...k,
        ordenIds: k.ordenIds.filter((id: string) => id !== ordenId)
      }))
    }));
  }

  function cancelarOrden(ordenId: string) {
    updatePedido(clienteActivoId!, pedidoActivoId!, p => ({
      ...p,
      ordenes: p.ordenes.map((o: any) => o.id === ordenId ? { ...o, status: 'Cancelado' } : o)
    }));
  }

  function restaurarOrden(ordenId: string) {
    updatePedido(clienteActivoId!, pedidoActivoId!, p => ({
      ...p,
      ordenes: p.ordenes.map((o: any) => o.id === ordenId ? { ...o, status: 'En progreso' } : o)
    }));
  }

  function cancelarKit(kitId: string) {
    updatePedido(clienteActivoId!, pedidoActivoId!, p => ({
      ...p,
      kits: p.kits.map((k: any) => k.id === kitId ? { ...k, status: 'Cancelado' } : k)
    }));
  }

  function restaurarKit(kitId: string) {
    updatePedido(clienteActivoId!, pedidoActivoId!, p => ({
      ...p,
      kits: p.kits.map((k: any) => k.id === kitId ? { ...k, status: 'Activo' } : k)
    }));
  }
  // ─── ADJUNTOS PEDIDO ────────────────────────────────────
  function handleAdjuntosPedido(event: any) {
    const files = Array.from(event.target.files as FileList);
    if (!files.length) return;
    let pending = files.length;
    const nuevos: any[] = [];
    files.forEach((f: any) => {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        nuevos.push({ id: 'ADJ-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), nombre: f.name, type: f.type, size: f.size, dataUrl: e.target.result });
        pending--;
        if (pending === 0) {
          updatePedido(clienteActivoId!, pedidoActivoId!, p => ({ ...p, adjuntos: [...p.adjuntos, ...nuevos] }));
        }
      };
      reader.readAsDataURL(f);
    });
    event.target.value = '';
  }
  function quitarAdjunto(idx: number, scope: string) {
    if (scope === 'pedido' || scope === 'pedido-readonly') {
      updatePedido(clienteActivoId!, pedidoActivoId!, p => ({ ...p, adjuntos: p.adjuntos.filter((_: any, i: number) => i !== idx) }));
    } else {
      setAdjuntosData(prev => prev.filter((_, i) => i !== idx));
    }
  }

  // ─── KITS ───────────────────────────────────────────────
  function abrirModalKit() {
    const p = pedidoActivo;
    if (p && pedidoVencido(p)) {
      showAlert('Pedido bloqueado', 'La fecha límite venció. No se pueden agregar más kits.', 'lock');
      return;
    }
    setKitModalVisible(true);
  }
  function confirmarNuevoKit(nombre: string) {
    setKitModalVisible(false);
    showConfirm({
      title: 'Crear kit',
      body: `Se creará el kit "${nombre}" en este pedido.`,
      confirmLabel: 'Crear kit',
      confirmCls: 'bg-[#050314] hover:bg-gray-800 text-white',
      icon: 'layers', iconCls: 'bg-purple-100',
      onConfirm: () => {
        const hoy = new Date();
        const fStr = hoy.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
        updatePedido(clienteActivoId!, pedidoActivoId!, p => ({
          ...p, kits: [...p.kits, { id: 'KIT-' + Date.now(), nombre, fecha: fStr, ordenIds: [] }],
        }));
      },
    });
  }
  function eliminarKit(kitId: string) {
    const p = pedidoActivo;
    const kit = p?.kits.find((k: any) => k.id === kitId);
    if (!kit) return;
    if (kit.ordenIds.length > 0) {
      showAlert('Kit con órdenes', 'Solo se pueden eliminar kits vacíos.', 'alert-circle');
      return;
    }
    showConfirm({
      title: 'Eliminar kit',
      body: `¿Eliminar el kit "${kit.nombre}"?`,
      confirmLabel: 'Eliminar',
      confirmCls: 'bg-red-600 hover:bg-red-700 text-white',
      icon: 'trash-2', iconCls: 'bg-red-100',
      onConfirm: () => {
        updatePedido(clienteActivoId!, pedidoActivoId!, p => ({ ...p, kits: p.kits.filter((k: any) => k.id !== kitId) }));
      },
    });
  }
  function quitarOrdenDeKit(ordenId: string, kitId: string) {
    const p = pedidoActivo;
    const kit = p?.kits.find((k: any) => k.id === kitId);
    if (!kit) return;
    showConfirm({
      title: 'Quitar orden del kit',
      body: `¿Quitar la orden ${ordenId} del kit "${kit.nombre}"? La orden seguirá existiendo en el pedido.`,
      confirmLabel: 'Quitar del kit',
      confirmCls: 'bg-red-600 hover:bg-red-700 text-white',
      icon: 'minus-circle', iconCls: 'bg-red-100',
      onConfirm: () => {
        updatePedido(clienteActivoId!, pedidoActivoId!, p => ({
          ...p,
          kits: p.kits.map((k: any) => k.id === kitId ? { ...k, ordenIds: k.ordenIds.filter((id: string) => id !== ordenId) } : k),
        }));
      },
    });
  }
  function abrirModalOrdenesKit(kitId: string) {
    setKitOrdenesModalKitId(kitId);
  }
  function confirmarAgregarOrdenesKit(kitId: string, selectedOrdenIds: string[]) {
    const p = pedidoActivo;
    if (p && pedidoVencido(p)) {
      setKitOrdenesModalKitId(null);
      showAlert('Pedido bloqueado', 'La fecha límite venció.', 'lock');
      return;
    }
    updatePedido(clienteActivoId!, pedidoActivoId!, p => ({
      ...p,
      kits: p.kits.map((k: any) => {
        if (k.id !== kitId) return k;
        const newIds = [...k.ordenIds];
        selectedOrdenIds.forEach((id: string) => { if (!newIds.includes(id)) newIds.push(id); });
        return { ...k, ordenIds: newIds };
      }),
    }));
    setKitOrdenesModalKitId(null);
  }

  // ─── NUEVA ORDEN ────────────────────────────────────────
  async function iniciarNuevaOrden() {
    const p = pedidoActivo;
    if (p && pedidoVencido(p)) {
      showAlert('Pedido bloqueado', 'La fecha límite venció.');
      return;
    }
    setKitDestino(null);
    try {
      const areasGuardadas: any[] = await getDoc('cp_areas', []);
      if (areasGuardadas && areasGuardadas.length > 0) {
        const activasDinamicas = areasGuardadas
          .filter(area => area.nombre !== 'Gestion de Ordenes' && area.estado !== 'inactiva')
          .map(area => ({ id: area.id, nombre: area.nombre, color: area.color || '#6b7280', activa: false, actividades: [] }));
        initNuevaOrden(false);
        setAreasActivas(activasDinamicas);
      } else {
        initNuevaOrden(false);
      }
    } catch (error) {
      console.error('iniciarNuevaOrden áreas:', error);
      initNuevaOrden(false);
    }
    goTo('nueva-orden');
  }

  async function crearOrdenParaKit(kitId: string) {
    const p = pedidoActivo;
    if (p && pedidoVencido(p)) {
      showAlert('Pedido bloqueado', 'La fecha límite venció.');
      return;
    }
    setKitDestino(kitId);
    try {
      const areasGuardadas: any[] = await getDoc('cp_areas', []);
      if (areasGuardadas && areasGuardadas.length > 0) {
        const activasDinamicas = areasGuardadas
          .filter(area => area.nombre !== 'Gestion de Ordenes' && area.estado !== 'inactiva')
          .map(area => ({ id: area.id, nombre: area.nombre, color: area.color || '#6b7280', activa: false, actividades: [] }));
        initNuevaOrden(false);
        setAreasActivas(activasDinamicas);
      } else {
        initNuevaOrden(false);
      }
    } catch (e) {
      console.warn('crearOrdenParaKit áreas:', e);
      initNuevaOrden(false);
    }
    goTo('nueva-orden');
  }

  function initNuevaOrden(reutilizar: boolean) {
    if (!pedidoActivo && !pedidoActivoId) return;
    const p = clientes.find(c => c.id === clienteActivoId)?.pedidos.find((p: any) => p.id === pedidoActivoId);
    if (!p) return;
    const orden = reutilizar ? p?.ordenes[0] : null;
    const newPrendas = reutilizar
      ? (orden?.clothes?.map((c: any) => c.name).filter((v: string, i: number, a: string[]) => a.indexOf(v) === i) || [])
      : [];
    setPrendasSeleccionadas(newPrendas);
    setClothesData([]);
    setAdjuntosData(p ? [...(p.adjuntos || [])] : []);
    if (reutilizar && orden?.config?.areas?.length) {
      setAreasActivas(areasConfig.map((a: any) => {
        const savedArea = orden.config.areas.find((sa: any) => sa.area === a.nombre);
        if (savedArea) {
          const actividades = savedArea.actividades.map((sa: any) => {
            const def = getCatalogoActividad(sa.actividad);
            if (!def) return null;
            return { ...JSON.parse(JSON.stringify(def)), selectedOptions: sa.tags?.map((t: any) => t.opcion) || [] };
          }).filter(Boolean);
          return { ...a, activa: true, actividades };
        }
        return { ...a, activa: false, actividades: [] };
      }));
    } else {
      setAreasActivas(areasConfig.map((a: any) => ({ ...a, activa: false, actividades: [] })));
    }
    setEsReutilizado(reutilizar);
    setTipoDiseno(reutilizar ? 'Pasado' : 'Nuevo');
    setSnapshotOriginal(reutilizar ? { disciplina: '', prendas: newPrendas.slice().sort().join(',') } : null);
    setSubstepActual(1);
    setMaxSubstep(1);
    setAreasSecuencia([]);
    setGeneroSeleccionado('');
    setDisciplina('');
    setCategoria('');
    setTipoSolicitud('');
    setObservaciones('');
  }

  function goSubstep(n: number) {
    const newMax = Math.max(maxSubstep, n);
    setMaxSubstep(newMax);
    setSubstepActual(n);
    window.scrollTo(0, 0);
  }
  function goSubstepNav(n: number) {
    if (n > maxSubstep) return;
    goSubstep(n);
  }

  function salirNuevaOrden() {
    const tieneDatos = clothesData.length > 0
      || (areasActivas && areasActivas.some(a => a.activa))
      || disciplina.trim();
    if (tieneDatos) {
      showConfirm({
        title: 'Descartar cambios',
        body: 'Tienes información capturada. ¿Salir y descartar los cambios?',
        confirmLabel: 'Salir y descartar',
        confirmCls: 'bg-red-600 hover:bg-red-700 text-white',
        icon: 'alert-triangle', iconCls: 'bg-yellow-100',
        onConfirm: () => { setKitDestino(null); goTo('detalle-pedido'); },
      });
    } else {
      setKitDestino(null);
      goTo('detalle-pedido');
    }
  }

  function confirmarOrden() {
    const p = pedidoActivo;
    if (p && pedidoVencido(p)) {
      showAlert('Pedido vencido', 'La fecha límite ya venció. No se puede confirmar la orden.', 'lock');
      return;
    }
    if (!clothesData.length) {
      showAlert('Sin prendas', 'Debes agregar al menos una prenda antes de confirmar la orden.', 'shirt');
      return;
    }
    const faltantes: string[] = [];
    if (!disciplina.trim()) faltantes.push('Disciplina');
    if (!categoria) faltantes.push('Calidad de producto');
    if (!tipoSolicitud.trim()) faltantes.push('Tipo de solicitud');
    if (faltantes.length) {
      showAlert('Información incompleta', `Completa los campos obligatorios: ${faltantes.join(', ')}.`, 'alert-circle');
      return;
    }
    showConfirm({
      title: 'Confirmar orden',
      body: `La orden quedará como En progreso en el pedido ${pedidoActivo?.id}. Verifica el resumen antes de continuar.`,
      confirmLabel: 'Confirmar orden',
      confirmCls: 'bg-[#050314] hover:bg-gray-800 text-white',
      icon: 'check-circle', iconCls: 'bg-gray-100',
      onConfirm: _ejecutarConfirmarOrden,
    });
  }

  function _ejecutarConfirmarOrden() {
    // New ID format: ORD-DDMMYYYY-NNNN (display) / ORD-DDMMYYYY-NNNN-DISC-Tipo (internal)
    countersRef.current.ordenIdCounter++;
    const displayId = generarOrdenDisplayId(countersRef.current.ordenIdCounter);
    const internalCode = generarOrdenInternalCode(displayId, disciplina, tipoSolicitud);
    const tipoSol = tipoSolicitudLimpio(tipoSolicitud);
    const p = pedidoActivo;
    const areasOrdenadas = areasSecuencia.length > 0
      ? areasSecuencia.map((nombre: string) => (areasActivas || []).find((a: any) => a.nombre === nombre && a.activa)).filter(Boolean)
      : (areasActivas || []).filter((a: any) => a.activa);
    const nuevaOrden: any = {
      id: displayId,
      code: internalCode,
      status: 'En progreso',
      disciplina,
      categoria,
      tipoSolicitud: tipoSol,
      tipoDiseno,
      observaciones,
      config: {
        areas: areasOrdenadas.map((a: any) => ({
          area: a.nombre,
          actividades: a.actividades.map((act: any) => ({
            actividad: act.nombre,
            tags: (act.selectedOptions || []).map((op: string) => ({ opcion: op })),
          })),
        })),
      },
      clothes: JSON.parse(JSON.stringify(clothesData)),
    };
    const currentKitDestino = kitDestino;
    updatePedido(clienteActivoId!, pedidoActivoId!, ped => {
      const newOrdenes = [...ped.ordenes, nuevaOrden];
      let newKits = ped.kits;
      if (currentKitDestino) {
        newKits = ped.kits.map((k: any) =>
          k.id === currentKitDestino && !k.ordenIds.includes(nuevaOrden.id)
            ? { ...k, ordenIds: [...k.ordenIds, nuevaOrden.id] }
            : k
        );
      }
      return { ...ped, ordenes: newOrdenes, kits: newKits };
    });
    setKitDestino(null);
    goTo('detalle-pedido');
  }

  // ─── ADJUNTOS ORDEN ─────────────────────────────────────
  function handleAdjuntos(event: any) {
    const files = Array.from(event.target.files as FileList);
    if (!files.length) return;
    let pending = files.length;
    files.forEach((f: any) => {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        const obj = { id: 'ADJ-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), nombre: f.name, type: f.type, size: f.size, dataUrl: e.target.result };
        setAdjuntosData(prev => [...prev, obj]);
        updatePedido(clienteActivoId!, pedidoActivoId!, p => {
          if (p.adjuntos.find((a: any) => a.id === obj.id)) return p;
          return { ...p, adjuntos: [...p.adjuntos, obj] };
        });
        pending--;
      };
      reader.readAsDataURL(f);
    });
    event.target.value = '';
  }

  function verDetalleOrden(ordenId: string) {
    setOrdenDetalleOrdenId(ordenId);
  }

  function restablecerDatos() {
    showConfirm({
      title: 'Restablecer datos',
      body: 'Se borrarán todos los cambios guardados y se cargarán los datos iniciales. Esta acción no se puede deshacer.',
      confirmLabel: 'Restablecer',
      confirmCls: 'bg-red-600 hover:bg-red-700 text-white',
      icon: 'rotate-ccw', iconCls: 'bg-red-100',
      onConfirm: async () => {
        await deleteDoc(LS_KEY);
        await deleteDoc(LS_KEY_OIDS);
        location.reload();
      },
    });
  }

  function abrirModalActividades(areaIdx: number) {
    setActividadesModalAreaIdx(areaIdx);
  }

  function confirmarAgregarActividades(areaIdx: number, actividadesSeleccionadas: any[]) {
    setAreasActivas(prev => (prev || []).map((a: any, i: number) => {
      if (i !== areaIdx) return a;
      const nuevas = actividadesSeleccionadas
        .map((actividadReal: any) => {
          if (a.actividades.some((act: any) => act.nombre === actividadReal.nombre)) return null;
          return { ...JSON.parse(JSON.stringify(actividadReal)), selectedOptions: [] };
        })
        .filter(Boolean);
      return { ...a, actividades: [...a.actividades, ...nuevas] };
    }));
    setActividadesModalAreaIdx(null);
  }

  if (dbLoading) return null;

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-gray-50 text-gray-900 font-sans">
      {onLogout && (
        <GestorSidebar
          screen={screen}
          onGoTo={goTo}
          onLogout={() => setIsLogoutModalOpen(true)}
          incidenciasPendientes={incidenciasPendientes}
        />
      )}

      <div className="flex flex-col flex-1 min-w-0 h-screen md:h-auto overflow-y-auto md:overflow-visible">
        <Topbar
          screen={screen}
          clienteActivo={clienteActivo}
          pedidoActivo={pedidoActivo}
          onGoTo={goTo}
          onRestablecerDatos={restablecerDatos}
        />

        <div className="flex-1 py-8 px-8 max-w-6xl w-full mx-auto">
          {screen === 'clientes' && (
            <ClientesScreen
              clientes={clientes}
              onVerPedidos={verPedidos}
              onCrearPedidoDesdeCliente={crearPedidoDesdeCliente}
            />
          )}
          {screen === 'pedidos' && (
            <PedidosScreen
              clienteActivo={clienteActivo}
              onGoTo={goTo}
              onCrearPedidoNuevo={() => crearPedidoNuevo()}
              onVerDetallePedido={verDetallePedido}
              onReutilizarConSeleccion={confirmarReutilizarConSeleccion}
            />
          )}
          {screen === 'detalle-pedido' && (
            <DetallePedidoScreen
              pedidoActivo={pedidoActivo}
              clienteActivo={clienteActivo}
              onGoTo={goTo}
              onVerDetalleOrden={verDetalleOrden}
              onIniciarNuevaOrden={iniciarNuevaOrden}
              onAbrirModalKit={abrirModalKit}
              onAbrirModalOrdenesKit={abrirModalOrdenesKit}
              onCrearOrdenParaKit={crearOrdenParaKit}
              onEliminarKit={eliminarKit}
              onQuitarOrdenDeKit={quitarOrdenDeKit}
              onEliminarPedidoActivo={eliminarPedidoActivo}
              onConfirmarPedido={confirmarPedido}
              onGuardarFechaLimite={guardarFechaLimite}
              onHandleAdjuntosPedido={handleAdjuntosPedido}
              onQuitarAdjunto={quitarAdjunto}
              onEliminarOrden={eliminarOrden}
              onCancelarOrden={cancelarOrden}
              onRestaurarOrden={restaurarOrden}
              onCancelarKit={cancelarKit}
              onRestaurarKit={restaurarKit}
            />
          )}
          {screen === 'incidencias' && (
            <IncidenciasGestorScreen incidencias={incidencias} />
          )}
          {screen === 'nueva-orden' && (
            <NuevaOrdenScreen
              pedidoActivo={pedidoActivo}
              kitDestino={kitDestino}
              esReutilizado={esReutilizado}
              tipoDiseno={tipoDiseno}
              setTipoDiseno={setTipoDiseno}
              prendasSeleccionadas={prendasSeleccionadas}
              setPrendasSeleccionadas={setPrendasSeleccionadas}
              clothesData={clothesData}
              setClothesData={setClothesData}
              adjuntosData={adjuntosData}
              areasActivas={areasActivas}
              setAreasActivas={setAreasActivas}
              areasSecuencia={areasSecuencia}
              setAreasSecuencia={setAreasSecuencia}
              substepActual={substepActual}
              maxSubstep={maxSubstep}
              generoSeleccionado={generoSeleccionado}
              setGeneroSeleccionado={setGeneroSeleccionado}
              disciplina={disciplina}
              setDisciplina={setDisciplina}
              categoria={categoria}
              setCategoria={setCategoria}
              tipoSolicitud={tipoSolicitud}
              setTipoSolicitud={setTipoSolicitud}
              observaciones={observaciones}
              setObservaciones={setObservaciones}
              snapshotOriginal={snapshotOriginal}
              onSalirNuevaOrden={salirNuevaOrden}
              onConfirmarOrden={confirmarOrden}
              onAbrirModalActividades={abrirModalActividades}
              onHandleAdjuntos={handleAdjuntos}
              onQuitarAdjunto={quitarAdjunto}
              onGoSubstep={goSubstep}
              onGoSubstepNav={goSubstepNav}
              onShowAlert={showAlert}
            />
          )}
        </div>

        {/* Modals */}
        {confirmModal && (
          <ConfirmModal data={confirmModal} onClose={() => setConfirmModal(null)} />
        )}
        <OrdenDetalleModal
          visible={!!ordenDetalleOrdenId}
          ordenId={ordenDetalleOrdenId}
          pedidoActivo={pedidoActivo}
          onClose={() => setOrdenDetalleOrdenId(null)}
          onQuitarAdjunto={quitarAdjunto}
        />
        <ActividadesModal
          visible={actividadesModalAreaIdx !== null}
          areaIdx={actividadesModalAreaIdx}
          areasActivas={areasActivas}
          onClose={() => setActividadesModalAreaIdx(null)}
          onConfirmar={confirmarAgregarActividades}
        />
        <KitModal
          visible={kitModalVisible}
          onClose={() => setKitModalVisible(false)}
          onConfirm={confirmarNuevoKit}
        />
        <KitOrdenesModal
          visible={!!kitOrdenesModalKitId}
          kitId={kitOrdenesModalKitId}
          pedidoActivo={pedidoActivo}
          onClose={() => setKitOrdenesModalKitId(null)}
          onConfirmar={confirmarAgregarOrdenesKit}
        />
      </div>

      {/* MODAL LOGOUT */}
      <LogoutModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={() => onLogout?.()}
      />
    </div>
  );
}