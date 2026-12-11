import StatusBadge from './StatusBadge.jsx'

export default function MetricCard({
  title,
  value,
  unit,
  icon: Icon,
  tone,
  measurement,
}) {
  const hasMeasurement = measurement !== null && measurement !== undefined
  const isTestMeasurement = measurement?.es_prueba === true
  const status = isTestMeasurement ? 'pending' : hasMeasurement ? 'connected' : 'noData'
  const statusLabel = isTestMeasurement ? 'Prueba' : hasMeasurement ? 'Actual' : 'Sin lectura'
  const footerLabel = isTestMeasurement
    ? 'Lectura de prueba'
    : hasMeasurement
      ? 'Última lectura'
      : 'Esperando medición'

  return (
    <article className={`metric-card tone-${tone}`}>
      <div className="metric-card-top">
        <div className="metric-icon">
          <Icon size={21} strokeWidth={1.9} />
        </div>
        <StatusBadge status={status}>
          {statusLabel}
        </StatusBadge>
      </div>
      <div className="metric-title">{title}</div>
      <div className="metric-value-row">
        <span className="metric-value">{hasMeasurement ? value : '—'}</span>
        <span className="metric-unit">{unit || '—'}</span>
      </div>
      <div className="metric-footer">
        <span>{footerLabel}</span>
        <time dateTime={measurement?.fecha_medicion}>
          {measurement ? new Date(measurement.fecha_medicion).toLocaleString('es', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          }) : '—'}
        </time>
      </div>
    </article>
  )
}
