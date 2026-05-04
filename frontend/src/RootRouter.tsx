import { Routes, Route, useLocation } from 'react-router-dom'
import LandingPage from './LandingPage'
import App from './App'
import PrivacyPage from './components/PrivacyPage'
import TermsPage from './components/TermsPage'
import SupportPage from './components/SupportPage'

export default function RootRouter() {
    const location = useLocation()

    return (
        <Routes>
            {/* Landing page */}
            <Route path="/" element={<LandingPage />} />

            {/* Legal & support pages */}
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/support" element={<SupportPage />} />

            {/* App routes - everything under /app */}
            <Route path="/app/*" element={<App />} />
        </Routes>
    )
}