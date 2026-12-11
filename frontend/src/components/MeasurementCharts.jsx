import { useState } from 'react'
import { BarChart3, CalendarRange } from 'lucide-react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import EmptyState from './EmptyState.jsx'
import ErrorMessage from './ErrorMessage.jsx'
import Loading from './Loading.jsx'
import useApiQuery from '../hooks/useApiQuery.js'
import { getChartData } from '../services/medicionesService.js'

const series = [
  { tipo: 'temperatura', nombre: 'Temperatura del agua', color: '#168ca0' },
  { tipo: 'nivel', nombre: 'Nivel del agua', color: '#168ca0' },
  { tipo: 'flujo', nombre: 'Flujo del agua', color: '#168ca0' },
  { tipo: 'voltaje', nombre: 'Voltaje generado', color: '#168ca0' },
]

const testSeriesColor = '#cf792b'

const periods = [
  { value: '24h', label: 'Últimas 24 horas', milliseconds: 24 * 60 * 60 * 1000 },
  { value: '7d', label: 'Últimos 7 días', milliseconds: 7 * 24 * 60 * 60 * 1000 },
  { value: '30d', label: 'Últimos 30 días', milliseconds: 30 * 24 * 60 * 60 * 1000 },
]

function formatValue(value) {
  return Number(value).toLocaleString('es', { maximumFractionDigits: 4 })
}

function formatDateTime(value) {
  return new Date(value).toLocaleString('es', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function formatAxisDateTime(value) {
  return new Date(value).toLocaleString('es', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function MeasurementTooltip({ active, payload, label, chartName, unit }) {
  if (!active || !payload?.length) {
    return null
  }

  const point = payload.find((item) => item.value !== null && item.value !== undefined)

  if (!point) {
    return null
  }

  const isTest = point.payload.es_prueba

  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-date">{formatDateTime(label)}</p>
      <p className="chart-tooltip-reading">
        <span
          className={`chart-tooltip-marker${isTest ? ' is-test' : ''}`}
          aria-hidden="true"
        />
        <span className="chart-tooltip-variable">{chartName}</span>
      </p>
      <p className="chart-tooltip-value">
        {formatValue(point.value)} {unit}
      </p>
      <span className={`chart-tooltip-kind${isTest ? ' is-test' : ''}`}>
        {isTest ? 'Medición de prueba' : 'Medición real'}
      </span>
    </div>
  )
}

function makePresetRange(period) {
  const end = new Date()
  const start = new Date(end.getTime() - period.milliseconds)

  return {
    fecha_inicio: start.toISOString(),
    fecha_fin: end.toISOString(),
  }
}

function makeCustomRange(from, to) {
  const start = new Date(`${from}T00:00:00`)
  const end = new Date(`${to}T23:59:59.999`)

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { error: 'Selecciona ambas fechas para consultar el periodo personalizado.' }
  }

  if (start > end) {
    return { error: 'La fecha final debe ser igual o posterior a la inicial.' }
  }

  return {
    fecha_inicio: start.toISOString(),
    fecha_fin: end.toISOString(),
  }
}

function makeRange(filters) {
  if (filters.period === 'custom') {
    return makeCustomRange(filters.from, filters.to)
  }

  return makePresetRange(periods.find((period) => period.value === filters.period))
}

function MeasurementChart({ chart, filters, refreshKey }) {
  const paramsKey = JSON.stringify(filters)
  const query = useApiQuery(
    `chart-${chart.tipo}-${paramsKey}`,
    (signal) => {
      const dateRange = makeRange(filters)

      if (dateRange.error) {
        throw new Error(dateRange.error)
      }

      return getChartData({
        ...dateRange,
        tipo: chart.tipo,
        incluir_pruebas: filters.includeTests,
        per_page: 500,
      }, signal)
    },
    0,
    refreshKey,
  )

  const rows = (query.data?.data ?? [])
    .filter((point) => point.tipo === chart.tipo)
    .slice()
    .sort((left, right) => (
      new Date(left.fecha_medicion).getTime() - new Date(right.fecha_medicion).getTime()
    ))
    .map((point) => ({
      ...point,
      timestamp: new Date(point.fecha_medicion).getTime(),
      valorNormal: point.es_prueba ? null : Number(point.valor),
      valorPrueba: point.es_prueba ? Number(point.valor) : null,
    }))
  const unit = query.data?.sensor?.unidad ?? rows[0]?.unidad ?? ''
  const hasNormalMeasurements = rows.some((point) => point.valorNormal !== null)
  const hasTestMeasurements = rows.some((point) => point.valorPrueba !== null)

  return (
    <article className="panel chart-panel">
      <div className="panel-heading chart-card-heading">
        <div className="panel-title-group">
          <span className="panel-icon icon-water"><BarChart3 size={18} /></span>
          <div>
            <h3>{chart.nombre}</h3>
            <p>
              Unidad: {unit || '—'}
              {query.updatedAt ? ` · Consultado ${formatDateTime(query.updatedAt)}` : ''}
            </p>
          </div>
        </div>
      </div>

      {query.isLoading && !query.data ? (
        <Loading label={`Cargando ${chart.nombre.toLocaleLowerCase('es')}...`} />
      ) : !query.data && query.error ? (
        <ErrorMessage message={query.error} onRetry={query.refresh} />
      ) : (
        <>
          {query.error && <ErrorMessage message={query.error} onRetry={query.refresh} />}
          {rows.length === 0 ? (
            <EmptyState
              compact
              title="Sin datos para graficar"
              message="No hay mediciones en el periodo consultado."
            />
          ) : (
            <>
              <div className="chart-area">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={rows} margin={{ top: 10, right: 12, left: 8, bottom: 12 }}>
                    <CartesianGrid stroke="#e8eef4" strokeDasharray="4 5" vertical={false} />
                    <XAxis
                      dataKey="timestamp"
                      type="number"
                      scale="time"
                      domain={['dataMin', 'dataMax']}
                      tickCount={5}
                      tickFormatter={formatAxisDateTime}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={28}
                      tick={{ fill: '#8291a3', fontSize: 10 }}
                      label={{ value: 'Fecha y hora', position: 'insideBottom', offset: -5, fill: '#8291a3', fontSize: 10 }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      width={55}
                      tick={{ fill: '#8291a3', fontSize: 10 }}
                      label={{
                        value: unit ? `Valor (${unit})` : 'Valor',
                        angle: -90,
                        position: 'insideLeft',
                        fill: '#8291a3',
                        fontSize: 10,
                      }}
                    />
                    <Tooltip
                      content={<MeasurementTooltip chartName={chart.nombre} unit={unit} />}
                      cursor={{ stroke: '#b7c8d5', strokeDasharray: '4 4' }}
                      allowEscapeViewBox={{ x: true, y: true }}
                    />
                    {hasNormalMeasurements && (
                      <Line
                        type="monotone"
                        dataKey="valorNormal"
                        name="Medición real"
                        stroke={chart.color}
                        strokeWidth={2.2}
                        dot={{ r: 1.5, fill: chart.color, strokeWidth: 0 }}
                        activeDot={{ r: 4, stroke: '#fff', strokeWidth: 1.5 }}
                        connectNulls
                      />
                    )}
                    {hasTestMeasurements && (
                      <Line
                        type="monotone"
                        dataKey="valorPrueba"
                        name="Medición de prueba"
                        stroke={testSeriesColor}
                        strokeWidth={2}
                        strokeDasharray="5 4"
                        dot={{ r: 1.5, fill: testSeriesColor, strokeWidth: 0 }}
                        activeDot={{ r: 4, stroke: '#fff', strokeWidth: 1.5 }}
                        connectNulls
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="chart-legend" aria-label="Leyenda de mediciones">
                {hasNormalMeasurements && (
                  <span className="chart-legend-item">
                    <span className="chart-legend-line is-real" aria-hidden="true" />
                    Medición real
                  </span>
                )}
                {hasTestMeasurements && (
                  <span className="chart-legend-item">
                    <span className="chart-legend-line is-test" aria-hidden="true" />
                    Medición de prueba
                  </span>
                )}
              </div>
            </>
          )}
        </>
      )}
    </article>
  )
}

export default function MeasurementCharts({ refreshKey }) {
  const [period, setPeriod] = useState('24h')
  const [customDates, setCustomDates] = useState({ from: '', to: '' })
  const [includeTests, setIncludeTests] = useState(false)
  const [filters, setFilters] = useState({
    period: '24h',
    from: '',
    to: '',
    includeTests: false,
  })
  const [queryVersion, setQueryVersion] = useState(0)
  const [filterError, setFilterError] = useState('')

  function applyFilters(event) {
    event.preventDefault()

    const dateRange = period === 'custom'
      ? makeCustomRange(customDates.from, customDates.to)
      : makePresetRange(periods.find((option) => option.value === period))

    if (dateRange.error) {
      setFilterError(dateRange.error)
      return
    }

    setFilterError('')
    setFilters({ period, from: customDates.from, to: customDates.to, includeTests })
    setQueryVersion((version) => version + 1)
  }

  return (
    <section className="charts-section page-stack" aria-label="Gráficas históricas">
      <div className="panel chart-filters">
        <div className="table-heading">
          <div>
            <h2>Gráficas históricas</h2>
            <p>Series independientes consultadas desde la API Laravel.</p>
          </div>
        </div>
        <form className="filter-form chart-filter-form" onSubmit={applyFilters}>
          <label className="field">
            <span>Periodo</span>
            <select value={period} onChange={(event) => setPeriod(event.target.value)}>
              {periods.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
              <option value="custom">Periodo personalizado</option>
            </select>
          </label>
          {period === 'custom' && (
            <>
              <label className="field">
                <span>Desde</span>
                <input
                  type="date"
                  required
                  value={customDates.from}
                  onChange={(event) => setCustomDates({ ...customDates, from: event.target.value })}
                />
              </label>
              <label className="field">
                <span>Hasta</span>
                <input
                  type="date"
                  required
                  value={customDates.to}
                  onChange={(event) => setCustomDates({ ...customDates, to: event.target.value })}
                />
              </label>
            </>
          )}
          <label className="checkbox-field chart-test-filter">
            <input
              type="checkbox"
              checked={includeTests}
              onChange={(event) => setIncludeTests(event.target.checked)}
            />
            Incluir mediciones de prueba
          </label>
          <button className="button button-primary filter-submit" type="submit">
            <CalendarRange size={16} />
            Consultar periodo
          </button>
        </form>
        {filterError && <p className="form-feedback error" role="alert">{filterError}</p>}
      </div>

      <div className="charts-grid">
        {series.map((chart) => (
          <MeasurementChart
            key={chart.tipo}
            chart={chart}
            filters={filters}
            refreshKey={`${refreshKey}-${queryVersion}`}
          />
        ))}
      </div>
    </section>
  )
}
