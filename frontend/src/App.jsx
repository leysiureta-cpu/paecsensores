import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Sidebar from './components/Sidebar.jsx'
import Header from './components/Header.jsx'
import Loading from './components/Loading.jsx'

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const Historial = lazy(() => import('./pages/Historial.jsx'))
const Estadisticas = lazy(() => import('./pages/Estadisticas.jsx'))
const Alertas = lazy(() => import('./pages/Alertas.jsx'))

const pages = [
  { path: '/monitoreo', title: 'Monitoreo', description: 'Estado actual de la maqueta hidráulica.' },
  { path: '/historial', title: 'Historial', description: 'Consulta las lecturas registradas por sensor.' },
  { path: '/estadisticas', title: 'Estadísticas', description: 'Resumen estadístico de las mediciones.' },
  { path: '/alertas', title: 'Alertas', description: 'Estado de los rangos de operación.' },
]

function ApplicationLayout() {
  const { pathname } = useLocation()
  const currentPage = pages.find((page) => page.path === pathname) ?? pages[0]

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-main">
        <Header title={currentPage.title} description={currentPage.description} />
        <main className="page-content">
          <Suspense fallback={<Loading label="Abriendo módulo..." />}>
            <Routes>
              <Route path="/monitoreo" element={<Dashboard />} />
              <Route path="/historial" element={<Historial />} />
              <Route path="/estadisticas" element={<Estadisticas />} />
              <Route path="/alertas" element={<Alertas />} />
              <Route path="*" element={<Navigate to="/monitoreo" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ApplicationLayout />
    </BrowserRouter>
  )
}
