import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import { Sidebar } from './Sidebar'
import { Dashboard } from './views/Dashboard'
import { Usuarios } from './views/Usuarios'
import { Areas } from './views/Areas'
import { Actividades } from './views/Actividades'
import { Clientes } from './views/Clientes'
import { TiposPrendas } from './views/TiposPrendas.jsx'
import { Incidencias } from './views/Incidencias'
import { LayoutDashboard, Users, Building2, Activity, UserCircle, Shirt, FileText } from 'lucide-react'
import LogoutModal from '../components/modals/LogoutModal';
import { getDoc, setDoc } from '../app/storage'


export function AdminApp({ onLogout, areas, setAreas, usuarios, setUsuarios }) {
  const [incidencias, setIncidencias] = useState([])
  const loadedRef = useRef(false)

  useEffect(() => {
    getDoc('cp_v5_incidencias', [])
      .then((saved) => {
        if (saved && Array.isArray(saved)) setIncidencias(saved)
      })
      .catch(console.warn)
      .finally(() => { loadedRef.current = true })
  }, [])

  useEffect(() => {
    if (!loadedRef.current) return
    setDoc('cp_v5_incidencias', incidencias).catch(console.warn)
  }, [incidencias])

  const incidenciasPendientes = incidencias.filter(i => !i.estado || i.estado === 'pendiente').length
  
  
  // 1. Configuramos los botones/rutas del administrador
  const adminMenuItems = [
    { id: 'dashboard', label: 'Inicio', icon: LayoutDashboard, path: '/' },
    { id: 'usuarios', label: 'Usuarios', icon: Users, path: '/usuarios' },
    { id: 'areas', label: 'Áreas', icon: Building2, path: '/areas' },
    { id: 'actividades', label: 'Actividades', icon: Activity, path: '/actividades' },
    { id: 'clientes', label: 'Clientes', icon: UserCircle, path: '/clientes' },
    { id: 'tipos-prendas', label: 'Tipos de Prendas', icon: Shirt, path: '/tipos-prendas' },
    { id: 'incidencias', label: 'Incidencias', icon: FileText, path: '/incidencias', badge: incidenciasPendientes },
  ]

  // 2. Datos del usuario administrador
  const adminUser = {
    initials: 'A',
    role: 'Administrador',
    name: 'admin@uniformespro.com'
  }

  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);


  return (
    <Router>
      <div className="flex h-screen bg-background flex-col md:flex-row">
        <Sidebar 
          title="UniformesPro" 
          subtitle="Sistema de Gestión" 
          menuItems={adminMenuItems} 
          user={adminUser} 
          onLogout={() => setIsLogoutModalOpen(true)} 
        />
        <main className="flex-1 overflow-y-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/usuarios" element={<Usuarios areas={areas} usuarios={usuarios} setUsuarios={setUsuarios} />} />
            <Route path="/areas" element={<Areas areas={areas} setAreas={setAreas} />} />
            <Route path="/actividades" element={<Actividades />} />
            <Route path="/clientes" element={<Clientes />} />
            <Route path="/tipos-prendas" element={<TiposPrendas />} />
            <Route path="/incidencias" element={<Incidencias incidencias={incidencias} setIncidencias={setIncidencias} />} />
          </Routes>
        </main>
      </div>
      <LogoutModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={() => {
          window.history.replaceState(null, '', '/');
          // 2. Ejecutamos tu función original que limpia el estado de autenticación
          onLogout?.();
        }}
      />
    </Router>
  )
}