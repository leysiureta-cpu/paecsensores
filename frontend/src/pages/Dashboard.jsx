import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowUpRight,
  Droplets,
  Gauge,
  RefreshCw,
  Thermometer,
  Zap,
} from 'lucide-react'
import ErrorMessage from '../components/ErrorMessage.jsx'
import Loading from '../components/Loading.jsx'
import MetricCard from '../components/MetricCard.jsx'
import MeasurementCharts from '../components/MeasurementCharts.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import useApiQuery from '../hooks/useApiQuery.js'
import {
  getAlertData,
  getApiStatus,
  getLatestMeasurements,
  getStatistics,
} from '../services/medicionesService.js'

const metrics = [
  { tipo: 'temperatura', label: 'Temperatura del agua', icon: Thermometer, tone: 'coral' },
  { tipo: 'nivel', label: 'Nivel del agua', icon: Gauge, tone: 'blue' },
  { tipo: 'flujo', label: 'Flujo del agua', icon: Droplets, tone: 'turquoise' },
  { tipo: 'voltaje', label: 'Voltaje generado', icon: Zap, tone: 'amber' },
]

function formatValue(value) {
  return Number(value).toLocaleString('es', { maximumFractionDigits: 4 })
}

function formatTime(value) {
  return new Date(value).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })
}

function getAlertSummary(alerts) {
  if (alerts.length === 0) {
    return {
      status: 'pending',
      label: 'Sin sensores',
      message: 'No hay sensores activos para evaluar.',
    }
  }

  const outside = alerts.filter((entry) => entry.estado === 'fuera_de_rango').length
  const near = alerts.filter((entry) => entry.estado === 'cercana_al_limite').length
  const pending = alerts.filter((entry) => (
    ['rangos_pendientes', 'rango_inactivo', 'sin_lectura', 'medicion_de_prueba'].includes(entry.estado)
  )).length

  if (outside > 0) {
    return {
      status: 'disconnected',
      label: `${outside} fuera de rango`,
      message: 'Hay mediciones que exceden los límites configurados.',
    }
  }

  if (near > 0) {
    return {
      status: 'warning',
      label: `${near} cerca del límite`,
      message: 'Hay mediciones dentro del margen de advertencia.',
    }
  }

  if (pending > 0) {
    return {
      status: 'pending',
      label: 'Revisión pendiente',
      message: `${pending} sensor(es) sin rango evaluable o sin lectura real.`,
    }
  }

  return {
    status: 'connected',
    label: 'Normal',
    message: 'Todas las lecturas están dentro de sus rangos configurados.',
  }
}

export default function Dashboard() {
  const overview = useApiQuery(
    'dashboard-overview',
    async (signal) => {
      const [status, latest, statistics, alerts] = await Promise.all([
        getApiStatus(signal),
        getLatestMeasurements(signal),
        getStatistics({}, signal),
        getAlertData(signal),
      ])

      return {
        status,
        readings: latest.data ?? [],
        sensors: statistics.data ?? [],
        alerts: alerts.data ?? [],
        emptyMessage: latest.message,
      }
    },
    5000,
  )

  if (overview.isLoading && !overview.data) {
    return <Loading label="Conectando con la API de monitoreo..." />
  }

  if (overview.error && !overview.data) {
    return <ErrorMessage message={overview.error} onRetry={overview.refresh} />
  }

  const readings = overview.data?.readings ?? []
  const statistics = overview.data?.sensors ?? []
  const alertSummary = getAlertSummary(overview.data?.alerts ?? [])
  const isConnected = !overview.error && overview.data?.status?.status === 'ok'

  return (
    <div className="page-stack">
      {overview.error && <ErrorMessage message={overview.error} onRetry={overview.refresh} />}

      <section className="dashboard-toolbar">
        <div>
          <div className="eyebrow"><Activity size={14} /> VISTA GENERAL</div>
          <h2>Resumen de sensores</h2>
          <p>Lecturas recibidas desde la maqueta de microgeneración.</p>
        </div>
        <div className="dashboard-toolbar-actions">
          <StatusBadge status={isConnected ? 'connected' : 'disconnected'}>
            {isConnected ? 'API conectada' : 'API sin conexión'}
          </StatusBadge>
          <button className="button button-outline" type="button" onClick={overview.refresh}>
            <RefreshCw size={16} />
            Actualizar
          </button>
        </div>
      </section>

      <section className="metric-grid" aria-label="Lecturas actuales">
        {metrics.map((metric) => {
          const reading = readings.find((item) => item.sensor?.tipo === metric.tipo)?.medicion
          const sensor = statistics.find((item) => item.sensor?.tipo === metric.tipo)?.sensor
          const unit = sensor?.unidad ?? '—'

          return (
            <MetricCard
              key={metric.tipo}
              {...metric}
              unit={unit}
              measurement={reading}
              value={reading ? formatValue(reading.valor) : '—'}
            />
          )
        })}
      </section>

      <section className="dashboard-meta-grid">
        <article className="panel connection-panel">
          <div className="panel-heading">
            <div className="panel-title-group">
              <span className="panel-icon icon-water"><Activity size={18} /></span>
              <div>
                <h3>Conexión del sistema</h3>
                <p>Estado del servicio Laravel</p>
              </div>
            </div>
            <StatusBadge status={isConnected ? 'connected' : 'disconnected'}>
              {isConnected ? 'En línea' : 'Desconectada'}
            </StatusBadge>
          </div>
          <div className="connection-details">
            <div>
              <span className="detail-label">Última actualización</span>
              <strong>{overview.updatedAt ? formatTime(overview.updatedAt) : '—'}</strong>
            </div>
            <div>
              <span className="detail-label">Sensores configurados</span>
              <strong>{statistics.length}</strong>
            </div>
            <div>
              <span className="detail-label">API</span>
              <strong>{overview.data?.status?.database === 'connected' ? 'MySQL conectado' : 'No disponible'}</strong>
            </div>
          </div>
        </article>

        <article className="panel alert-summary-panel">
          <div className="panel-heading">
            <div className="panel-title-group">
              <span className="panel-icon icon-warning"><Activity size={18} /></span>
              <div>
                <h3>Resumen de alertas</h3>
                <p>Supervisión de límites de operación</p>
              </div>
            </div>
            <StatusBadge status={alertSummary.status}>{alertSummary.label}</StatusBadge>
          </div>
          <p className="alert-summary-copy">
            {alertSummary.message}
          </p>
          <Link className="text-link" to="/alertas">
            Revisar estado <ArrowUpRight size={15} />
          </Link>
        </article>
      </section>

      <MeasurementCharts refreshKey={overview.updatedAt?.getTime() ?? 0} />
    </div>
  )
}
