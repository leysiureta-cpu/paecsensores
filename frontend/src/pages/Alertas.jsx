import { useState } from 'react'
import { BellRing, CircleHelp, Droplets, Gauge, Thermometer, Zap } from 'lucide-react'
import EmptyState from '../components/EmptyState.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'
import Loading from '../components/Loading.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import useApiQuery from '../hooks/useApiQuery.js'
import { getApiErrorMessage } from '../services/api.js'
import { getAlertData, updateAlertRange } from '../services/medicionesService.js'

const icons = {
  temperatura: Thermometer,
  nivel: Gauge,
  flujo: Droplets,
  voltaje: Zap,
}

const states = {
  normal: { status: 'connected', label: 'Dentro del rango' },
  cercana_al_limite: { status: 'warning', label: 'Cerca del límite' },
  fuera_de_rango: { status: 'disconnected', label: 'Fuera de rango' },
  rangos_pendientes: { status: 'pending', label: 'Rangos pendientes de configuración' },
  rango_inactivo: { status: 'pending', label: 'Rango inactivo' },
  sin_lectura: { status: 'noData', label: 'Sin lectura' },
  medicion_de_prueba: { status: 'pending', label: 'Medición de prueba (no evaluada)' },
}

function rangeToDraft(range) {
  return {
    valor_minimo: range?.valor_minimo ?? '',
    valor_maximo: range?.valor_maximo ?? '',
    margen_advertencia: range?.margen_advertencia ?? '',
    activo: range?.activo ?? true,
  }
}

function formatValue(value) {
  return Number(value).toLocaleString('es', { maximumFractionDigits: 4 })
}

function formatRange(range, unit) {
  if (!range) return 'Sin configurar'
  if (!range.activo) return 'Inactivo'
  if (range.valor_minimo === null || range.valor_maximo === null) {
    return 'Configuración incompleta'
  }

  const minimum = formatValue(range.valor_minimo)
  const maximum = formatValue(range.valor_maximo)
  const margin = range.margen_advertencia === null
    ? ''
    : ` · margen ${formatValue(range.margen_advertencia)} ${unit}`

  return `${minimum} – ${maximum} ${unit}${margin}`
}

function formatCurrent(measurement, unit) {
  if (!measurement) return 'Sin lectura'

  const timestamp = new Date(measurement.fecha_medicion).toLocaleString('es', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  const testLabel = measurement.es_prueba ? ' · Prueba' : ''

  return `${formatValue(measurement.valor)} ${unit} · ${timestamp}${testLabel}`
}

export default function Alertas() {
  const alerts = useApiQuery('alert-readings', getAlertData, 5000)
  const [selectedSensorId, setSelectedSensorId] = useState('')
  const [rangeDraft, setRangeDraft] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveMessage, setSaveMessage] = useState('')
  const entries = alerts.data?.data ?? []
  const activeSensorId = selectedSensorId || String(entries[0]?.sensor.id ?? '')
  const selectedEntry = entries.find((entry) => String(entry.sensor.id) === activeSensorId)
  const draft = rangeDraft ?? rangeToDraft(selectedEntry?.rango_alerta)

  if (alerts.isLoading && !alerts.data) {
    return <Loading label="Consultando sensores y rangos..." />
  }

  if (alerts.error && !alerts.data) {
    return <ErrorMessage message={alerts.error} onRetry={alerts.refresh} />
  }

  function selectSensor(event) {
    const sensorId = event.target.value
    const entry = entries.find((item) => String(item.sensor.id) === sensorId)
    setSelectedSensorId(sensorId)
    setRangeDraft(rangeToDraft(entry?.rango_alerta))
    setSaveError('')
    setSaveMessage('')
  }

  async function saveRange(event) {
    event.preventDefault()
    setIsSaving(true)
    setSaveError('')
    setSaveMessage('')

    try {
      const result = await updateAlertRange(Number(activeSensorId), {
        ...draft,
        valor_minimo: draft.valor_minimo,
        valor_maximo: draft.valor_maximo,
        margen_advertencia: draft.margen_advertencia === '' ? null : draft.margen_advertencia,
      })
      setSaveMessage(result.message)
      setRangeDraft(null)
      alerts.refresh()
    } catch (error) {
      const validationMessage = Object.values(error.response?.data?.errors ?? {}).flat()[0]
      setSaveError(validationMessage ?? getApiErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="page-stack">
      <section className="alert-intro panel">
        <div className="alert-intro-icon"><BellRing size={22} /></div>
        <div>
          <h2>Alertas visuales</h2>
          <p>
            Lecturas, rangos y estados provienen de Laravel y MySQL. Las mediciones de prueba se identifican y no se evalúan.
          </p>
        </div>
        <StatusBadge status="connected">Actualización cada 5 s</StatusBadge>
      </section>

      {alerts.error && <ErrorMessage message={alerts.error} onRetry={alerts.refresh} />}

      <section className="panel range-config-panel">
        <div className="table-heading">
          <div>
            <h2>Configurar límites de referencia</h2>
            <p>Introduce solo límites confirmados por el equipo; no se proponen valores físicos.</p>
          </div>
        </div>

        {entries.length === 0 ? (
          <EmptyState
            compact
            title="Sin sensores configurados"
            message="No hay sensores activos para asociar un rango."
          />
        ) : (
          <form className="range-config-form" onSubmit={saveRange}>
            <label className="field">
              <span>Variable</span>
              <select value={activeSensorId} onChange={selectSensor}>
                {entries.map((entry) => (
                  <option key={entry.sensor.id} value={entry.sensor.id}>{entry.sensor.nombre}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Mínimo permitido</span>
              <input
                type="number"
                step="0.0001"
                required
                value={draft.valor_minimo}
                onChange={(event) => setRangeDraft({ ...draft, valor_minimo: event.target.value })}
              />
            </label>
            <label className="field">
              <span>Máximo permitido</span>
              <input
                type="number"
                step="0.0001"
                required
                value={draft.valor_maximo}
                onChange={(event) => setRangeDraft({ ...draft, valor_maximo: event.target.value })}
              />
            </label>
            <label className="field">
              <span>Margen de advertencia (opcional)</span>
              <input
                type="number"
                min="0"
                step="0.0001"
                value={draft.margen_advertencia}
                onChange={(event) => setRangeDraft({ ...draft, margen_advertencia: event.target.value })}
              />
            </label>
            <label className="checkbox-field range-active-field">
              <input
                type="checkbox"
                checked={draft.activo}
                onChange={(event) => setRangeDraft({ ...draft, activo: event.target.checked })}
              />
              Rango activo
            </label>
            <button className="button button-primary filter-submit" type="submit" disabled={isSaving}>
              {isSaving ? 'Guardando...' : 'Guardar rango'}
            </button>
          </form>
        )}
        {saveError && <ErrorMessage message={saveError} />}
        {saveMessage && <p className="form-feedback success" role="status">{saveMessage}</p>}
      </section>

      <section className="panel alert-list-panel">
        <div className="table-heading">
          <div>
            <h2>Estado por variable</h2>
            <p>La advertencia amarilla usa el margen configurado. Las pruebas no generan alertas.</p>
          </div>
        </div>

        {entries.length === 0 ? (
          <EmptyState
            compact
            title="Sin sensores para evaluar"
            message="La API no devolvió sensores activos desde MySQL."
          />
        ) : (
          <div className="alert-variable-list">
            {entries.map((entry) => {
              const Icon = icons[entry.sensor.tipo] ?? CircleHelp
              const unit = entry.sensor.unidad.simbolo
              const state = states[entry.estado] ?? states.rangos_pendientes

              return (
                <article className="alert-variable-row" key={entry.sensor.codigo}>
                  <div className="alert-variable-name">
                    <span className="alert-variable-icon"><Icon size={18} /></span>
                    <div>
                      <strong>{entry.sensor.nombre}</strong>
                      <span>{entry.sensor.tipo}</span>
                    </div>
                  </div>
                  <div className="alert-current-value">
                    <span>Valor detectado y fecha</span>
                    <strong>{formatCurrent(entry.medicion, unit)}</strong>
                  </div>
                  <div className="alert-range-value">
                    <span>Rango de referencia</span>
                    <strong>{formatRange(entry.rango_alerta, unit)}</strong>
                  </div>
                  <StatusBadge status={state.status}>{state.label}</StatusBadge>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
