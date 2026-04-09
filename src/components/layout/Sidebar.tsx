import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { useResumeStore } from '@/store/resume-store'
import { GripVertical, Eye, EyeOff, Trash2 } from 'lucide-react'

const SECTION_TYPES = [
  { type: 'education', label: '教育背景', icon: '🎓' },
  { type: 'internship', label: '实习经历', icon: '💼' },
  { type: 'project', label: '项目经历', icon: '🚀' },
  { type: 'skills', label: '技能＆证书', icon: '⭐' },
  { type: 'custom', label: '自定义板块', icon: '📝' },
] as const

export function Sidebar() {
  const { resume, activeSectionId, setActiveSection, addSection, reorderSections } = useResumeStore()
  const version = resume?.versions.find(v => v.id === resume.activeVersionId) || resume?.versions[0]
  const sections = (version?.sections || []).slice().sort((a, b) => a.order - b.order)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor),
  )

  if (!resume) return null

  const sectionIds = sections.map(s => s.id)

  return (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
      <div className="p-3 border-b border-gray-100">
        <h2 className="text-sm font-semibold text-gray-700">板块管理</h2>
        <p className="text-xs text-gray-400 mt-0.5">拖拽排序，点击编辑</p>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={(event) => {
            const { active, over } = event
            if (over && active.id !== over.id) {
              const oldIndex = sectionIds.indexOf(active.id as string)
              const newIndex = sectionIds.indexOf(over.id as string)
              const newOrder = [...sectionIds]
              const [moved] = newOrder.splice(oldIndex, 1)
              newOrder.splice(newIndex, 0, moved)
              reorderSections(newOrder)
            }
          }}
        >
          <SortableContext items={sectionIds} strategy={verticalListSortingStrategy}>
            {sections.map((section) => (
              <SortableSection
                key={section.id}
                section={section}
                isActive={section.id === activeSectionId}
                onClick={() => setActiveSection(section.id)}
              />
            ))}
          </SortableContext>
        </DndContext>
      </div>

      {/* Add Section */}
      <div className="p-3 border-t border-gray-100">
        <p className="text-xs text-gray-500 mb-2">添加新板块</p>
        <div className="grid grid-cols-2 gap-1.5">
          {SECTION_TYPES.map(({ type, label, icon }) => (
            <button
              key={type}
              onClick={() => addSection(type, label)}
              className="flex items-center gap-1.5 px-2 py-1.5 text-xs bg-gray-50 rounded hover:bg-gray-100 transition-colors"
            >
              <span>{icon}</span>
              <span className="text-gray-600">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function SortableSection({ section, isActive, onClick }: {
  section: { id: string; type: string; title: string; enabled: boolean }
  isActive: boolean
  onClick: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`section-item flex items-center gap-2 px-2 py-2 rounded-lg mb-1 cursor-pointer ${
        isActive ? 'active' : ''
      }`}
      onClick={onClick}
    >
      <div
        {...attributes}
        {...listeners}
        className="drag-handle p-0.5 text-gray-400 hover:text-gray-600"
      >
        <GripVertical size={14} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm truncate">{section.title}</span>
        </div>
      </div>
      <ToggleEnabled sectionId={section.id} enabled={section.enabled} />
      <RemoveSection sectionId={section.id} />
    </div>
  )
}

function ToggleEnabled({ sectionId, enabled }: { sectionId: string; enabled: boolean }) {
  const toggleSection = useResumeStore(s => s.toggleSection)
  return (
    <button
      onClick={(e) => { e.stopPropagation(); toggleSection(sectionId) }}
      className="p-0.5 text-gray-400 hover:text-gray-600"
      title={enabled ? '隐藏（导出时不包含）' : '显示'}
    >
      {enabled ? <Eye size={14} /> : <EyeOff size={14} />}
    </button>
  )
}

function RemoveSection({ sectionId }: { sectionId: string }) {
  const removeSection = useResumeStore(s => s.removeSection)
  const sections = useResumeStore(s => s.resume?.versions[0]?.sections || [])
  if (sections.length <= 1) return null
  return (
    <button
      onClick={(e) => { e.stopPropagation(); removeSection(sectionId) }}
      className="p-0.5 text-gray-400 hover:text-red-500"
      title="删除板块"
    >
      <Trash2 size={14} />
    </button>
  )
}
