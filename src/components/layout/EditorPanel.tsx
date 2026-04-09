import { useResumeStore } from '@/store/resume-store'
import { HeaderEditor } from '@/components/editor/HeaderEditor'
import { EducationEditor } from '@/components/editor/EducationEditor'
import { ExperienceEditor } from '@/components/editor/ExperienceEditor'
import { SkillsEditor } from '@/components/editor/SkillsEditor'
import { CustomFieldsEditor } from '@/components/editor/CustomFieldsEditor'
import { StyleEditor } from '@/components/editor/StyleEditor'

export function EditorPanel() {
  const { resume, activeSectionId, editorTab, setEditorTab } = useResumeStore()
  const version = resume?.versions.find(v => v.id === resume.activeVersionId) || resume?.versions[0]
  const activeSection = version?.sections.find(s => s.id === activeSectionId)

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-gray-50">
      {/* Tab bar */}
      <div className="flex border-b border-gray-200 bg-white px-4 pt-2 flex-shrink-0">
        <button
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            editorTab === 'content'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
          onClick={() => setEditorTab('content')}
        >
          内容编辑
        </button>
        <button
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            editorTab === 'style'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
          onClick={() => setEditorTab('style')}
        >
          样式设置
        </button>
      </div>

      {/* Tab content */}
      {editorTab === 'style' ? (
        <div className="flex-1 overflow-y-auto">
          <StyleEditor />
        </div>
      ) : !activeSection ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center text-gray-400">
            <p className="text-3xl mb-2">📋</p>
            <p className="text-sm">选择左侧板块开始编辑</p>
          </div>
        </div>
      ) : (
        <ContentTab activeSection={activeSection} />
      )}
    </div>
  )
}

function ContentTab({ activeSection }: { activeSection: any }) {
  const renderEditor = () => {
    switch (activeSection.type) {
      case 'header':
        return <HeaderEditor section={activeSection} />
      case 'education':
        return <EducationEditor section={activeSection} />
      case 'internship':
      case 'project':
        return <ExperienceEditor section={activeSection} />
      case 'skills':
        return <SkillsEditor section={activeSection} />
      case 'custom':
        return <CustomFieldsEditor section={activeSection} />
      default:
        return <div>未知板块类型</div>
    }
  }

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">{activeSection.title}</h2>
          {renderEditor()}
        </div>
      </div>
    </div>
  )
}
