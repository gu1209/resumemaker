import { useEffect } from 'react'
import { useResumeStore } from './store/resume-store'
import { Sidebar } from './components/layout/Sidebar'
import { EditorPanel } from './components/layout/EditorPanel'
import { PreviewPanel } from './components/layout/PreviewPanel'
import { ExportModal } from './components/export/ExportModal'
import { AIAssistant } from './components/ai/AIAssistant'
import { AIConfigModal } from './components/ai/AIConfigModal'
import { GripVertical, Plus, Bot, FileDown, Minus, Square, X } from 'lucide-react'

export default function App() {
  const { resume, loadFromDisk, loadAIConfig, showExportModal, showAIConfigModal, showAIAssistant } = useResumeStore()

  useEffect(() => {
    loadFromDisk()
    loadAIConfig()
  }, [])

  if (!resume) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-50">
        <div className="text-center">
          <div className="text-4xl mb-4">📄</div>
          <p className="text-gray-500">加载中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Custom Title Bar */}
      <TitleBar />

      <div className="flex flex-1 overflow-hidden">
        {/* Left: Sidebar */}
        <Sidebar />

        {/* Center: Editor */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <EditorPanel />
        </div>

        {/* Right: Preview */}
        <PreviewPanel />
      </div>

      {/* Modals */}
      {showExportModal && <ExportModal />}
      {showAIConfigModal && <AIConfigModal />}
      {showAIAssistant && <AIAssistant />}
    </div>
  )
}

function TitleBar() {
  const { windowMinimize, windowMaximize, windowClose, resume, isSaving, saveResume, createNewResume, toggleExportModal, toggleAIConfigModal, toggleAIAssistant } = useResumeStore()

  return (
    <div
      className="flex items-center justify-between px-4 py-2 bg-white border-b border-gray-200 select-none"
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
    >
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-gray-700">简历编辑器</span>
        {resume && (
          <span className="text-xs text-gray-400">
            {resume.name} {isSaving ? '(保存中...)' : ''}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1 no-drag">
        <button
          onClick={() => createNewResume()}
          className="p-1.5 rounded hover:bg-gray-100 text-gray-500"
          title="新建简历"
        >
          <Plus size={16} />
        </button>
        <button
          onClick={() => saveResume()}
          className="p-1.5 rounded hover:bg-gray-100 text-gray-500"
          title="保存"
        >
          <FileDown size={16} />
        </button>
        <button
          onClick={() => toggleExportModal()}
          className="p-1.5 rounded hover:bg-gray-100 text-gray-500"
          title="导出"
        >
          <Square size={16} />
        </button>
        <button
          onClick={() => toggleAIConfigModal()}
          className="p-1.5 rounded hover:bg-gray-100 text-gray-500"
          title="AI 配置"
        >
          <Bot size={16} />
        </button>
        <button
          onClick={() => toggleAIAssistant()}
          className="p-1.5 rounded hover:bg-gray-100 text-gray-500"
          title="AI 助手"
        >
          <GripVertical size={16} />
        </button>
        <div className="w-px h-4 bg-gray-200 mx-1" />
        <button
          onClick={windowMinimize}
          className="p-1.5 rounded hover:bg-gray-100 text-gray-500"
        >
          <Minus size={14} />
        </button>
        <button
          onClick={windowMaximize}
          className="p-1.5 rounded hover:bg-gray-100 text-gray-500"
        >
          <Square size={12} />
        </button>
        <button
          onClick={windowClose}
          className="p-1.5 rounded hover:bg-red-100 hover:text-red-500 text-gray-500"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  )
}
