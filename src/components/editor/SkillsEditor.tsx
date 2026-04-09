import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { useResumeStore } from '@/store/resume-store'
import type { Section, SkillItem } from '@/types/resume'
import { GripVertical, Plus, Trash2 } from 'lucide-react'

export function SkillsEditor({ section }: { section: Section }) {
  const { addItem, updateItem, removeItem } = useResumeStore()
  const items = (section.content.items || []) as SkillItem[]
  const sortedItems = [...items].sort((a, b) => a.order - b.order)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor),
  )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500">共 {items.length} 项技能</span>
        <button onClick={() => addItem(section.id)} className="btn btn-primary flex items-center gap-1 text-xs">
          <Plus size={14} /> 添加技能
        </button>
      </div>

      {sortedItems.length === 0 && (
        <div className="text-center py-8 text-gray-400 text-sm">
          点击"添加技能"开始填写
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
            <SortableSkillItem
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

function SortableSkillItem({ item, onUpdate, onRemove }: {
  item: SkillItem
  onUpdate: (updates: Partial<SkillItem>) => void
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
          <label className="label">分类</label>
          <input
            className="input"
            value={item.category}
            onChange={(e) => onUpdate({ category: e.target.value })}
            placeholder="如：竞赛成果、软件技能"
          />
        </div>
        <div>
          <label className="label">内容</label>
          <input
            className="input"
            value={item.content}
            onChange={(e) => onUpdate({ content: e.target.value })}
            placeholder="具体描述"
          />
        </div>
      </div>
    </div>
  )
}
