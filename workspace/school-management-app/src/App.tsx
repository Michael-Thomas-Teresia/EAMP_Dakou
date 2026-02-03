import { useState } from 'react'
import { AppProvider } from './context/AppContext'
import { Navigation } from './components/Navigation'
import { StudentManagement } from './components/StudentManagement'
import { ScoreManagement } from './components/ScoreManagement'
import { ReportCardGeneration } from './components/ReportCardGeneration'
import { DataExport } from './components/DataExport'
import { About } from './components/About'
import type { TabType } from './components/Navigation'

function App() {
  const [activeTab, setActiveTab] = useState<TabType>('students')

  const renderContent = () => {
    switch (activeTab) {
      case 'students':
        return <StudentManagement />
      case 'scores':
        return <ScoreManagement />
      case 'reportCards':
        return <ReportCardGeneration />
      case 'export':
        return <DataExport />
      case 'about':
        return <About />
      default:
        return <StudentManagement />
    }
  }

  return (
    <AppProvider>
      <div className="min-h-screen bg-gray-100">
        <Navigation activeTab={activeTab} onTabChange={setActiveTab} />
        {renderContent()}
      </div>
    </AppProvider>
  )
}

export default App
