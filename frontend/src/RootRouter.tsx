import { Routes, Route, useLocation } from 'react-router-dom'
import LandingPage from './LandingPage'
import App from './App'

export default function RootRouter() {
    const location = useLocation()

    return (
        <Routes>
            {/* Landing page routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/terms" element={<LandingPage />} />
            <Route path="/privacy" element={<LandingPage />} />

            {/* App routes - everything under /app */}
            <Route path="/app/*" element={<App />} />
        </Routes>
    )
}