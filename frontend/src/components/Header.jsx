import { Activity } from 'lucide-react'

export default function Header({ title, description }) {
  return (
    <header className="topbar">
      <div>
        <div className="breadcrumb">PAEC <span>/</span> Sistema de monitoreo</div>
        <h1 className="page-title">{title}</h1>
        <p className="page-description">{description}</p>
      </div>
      <div className="topbar-date">
        <Activity size={17} />
        <span>Microgeneración hidráulica</span>
      </div>
    </header>
  )
}
