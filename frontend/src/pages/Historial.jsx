import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Filter, Search } from 'lucide-react'
import EmptyState from '../components/EmptyState.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'
import Loading from '../components/Loading.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import useApiQuery from '../hooks/useApiQuery.js'
import { getHistory } from '../services/medicionesService.js'

const variableTypes = [
  { value: 'temperatura', label: 'Temperatura' },
  { value: 'nivel', label: 'Nivel' },
  { value: 'flujo', label: 'Flujo' },
  { value: 'voltaje', label: 'Voltaje' },
]

const columns = [
  { key: 'temperatura', label: 'Temperatura' },
  { key: 'nivel', label: 'Nivel' },
  { key: 'flujo', label: 'Flujo' },
  { key: 'voltaje', label: 'Voltaje' },
]

function makeRows(records) {
  const groups = new Map()

  for (const record of [...records].sort((left, right) => left.id - right.id)) {
    const timestamp = record.fecha_medicion

    if (!groups.has(timestamp)) {
      groups.set(timestamp, {
        timestamp,
        variables: Object.fromEntries(columns.map(({ key }) => [key, []])),
      })
    }

    const group = groups.get(timestamp)
    group.variables[record.sensor.tipo]?.push(record)
  }

  return [...groups.values()].flatMap((group) => {
    const rowsInBatch = Math.max(
      1,
      ...Object.values(group.variables).map((measurements) => measurements.length),
    )

    return Array.from({ length: rowsInBatch }, (_, index) => ({
      id: `${group.timestamp}-${index}`,
      timestamp: group.timestamp,
      variables: Object.fromEntries(
        columns.map(({ key }) => [key, group.variables[key][index] ?? null]),
      ),
      isTest: Object.values(group.variables).some((measurements) => measurements[index]?.es_prueba),
    }))
  }).sort((left, right) => new Date(right.timestamp) - new Date(left.timestamp))
}

function formatValue(record) {
  if (!record) return '—'
  return `${Number(record.valor).toLocaleString('es', { maximumFractionDigits: 4 })} ${record.sensor.unidad.simbolo}`
}

export default function Historial() {
  const [draft, setDraft] = useState({
    fecha_inicio: '',
    fecha_fin: '',
    tipo: '',
    incluir_pruebas: false,
    busqueda: '',
  })
  const [filters, setFilters] = useState({ page: 1, per_page: 20 })
  const paramsKey = JSON.stringify(filters)
  const history = useApiQuery(
    `history-${paramsKey}`,
    (signal) => getHistory(filters, signal),
  )

  const rows = useMemo(() => makeRows(history.data?.data ?? []), [history.data])
  const visibleRows = useMemo(() => {
    const term = draft.busqueda.trim().toLocaleLowerCase('es')
    if (!term) return rows
    return rows.filter((row) => {
      const date = new Date(row.timestamp).toLocaleString('es').toLocaleLowerCase('es')
      const values = Object.values(row.variables)
        .map((record) => record ? `${record.sensor.nombre} ${record.valor}` : '')
        .join(' ')
        .toLocaleLowerCase('es')
      return `${date} ${values}`.includes(term)
    })
  }, [draft.busqueda, rows])

  function applyFilters(event) {
    event.preventDefault()
    const params = {
      page: 1,
      per_page: 20,
      incluir_pruebas: draft.incluir_pruebas,
    }

    if (draft.fecha_inicio) params.fecha_inicio = draft.fecha_inicio
    if (draft.fecha_fin) params.fecha_fin = draft.fecha_fin
    if (draft.tipo) params.tipo = draft.tipo

    setFilters(params)
  }

  function changePage(page) {
    setFilters((current) => ({ ...current, page }))
  }

  if (history.isLoading && !history.data) {
    return <Loading label="Consultando historial..." />
  }

  if (history.error && !history.data) {
    return <ErrorMessage message={history.error} onRetry={history.refresh} />
  }

  return (
    <div className="page-stack">
      <section className="panel filter-panel">
        <form className="filter-form" onSubmit={applyFilters}>
          <label className="field">
            <span>Desde</span>
            <input
              type="date"
              value={draft.fecha_inicio}
              onChange={(event) => setDraft({ ...draft, fecha_inicio: event.target.value })}
            />
          </label>
          <label className="field">
            <span>Hasta</span>
            <input
              type="date"
              value={draft.fecha_fin}
              onChange={(event) => setDraft({ ...draft, fecha_fin: event.target.value })}
            />
          </label>
          <label className="field">
            <span>Variable</span>
            <select
              value={draft.tipo}
              onChange={(event) => setDraft({ ...draft, tipo: event.target.value })}
            >
              <option value="">Todas las variables</option>
              {variableTypes.map((variable) => (
                <option key={variable.value} value={variable.value}>{variable.label}</option>
              ))}
            </select>
          </label>
          <label className="field search-field">
            <span>Buscar en resultados</span>
            <span className="input-icon">
              <Search size={16} />
              <input
                type="search"
                placeholder="Fecha, sensor o valor"
                value={draft.busqueda}
                onChange={(event) => setDraft({ ...draft, busqueda: event.target.value })}
              />
            </span>
          </label>
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={draft.incluir_pruebas}
              onChange={(event) => setDraft({ ...draft, incluir_pruebas: event.target.checked })}
            />
            Incluir pruebas
          </label>
          <button className="button button-primary filter-submit" type="submit">
            <Filter size={16} />
            Aplicar filtros
          </button>
        </form>
      </section>

      {history.error && <ErrorMessage message={history.error} onRetry={history.refresh} />}

      <section className="panel table-panel">
        <div className="table-heading">
          <div>
            <h2>Registro de mediciones</h2>
            <p>
              {history.data?.meta?.total ?? 0} lecturas encontradas
              {history.isLoading ? ' · actualizando' : ''}
            </p>
          </div>
          <StatusBadge status={history.data?.meta?.total ? 'connected' : 'noData'}>
            {history.data?.meta?.total ? 'Datos disponibles' : 'Sin registros'}
          </StatusBadge>
        </div>

        {history.isLoading && !history.data ? (
          <Loading label="Cargando lecturas..." />
        ) : visibleRows.length === 0 ? (
          <EmptyState
            compact
            title={history.data?.data?.length ? 'Sin coincidencias' : 'No hay mediciones'}
            message={history.data?.data?.length
              ? 'Prueba con otros términos o filtros.'
              : 'El historial aparecerá cuando la API reciba mediciones.'}
          />
        ) : (
          <>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Fecha y hora</th>
                    {columns.map((column) => <th key={column.key}>{column.label}</th>)}
                    <th>Tipo de lectura</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((row) => (
                    <tr key={row.id}>
                      <td className="table-date">
                        <strong>{new Date(row.timestamp).toLocaleDateString('es')}</strong>
                        <span>{new Date(row.timestamp).toLocaleTimeString('es')}</span>
                      </td>
                      {columns.map((column) => (
                        <td key={column.key} className={row.variables[column.key] ? 'table-reading' : 'muted-value'}>
                          {formatValue(row.variables[column.key])}
                        </td>
                      ))}
                      <td>
                        {row.isTest
                          ? <StatusBadge status="pending">Prueba</StatusBadge>
                          : <StatusBadge status="connected">Real</StatusBadge>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <span>
                Página {history.data?.meta?.current_page ?? 1} de {history.data?.meta?.last_page ?? 1}
              </span>
              <div className="pagination-actions">
                <button
                  className="icon-button"
                  type="button"
                  aria-label="Página anterior"
                  disabled={!history.data?.links?.prev}
                  onClick={() => changePage(Math.max(1, filters.page - 1))}
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  className="icon-button"
                  type="button"
                  aria-label="Página siguiente"
                  disabled={!history.data?.links?.next}
                  onClick={() => changePage(filters.page + 1)}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
