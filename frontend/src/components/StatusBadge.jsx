import { CircleCheck, CircleHelp, CircleX, LoaderCircle, TriangleAlert } from 'lucide-react'

const variants = {
  connected: { label: 'Conectada', icon: CircleCheck, className: 'success' },
  disconnected: { label: 'Sin conexión', icon: CircleX, className: 'danger' },
  warning: { label: 'Advertencia', icon: TriangleAlert, className: 'warning' },
  pending: { label: 'Pendiente', icon: CircleHelp, className: 'neutral' },
  loading: { label: 'Verificando', icon: LoaderCircle, className: 'loading' },
  noData: { label: 'Sin lecturas', icon: CircleHelp, className: 'neutral' },
}

export default function StatusBadge({ status = 'pending', children }) {
  const variant = variants[status] ?? variants.pending
  const Icon = variant.icon

  return (
    <span className={`status-badge ${variant.className}`}>
      <Icon size={15} className={status === 'loading' ? 'spin' : ''} />
      {children ?? variant.label}
    </span>
  )
}
