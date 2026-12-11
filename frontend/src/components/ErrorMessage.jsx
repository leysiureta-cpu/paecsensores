import { AlertTriangle, RotateCw } from 'lucide-react'

export default function ErrorMessage({ message, onRetry }) {
  return (
    <div className="error-message" role="alert">
      <div className="error-icon"><AlertTriangle size={19} /></div>
      <div className="error-copy">
        <strong>No se pudieron cargar los datos</strong>
        <span>{message}</span>
      </div>
      {onRetry && (
        <button className="button button-outline error-retry" type="button" onClick={onRetry}>
          <RotateCw size={15} />
          Reintentar
        </button>
      )}
    </div>
  )
}
