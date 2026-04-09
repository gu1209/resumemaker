import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { useResumeStore } from '@/store/resume-store'
import type { Section, EducationItem } from '@/types/resume'
import { GripVertical, Plus, Trash2 } from 'lucide-react'

export function EducationEditor({ section }: { section: Section }) {
  const { addItem, updateItem, removeItem } = useResumeStore()
  const items = (section.content.items || []) as EducationItem[]
  const sortedItems = [...items].sort((a, b) => a.order - b.order)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor),
  )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500">共 {items.length} 条教育经历</span>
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
            <SortableEducationItem
              key={item.id}
              item={item}
              onUpdate={(updates) => updateItem(section.id, item.id, updates)}
              onRemove={() => removeItem(section.id, item.id)}
            />
          ))}
        </SortableContext>
      </DndContext>
    </div>
  )
}

function SortableEducationItem({ item, onUpdate, onRemove }: {
  item: EducationItem
  onUpdate: (updates: Partial<EducationItem>) => void
  onRemove: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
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

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">学校</label>
          <input
            className="input"
            value={item.school}
            onChange={(e) => onUpdate({ school: e.target.value })}
            placeholder="如：XX大学（985）"
          />
        </div>
        <div>
          <label className="label">专业</label>
          <input
            className="input"
            value={item.major}
            onChange={(e) => onUpdate({ major: e.target.value })}
            placeholder="如：金融"
          />
        </div>
        <div>
          <label className="label">学位</label>
          <input
            className="input"
            value={item.degree}
            onChange={(e) => onUpdate({ degree: e.target.value })}
            placeholder="如：硕士"
          />
        </div>
        <div>
          <label className="label">GPA</label>
          <input
            className="input"
            value={item.gpa}
            onChange={(e) => onUpdate({ gpa: e.target.value })}
            placeholder="如：91.79（专业前20%）"
          />
        </div>
        <div>
          <label className="label">开始时间</label>
          <input
            className="input"
            value={item.startDate}
            onChange={(e) => onUpdate({ startDate: e.target.value })}
            placeholder="2024.09"
          />
        </div>
        <div>
          <label className="label">结束时间</label>
          <input
            className="input"
            value={item.endDate}
            onChange={(e) => onUpdate({ endDate: e.target.value })}
            placeholder="2027.01"
          />
        </div>
        <div className="col-span-2">
          <label className="label">奖学金 / 荣誉</label>
          <input
            className="input"
            value={item.scholarship}
            onChange={(e) => onUpdate({ scholarship: e.target.value })}
            placeholder="如：XX大学XX等奖学金"
          />
        </div>
        <div className="col-span-2">
          <label className="label">主修课程（逗号分隔）</label>
          <input
            className="input"
            value={item.courses?.join('，') || ''}
            onChange={(e) => onUpdate({ courses: e.target.value.split('，').filter(Boolean) })}
            placeholder="如：公司金融，投资学，计量经济学"
          />
        </div>
      </div>
    </div>
  )
}
