import { Activity, BellRing, ChartNoAxesCombined, Droplets, History } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const navigation = [
  { to: '/monitoreo', label: 'Monitoreo', icon: Activity },
  { to: '/historial', label: 'Historial', icon: History },
  { to: '/estadisticas', label: 'Estadísticas', icon: ChartNoAxesCombined },
  { to: '/alertas', label: 'Alertas', icon: BellRing },
]

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          <Droplets size={23} strokeWidth={2.2} />
        </div>
        <div className="brand-copy">
          <span className="brand-name">PAEC</span>
          <span className="brand-caption">MONITOREO HIDRÁULICO</span>
        </div>
      </div>

      <div className="sidebar-section-label">PLANTA</div>
      <nav className="sidebar-navigation" aria-label="Navegación principal">
        {navigation.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <Icon size={19} strokeWidth={1.9} />
            <span>{label}</span>
            {label === 'Monitoreo' && <span className="nav-indicator" aria-hidden="true" />}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="sidebar-watermark">
          <Droplets size={16} />
          <span>Microgeneración hidráulica</span>
        </div>
        <span className="sidebar-version">PAEC · Sistema local</span>
      </div>
    </aside>
  )
}
