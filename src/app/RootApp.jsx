import { useState, useEffect, useRef } from 'react'
import OrderManager from './OrderManager'
import { Login } from '../auth/Login'
import { AdminApp } from '../admin/AdminApp'
import CPManagerEmployee from '../employee/Empleado'
import { getDoc, setDoc } from './storage'
import { db } from './db'

async function syncGestorToEmpleado() {
  try {
    const clientes = await getDoc('cpmanager_clientes', [])
    const existing = await getDoc('cp_v5_pedidos', [])

    const completedMap = {}
    existing.forEach(p => {
      ;(p.ordenes || []).forEach(o => {
        const m = {}
        ;(o.actividades || []).forEach(a => { m[`${a.area}::${a.nombre}`] = a.completada })
        completedMap[o.id] = m
      })
    })

    const nuevos = []
    clientes.forEach(c => {
      ;(c.pedidos || []).forEach(ped => {
        if (!ped.confirmado) return

        const mappedOrdenes = []
        let allActividades = []

        ;(ped.ordenes || []).forEach(orden => {
          const areas = orden.config?.areas || []
          const actMap = completedMap[orden.id] || {}
          const actividades = areas.flatMap(a =>
            (a.actividades || []).map(act => ({
              area: a.area,
              nombre: act.actividad,
              tipo: (act.tags || []).map(t => t.opcion).join(', '),
              completada: actMap[`${a.area}::${act.actividad}`] ?? false,
            }))
          )

          allActividades.push(...actividades)

          const kit = (ped.kits || []).find(k => (k.ordenIds || []).includes(orden.id))

          mappedOrdenes.push({
            id: orden.id,
            nombre: orden.tipoSolicitud || orden.code || orden.id,
            prendas: (orden.clothes || []).map(cl => `${cl.name || ''} x${cl.qty ?? cl.conf?.tot ?? 1}`),
            estado: orden.status || 'Pendiente',
            actividades,
            kitId: kit ? kit.id : undefined,
            kitNombre: kit ? kit.nombre : undefined,
          })
        })

        const done = allActividades.filter(a => a.completada).length
        const progreso = allActividades.length ? Math.round((done / allActividades.length) * 100) : 0
        const primeraOrden = (ped.ordenes || [])[0]

        nuevos.push({
          id: ped.id,
          equipo: c.nombre,
          disciplina: (ped.ordenes || []).map(o => o.disciplina).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ') || primeraOrden?.disciplina || '',
          entrega: ped.fechaLimite || '',
          prioridad: ped.prioridad || false,
          progreso,
          ordenes: mappedOrdenes,
        })
      })
    })

    if (JSON.stringify(nuevos) !== JSON.stringify(existing)) {
      await setDoc('cp_v5_pedidos', nuevos)
    }
  } catch (e) { console.warn('syncGestorToEmpleado', e) }
}

async function syncEmpleadoToGestor() {
  try {
    const pedidos = await getDoc('cp_v5_pedidos', [])
    const clientes = await getDoc('cpmanager_clientes', [])

    const progressMap = {}
    pedidos.forEach(p => {
      ;(p.ordenes || []).forEach(o => {
        const total = (o.actividades || []).length
        const done = (o.actividades || []).filter(a => a.completada).length
        progressMap[o.id] = { total, done }
      })
    })

    let changed = false
    const updated = clientes.map(c => ({
      ...c,
      pedidos: (c.pedidos || []).map(ped => ({
        ...ped,
        ordenes: (ped.ordenes || []).map(orden => {
          const p = progressMap[orden.id]
          if (!p || p.total === 0) return orden
          const newStatus = p.done === p.total ? 'Completado' : p.done > 0 ? 'En proceso' : orden.status
          if (newStatus === orden.status) return orden
          changed = true
          return { ...orden, status: newStatus }
        }),
      })),
    }))

    if (changed) await setDoc('cpmanager_clientes', updated)
  } catch (e) { console.warn('syncEmpleadoToGestor', e) }
}

const AREA_COLORS = {
  'Corte': '#eab308',
  'Costura': '#10b981',
  'Sublimación': '#ec4899',
  'Control de Calidad': '#6b7280',
  'Empaque y Envío': '#3b82f6',
  'Bordado': '#8b5cf6',
}

const initialAreas = [
  { id: 1, nombre: 'Corte', descripcion: 'Corte de telas y materiales según patrones', estado: 'activa' },
  { id: 2, nombre: 'Costura', descripcion: 'Confección y ensamble de prendas deportivas', estado: 'activa' },
  { id: 3, nombre: 'Sublimación', descripcion: 'Impresión de diseños por transferencia de calor', estado: 'activa' },
  { id: 4, nombre: 'Control de Calidad', descripcion: 'Inspección y validación de prendas terminadas', estado: 'activa' },
  { id: 5, nombre: 'Empaque y Envío', descripcion: 'Preparación y despacho de pedidos al cliente', estado: 'activa' },
  { id: 6, nombre: 'Bordado', descripcion: 'Aplicación de bordados y acabados especiales', estado: 'activa' },
  { id: 7, nombre: 'Gestion de Ordenes', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
  { id: 8, nombre: 'Area 8', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
  { id: 9, nombre: 'Area 9', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
  { id: 10, nombre: 'Area 10', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
  { id: 11, nombre: 'Area 11', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
  { id: 12, nombre: 'Area 13', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
  { id: 13, nombre: 'Area 14', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
  { id: 14, nombre: 'Area 15', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
  { id: 15, nombre: 'Area 16', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
  { id: 16, nombre: 'Area 17', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
  { id: 17, nombre: 'Area 18', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
  { id: 18, nombre: 'Area 19', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
  { id: 19, nombre: 'Area 22', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
  { id: 20, nombre: 'Area 23', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
  { id: 21, nombre: 'Area 24', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
  { id: 22, nombre: 'Area 25', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
  { id: 23, nombre: 'Area 26', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
  { id: 24, nombre: 'Area 27', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
  { id: 25, nombre: 'Area 28', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
  { id: 26, nombre: 'Area 29', descripcion: 'Gestión y seguimiento de órdenes de producción', estado: 'activa' },
]

// 1. Agregamos las contraseñas por defecto correspondientes a cada usuario inicial
const initialUsuarios = [
  { id: 1, nombre: 'Área Corte', email: 'corte@uniformespro.com', areaId: 1, estado: 'activo', password: '123456', fechaCreacion: '2025-01-15' },
  { id: 2, nombre: 'Área Costura', email: 'costura@uniformespro.com', areaId: 2, estado: 'activo', password: '123456', fechaCreacion: '2025-01-15' },
  { id: 3, nombre: 'Área Sublimación', email: 'sublimacion@uniformespro.com', areaId: 3, estado: 'activo', password: '123456', fechaCreacion: '2025-02-01' },
  { id: 4, nombre: 'Área Control de Calidad', email: 'calidad@uniformespro.com', areaId: 4, estado: 'activo', password: '123456', fechaCreacion: '2025-02-10' },
  { id: 5, nombre: 'Área Empaque', email: 'empaque@uniformespro.com', areaId: 5, estado: 'activo', password: '123456', fechaCreacion: '2025-03-05' },
  { id: 6, nombre: 'Área Bordado', email: 'bordado@uniformespro.com', areaId: 6, estado: 'inactivo', password: '123456', fechaCreacion: '2025-03-10' },
  { id: 7, nombre: 'Área Gestión de Órdenes', email: 'ordenes@uniformespro.com', areaId: 7, estado: 'activo', password: '12345b', fechaCreacion: '2025-03-15' },
]

function syncAreaStatus(nextUsuarios, nextAreas) {
  return nextAreas.map(a => ({
    ...a,
    estado: nextUsuarios.some(u => u.areaId === a.id && u.estado === 'activo') ? 'activa' : 'inactiva',
  }))
}

function GestorView({ onLogout }) {
  return <OrderManager onLogout={onLogout} />;
}

function EmpleadoView({ onLogout, area }) {
  return (
    <div style={{ height: '100vh', overflow: 'hidden' }}>
      <CPManagerEmployee area={area} onLogout={onLogout} />
    </div>
  )
}

export default function RootApp() {
  const [role, setRole] = useState(null)
  const [currentArea, setCurrentArea] = useState('Sublimación')
  const [areas, setAreas] = useState(initialAreas)
  const [usuarios, setUsuarios] = useState(initialUsuarios)
  const syncingRef = useRef(false)

  // 2. EFECTO: Cargar usuarios desde PouchDB al inicializar la app
  useEffect(() => {
    async function cargarUsuarios() {
      const guardados = await getDoc('cp_usuarios', null)
      if (guardados && guardados.length > 0) {
        setUsuarios(guardados)
      }
    }
    cargarUsuarios().catch(console.warn)
  }, [])

  // 2. EFECTO: Guardar usuarios en PouchDB automáticamente cada vez que cambien
  useEffect(() => {
    async function guardarUsuarios() {
      if (usuarios && usuarios.length > 0) {
        await setDoc('cp_usuarios', usuarios)
      }
    }
    guardarUsuarios().catch(console.warn)
  }, [usuarios])

  useEffect(() => {
    async function syncAreas() {
      const existing = await getDoc('cp_areas', [])
      const mapped = areas.map(a => {
        const prev = existing.find(e => e.nombre === a.nombre)
        return {
          id: 'a' + a.id,
          nombre: a.nombre,
          color: AREA_COLORS[a.nombre] || '#6b7280',
          estado: a.estado || 'activa',
          actividades: prev?.actividades || [],
        }
      })
      await setDoc('cp_areas', mapped)
    }
    syncAreas().catch(console.warn)
  }, [areas])

  useEffect(() => {
    if (!role) return
    const feed = db.changes({ live: true, since: 'now', include_docs: false })
      .on('change', async (change) => {
        if (syncingRef.current) return
        syncingRef.current = true
        try {
          if (change.id === 'cpmanager_clientes') await syncGestorToEmpleado()
          else if (change.id === 'cp_v5_pedidos') await syncEmpleadoToGestor()
        } finally {
          syncingRef.current = false
        }
      })
    return () => feed.cancel()
  }, [role])

  function handleSetUsuarios(updater) {
    setUsuarios(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      setAreas(prevAreas => syncAreaStatus(next, prevAreas))
      return next
    })
  }

  async function handleLogin(newRole, area) {
    await syncGestorToEmpleado()
    if (area) setCurrentArea(area)
    setRole(newRole)
  }

  async function handleLogout() {
    if (role === 'empleado') await syncEmpleadoToGestor()
    setRole(null)
  }

  // 3. Modificado: Pasamos las listas dinámicas de usuarios y áreas al Login
  if (role === null) return <Login onLogin={handleLogin} usuarios={usuarios} areas={areas} />
  if (role === 'empleado') return <EmpleadoView onLogout={handleLogout} area={currentArea} />
  if (role === 'gestor') return <GestorView onLogout={handleLogout} />

  return (
    <AdminApp
      onLogout={handleLogout}
      areas={areas}
      setAreas={setAreas}
      usuarios={usuarios}
      setUsuarios={handleSetUsuarios}
    />
  )
}