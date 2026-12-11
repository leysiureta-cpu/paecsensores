import { useEffect, useRef, useState } from 'react'
import { getApiErrorMessage } from '../services/api.js'

export default function useApiQuery(key, loader, refreshInterval = 0, refreshKey = null) {
  const loaderRef = useRef(loader)
  const [requestNumber, setRequestNumber] = useState(0)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [updatedAt, setUpdatedAt] = useState(null)
  const loadedKey = useRef(null)

  useEffect(() => {
    loaderRef.current = loader
  }, [loader])

  useEffect(() => {
    let active = true
    let timer
    let controller
    const isNewQuery = loadedKey.current !== key

    if (isNewQuery) {
      setData(null)
      setError(null)
      setUpdatedAt(null)
      setIsLoading(true)
    }

    const run = async () => {
      controller = new AbortController()

      try {
        const result = await loaderRef.current(controller.signal)

        if (active) {
          setData(result)
          setError(null)
          setUpdatedAt(new Date())
          loadedKey.current = key
        }
      } catch (requestError) {
        if (active && requestError.name !== 'CanceledError') {
          setError(getApiErrorMessage(requestError))
        }
      } finally {
        if (active) {
          setIsLoading(false)

          if (refreshInterval > 0) {
            timer = window.setTimeout(run, refreshInterval)
          }
        }
      }
    }

    const startTimer = window.setTimeout(run, 0)

    return () => {
      active = false
      window.clearTimeout(startTimer)
      window.clearTimeout(timer)
      controller?.abort()
    }
  }, [key, refreshInterval, refreshKey, requestNumber])

  return {
    data,
    error,
    isLoading,
    updatedAt,
    refresh: () => setRequestNumber((number) => number + 1),
  }
}
