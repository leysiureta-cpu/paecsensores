import api from './api.js'

export async function getApiStatus(signal) {
  const { data } = await api.get('/estado', { signal })
  return data
}

export async function getLatestMeasurements(signal) {
  const { data } = await api.get('/mediciones/ultima', { signal })
  return data
}

export async function getHistory(params, signal) {
  const { data } = await api.get('/mediciones', { params, signal })
  return data
}

export async function getStatistics(params, signal) {
  const { data } = await api.get('/mediciones/estadisticas', { params, signal })
  return data
}

export async function getChartData(params, signal) {
  const { data } = await api.get('/mediciones/graficas', { params, signal })
  return data
}

export async function getAlertData(signal) {
  const { data } = await api.get('/alertas', { signal })
  return data
}

export async function updateAlertRange(sensorId, range) {
  const { data } = await api.put(`/sensores/${sensorId}/rango-alerta`, range)
  return data
}
