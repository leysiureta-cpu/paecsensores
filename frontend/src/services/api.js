import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    Accept: 'application/json',
  },
  timeout: 10000,
})

export function getApiErrorMessage(error) {
  if (axios.isAxiosError(error)) {
    if (error.response?.data?.message) {
      return error.response.data.message
    }

    if (error.code === 'ECONNABORTED') {
      return 'La API tardó demasiado en responder. Intenta nuevamente.'
    }

    if (!error.response) {
      return 'No se pudo conectar con la API. Comprueba que Laravel esté en ejecución.'
    }
  }

  return 'Ocurrió un error inesperado al consultar los datos.'
}

export default api
