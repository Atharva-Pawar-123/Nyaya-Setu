import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import SearchPage from './pages/Search'
import UploadPage from './pages/Upload'
import ChatPage from './pages/Chat'
import LibraryPage from './pages/Library'
import AnalyticsPage from './pages/Analytics'

function App() {
  return (
    <Router>
      <div className="relative z-10">
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
        </Routes>

        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: '#1a1935',
              color: '#e8e6ff',
              border: '1px solid #2d2b52',
              borderRadius: '12px',
              fontSize: '14px',
            },
            success: {
              iconTheme: { primary: '#f59e0b', secondary: '#0a0918' },
            },
            error: {
              iconTheme: { primary: '#ef4444', secondary: '#0a0918' },
            },
          }}
        />
      </div>
    </Router>
  )
}

export default App
