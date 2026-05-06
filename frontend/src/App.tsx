import { Routes, Route } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import UploadPage from './pages/UploadPage'
import RFPDetail from './pages/RFPDetail'
import BoilerplatePage from './pages/BoilerplatePage'

export default function App() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto p-6">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/rfp/:id" element={<RFPDetail />} />
            <Route path="/boilerplate" element={<BoilerplatePage />} />
          </Routes>
        </div>
      </main>
    </div>
  )
}
