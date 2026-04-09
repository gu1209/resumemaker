import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { useResumeStore } from '@/store/resume-store'
import type { Section, ExperienceContent, ExperienceBullet } from '@/types/resume'
import { GripVertical, Plus, Trash2 } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import { RichTextEditor } from './RichTextEditor'

export function ExperienceEditor({ section }: { section: Section }) {
  const { addItem, updateItem, removeItem } = useResumeStore()
  const items = (section.content.items || []) as ExperienceContent[]
  const sortedItems = [...items].sort((a, b) => a.order - b.order)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor),
  )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500">共 {items.length} 条经历</span>
        <button onClick={() => addItem(section.id)} className="btn btn-primary flex items-center gap-1 text-xs">
          <Plus size={14} /> 添加经历
        </button>
      </div>

      {sortedItems.length === 0 && (
        <div className="text-center py-8 text-gray-400 text-sm">
          点击"添加经历"开始填写
        </div>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={(event) => {
          const { active, over } = event
          if (over && active.id !== over.id) {
            const oldIndex = sortedItems.findIndex(i => i.id === active.id)
            const newIndex = sortedItems.findIndex(i => i.id === over.id)
            const newOrder = [...sortedItems]
            const [moved] = newOrder.splice(oldIndex, 1)
            newOrder.splice(newIndex, 0, moved)
            useResumeStore.getState().reorderItems(section.id, newOrder.map(i => i.id))
          }
        }}
      >
        <SortableContext items={sortedItems.map(i => i.id)} strategy={verticalListSortingStrategy}>
          {sortedItems.map(item => (
            <SortableExperienceItem
              key={item.id}
              item={item}
              sectionId={section.id}
              onUpdate={(updates) => updateItem(section.id, item.id, updates)}
              onRemove={() => removeItem(section.id, item.id)}
            />
          ))}
        </SortableContext>
      </DndContext>
    </div>
  )
}

function SortableExperienceItem({ item, sectionId, onUpdate, onRemove }: {
  item: ExperienceContent
  sectionId: string
  onUpdate: (updates: Partial<ExperienceContent>) => void
  onRemove: () => void
}) {
  const { updateItem } = useResumeStore()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  const sortedBullets = [...(item.description || [])].sort((a, b) => a.order - b.order)

  const addBullet = () => {
    const newBullet: ExperienceBullet = {
      id: uuidv4(),
      title: '',
      content: '',
      order: item.description.length,
    }
    updateItem(sectionId, item.id, {
      description: [...item.description, newBullet],
    })
  }

  const updateBullet = (bulletId: string, updates: Partial<ExperienceBullet>) => {
    updateItem(sectionId, item.id, {
      description: item.description.map((b) => b.id === bulletId ? { ...b, ...updates } : b),
    })
  }

  const removeBullet = (bulletId: string) => {
    updateItem(sectionId, item.id, {
      description: item.description.filter((b) => b.id !== bulletId),
    })
  }

  return (
    <div ref={setNodeRef} style={style} className="border border-gray-200 rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div {...attributes} {...listeners} className="drag-handle cursor-grab text-gray-400">
          <GripVertical size={16} />
        </div>
        <button onClick={onRemove} className="text-gray-400 hover:text-red-500">
          <Trash2 size={14} />
        </button>
      </div>

      {/* Basic info */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">职位 / 角色</label>
          <input
            className="input"
            value={item.role}
            onChange={(e) => onUpdate({ role: e.target.value })}
            placeholder="如：产权交易实习生"
          />
        </div>
        <div>
          <label className="label">公司 / 组织</label>
          <input
            className="input"
            value={item.organization}
            onChange={(e) => onUpdate({ organization: e.target.value })}
            placeholder="如：中化天津有限公司"
          />
        </div>
        <div className="col-span-2">
          <label className="label">时间段</label>
          <input
            className="input"
            value={item.dateRange || ''}
            onChange={(e) => onUpdate({ dateRange: e.target.value })}
            placeholder="如：2025.4至今 / 进行 / 已结项(2024年7月)"
          />
        </div>
      </div>

      {/* Bullet points */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="label">工作描述（主题：内容 格式）</label>
          <button onClick={addBullet} className="text-xs text-indigo-600 hover:text-indigo-700 flex items-center gap-0.5">
            <Plus size={12} /> 添加要点
          </button>
        </div>

        {sortedBullets.length === 0 && (
          <div className="text-xs text-gray-400 py-2 text-center">
            添加工作要点，格式如"资产处置：协助完成XX资产清查"
          </div>
        )}

        {sortedBullets.map((bullet) => (
          <div key={bullet.id} className="mb-3">
            <div className="flex gap-2 mb-1 items-center">
              <input
                className="input col-span-1 w-28 flex-shrink-0"
                value={bullet.title}
                onChange={(e) => updateBullet(bullet.id, { title: e.target.value })}
                placeholder="主题"
              />
              <button
                onClick={() => removeBullet(bullet.id)}
                className="text-gray-400 hover:text-red-500 flex-shrink-0 ml-auto"
              >
                <Trash2 size={14} />
              </button>
            </div>
            <RichTextEditor
              value={bullet.content}
              onChange={(html) => updateBullet(bullet.id, { content: html })}
              placeholder="具体内容（支持选中后加粗、改色）"
              minHeight={48}
            />
          </div>
        ))}
      </div>
    </div>
  )
}
