import React from 'react';

export default function EmpleadoSidebar({
  currentView,
  setCurrentView,
  incidenciasPendientesTotales,
  area,
  areaInitials,
  areaColor,
  onLogoutClick
}) {
  
  // Arreglo de "rutas" o vistas para el menú, al estilo del AdminSidebar
  const menuItems = [
    { id: 'pedidos', label: 'Mis Tareas', icon: 'ti ti-clipboard-list' },
    { id: 'incidencias', label: 'Incidencias', icon: 'ti ti-alert-triangle', badge: incidenciasPendientesTotales }
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <div style={{ fontSize: '15px', fontWeight: 700, color: '#185FA5' }}>PRODUCCIÓN</div>
        <div style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>Módulo Operario</div>
      </div>
      
      <nav className="sidebar-nav">
        {menuItems.map(item => {
          // Si la vista actual es 'actividades', el tab de 'pedidos' debe seguir marcado como activo
          const isActive = currentView === item.id || (item.id === 'pedidos' && currentView === 'actividades');
          
          return (
            <div
              key={item.id}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setCurrentView(item.id)}
            >
              <i className={item.icon} style={{ fontSize: '16px' }}></i> {item.label}
              {item.badge > 0 && <span className="nav-badge">{item.badge}</span>}
            </div>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className="user-avatar" style={{ background: areaColor + '22', color: areaColor, border: `1.5px solid ${areaColor}55` }}>
            {areaInitials}
          </div>
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)' }}>Empleado</div>
            <div style={{ fontSize: '11px', color: 'var(--color-text-secondary)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{area}</div>
          </div>
        </div>
        <button className="logout-btn" onClick={onLogoutClick}>
          <i className="ti ti-logout"></i> Cerrar sesión
        </button>
      </div>
    </aside>
  );
}