import { LogOut } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'

export function Sidebar({ title, subtitle, menuItems, user, onLogout }) {
  const location = useLocation()

  return (
    <aside className="w-64 bg-sidebar border-r border-sidebar-border h-screen flex flex-col flex-shrink-0 sticky top-0">
      <div className="p-6 border-b border-sidebar-border">
        <h1 className="text-sidebar-foreground font-bold text-lg">{title}</h1>
        <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
      </div>

      <nav className="flex-1 p-4 overflow-y-auto">
        <ul className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon
            // Marca como activo si la ruta coincide exactamente, o si es una sub-ruta hija
            const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path)) || (item.id === 'pedidos' && location.pathname === '/actividades')

            return (
              <li key={item.id}>
                <Link
                  to={item.path}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                      : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5" />
                    <span className="font-medium">{item.label}</span>
                  </div>
                  
                  {/* Badge numérico para notificaciones (ej. Incidencias pendientes) */}
                  {item.badge > 0 && (
                    <span className="bg-destructive text-destructive-foreground text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                      {item.badge}
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="p-4 border-t border-sidebar-border space-y-3">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary border border-primary/20 flex items-center justify-center text-sm font-bold uppercase">
            {user?.initials || 'U'}
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-sm text-sidebar-foreground font-semibold truncate">{user?.role || 'Usuario'}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.name || ''}</p>
          </div>
        </div>
        <button
          onClick={onLogout}
          title="Cerrar sesión"
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-sidebar-foreground hover:bg-destructive hover:text-destructive-foreground font-medium"
        >
          <LogOut className="w-5 h-5" />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </aside>
  )
}