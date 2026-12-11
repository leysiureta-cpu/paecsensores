import { Database, SearchX } from 'lucide-react'

export default function EmptyState({
  title = 'Sin mediciones',
  message = 'Cuando la API reciba lecturas, aparecerán aquí.',
  compact = false,
}) {
  const Icon = compact ? SearchX : Database

  return (
    <div className={`empty-state${compact ? ' compact' : ''}`}>
      <div className="empty-icon"><Icon size={22} /></div>
      <strong>{title}</strong>
      <p>{message}</p>
    </div>
  )
}
