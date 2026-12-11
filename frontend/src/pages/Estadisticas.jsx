import { useState } from 'react'
import { BarChart3, CalendarRange, Hash, TrendingDown, TrendingUp } from 'lucide-react'
import EmptyState from '../components/EmptyState.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'
import Loading from '../components/Loading.jsx'
import useApiQuery from '../hooks/useApiQuery.js'
import { getStatistics } from '../services/medicionesService.js'

function formatMetric(value, unit) {
  if (value === null || value === undefined) return '—'
  return `${Number(value).toLocaleString('es', { maximumFractionDigits: 4 })} ${unit}`
}

export default function Estadisticas() {
  const [draft, setDraft] = useState({ fecha_inicio: '', fecha_fin: '' })
  const [filters, setFilters] = useState({})
  const paramsKey = JSON.stringify(filters)
  const statistics = useApiQuery(
    `statistics-${paramsKey}`,
    (signal) => getStatistics(filters, signal),
  )

  function applyFilters(event) {
    event.preventDefault()
    const params = {}
    if (draft.fecha_inicio) params.fecha_inicio = draft.fecha_inicio
    if (draft.fecha_fin) params.fecha_fin = draft.fecha_fin
    setFilters(params)
  }

  if (statistics.isLoading && !statistics.data) {
    return <Loading label="Calculando estadísticas..." />
  }

  if (statistics.error && !statistics.data) {
    return <ErrorMessage message={statistics.error} onRetry={statistics.refresh} />
  }

  return (
    <div className="page-stack">
      <section className="panel filter-panel">
        <form className="filter-form stats-filter-form" onSubmit={applyFilters}>
          <label className="field">
            <span>Fecha inicial</span>
            <input
              type="date"
              value={draft.fecha_inicio}
              onChange={(event) => setDraft({ ...draft, fecha_inicio: event.target.value })}
            />
          </label>
          <label className="field">
            <span>Fecha final</span>
            <input
              type="date"
              value={draft.fecha_fin}
              onChange={(event) => setDraft({ ...draft, fecha_fin: event.target.value })}
            />
          </label>
          <button className="button button-primary" type="submit">
            <CalendarRange size={16} />
            Consultar periodo
          </button>
        </form>
      </section>

      {statistics.error && <ErrorMessage message={statistics.error} onRetry={statistics.refresh} />}

      <section className="stats-grid">
        {(statistics.data?.data ?? []).map((entry) => (
          <article className="panel stats-card" key={entry.sensor.codigo}>
            <div className="stats-card-heading">
              <div>
                <span className="eyebrow">{entry.sensor.tipo}</span>
                <h2>{entry.sensor.nombre}</h2>
              </div>
              <span className="stats-unit">{entry.sensor.unidad}</span>
            </div>
            <div className="stats-values">
              <div className="stat-item">
                <span><TrendingDown size={15} /> Mínimo</span>
                <strong>{formatMetric(entry.minimo, entry.sensor.unidad)}</strong>
              </div>
              <div className="stat-item">
                <span><TrendingUp size={15} /> Máximo</span>
                <strong>{formatMetric(entry.maximo, entry.sensor.unidad)}</strong>
              </div>
              <div className="stat-item">
                <span><BarChart3 size={15} /> Promedio</span>
                <strong>{formatMetric(entry.promedio, entry.sensor.unidad)}</strong>
              </div>
              <div className="stat-item">
                <span><Hash size={15} /> Mediciones</span>
                <strong>{entry.total}</strong>
              </div>
            </div>
            {entry.total === 0 && (
              <div className="stats-empty-note">Sin registros para el periodo seleccionado.</div>
            )}
          </article>
        ))}
      </section>

      {!statistics.error && statistics.data?.data?.length === 0 && (
        <EmptyState
          title="No hay sensores disponibles"
          message="La API no devolvió datos de sensores para mostrar."
        />
      )}
    </div>
  )
}
