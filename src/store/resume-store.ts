import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'
import type { Resume, Section, ContactInfo, AIConfig, StyleOverrides } from '@/types/resume'
import { defaultResume } from '@/templates/default'

interface ResumeState {
  resume: Resume | null
  activeSectionId: string | null
  isSaving: boolean
  aiConfig: AIConfig | null
  showExportModal: boolean
  showAIConfigModal: boolean
  showAIAssistant: boolean
  editorTab: 'content' | 'style'

  // Resume actions
  loadResume: (data: Resume) => void
  createNewResume: () => void
  saveResume: () => Promise<void>
  loadFromDisk: () => Promise<void>

  // Section actions
  setActiveSection: (id: string | null) => void
  updateSection: (sectionId: string, updates: Partial<Section>) => void
  addSection: (type: Section['type'], title: string) => void
  removeSection: (sectionId: string) => void
  reorderSections: (sectionIds: string[]) => void
  toggleSection: (sectionId: string) => void

  // Item actions (for education, experience, skills)
  addItem: (sectionId: string) => void
  updateItem: (sectionId: string, itemId: string, updates: Record<string, unknown>) => void
  removeItem: (sectionId: string, itemId: string) => void
  reorderItems: (sectionId: string, itemIds: string[]) => void

  // Resume metadata
  updateResumeName: (name: string) => void
  updateTargetJob: (targetJob: string) => void
  updateFontSize: (fontSize: number) => void
  updateStyleOverrides: (overrides: StyleOverrides) => void
  setEditorTab: (tab: 'content' | 'style') => void

  // Contact info
  updateContactInfo: (updates: Partial<ContactInfo>) => void

  // AI
  setAIConfig: (config: AIConfig) => void
  loadAIConfig: () => Promise<void>
  toggleAIAssistant: () => void
  toggleAIConfigModal: () => void

  // Export
  toggleExportModal: () => void

  // Window
  windowMinimize: () => void
  windowMaximize: () => void
  windowClose: () => void
}

// Auto-save debounce
let saveTimeout: ReturnType<typeof setTimeout> | null = null

export const useResumeStore = create<ResumeState>((set, get) => ({
  resume: null,
  activeSectionId: null,
  isSaving: false,
  aiConfig: null,
  showExportModal: false,
  showAIConfigModal: false,
  showAIAssistant: false,
  editorTab: 'content',

  loadResume: (data) => {
    const migrated = migrateResume(data)
    set({ resume: migrated })
    scheduleAutoSave()
  },

  createNewResume: () => {
    const r = defaultResume()
    set({ resume: r })
    scheduleAutoSaveResume(r)
  },

  saveResume: async () => {
    const { resume } = get()
    if (!resume) return
    set({ isSaving: true })
    try {
      if (window.electronAPI) {
        await window.electronAPI.saveResume(resume)
      } else {
        localStorage.setItem('resume-data', JSON.stringify(resume))
      }
    } catch (error) {
      console.error('Failed to save resume:', error)
    }
    set({ isSaving: false })
  },

  loadFromDisk: async () => {
    try {
      if (window.electronAPI) {
        const data = await window.electronAPI.loadResume()
        set({ resume: migrateResume(data ?? defaultResume()) })
      } else {
        const saved = localStorage.getItem('resume-data')
        set({ resume: saved ? migrateResume(JSON.parse(saved)) : defaultResume() })
      }
    } catch {
      set({ resume: defaultResume() })
    }
  },

  setActiveSection: (id) => set({ activeSectionId: id }),

  updateSection: (sectionId, updates) => {
    set((state) => {
      if (!state.resume) return state
      const newResume = { ...state.resume, updatedAt: new Date().toISOString() }
      newResume.versions = newResume.versions.map((v) => ({
        ...v,
        sections: v.sections.map((s) =>
          s.id === sectionId ? { ...s, ...updates } : s
        ),
      }))
      scheduleAutoSaveResume(newResume)
      return { resume: newResume }
    })
  },

  addSection: (type, title) => {
    set((state) => {
      if (!state.resume) return state
      const newSection: Section = {
        id: uuidv4(),
        type,
        title,
        enabled: true,
        order: getMaxOrder(state.resume) + 1,
        content: getDefaultContent(type),
      }
      const newResume = { ...state.resume, updatedAt: new Date().toISOString() }
      newResume.versions = newResume.versions.map((v) => ({
        ...v,
        sections: [...v.sections, newSection],
      }))
      scheduleAutoSaveResume(newResume)
      return { resume: newResume, activeSectionId: newSection.id }
    })
  },

  removeSection: (sectionId) => {
    set((state) => {
      if (!state.resume) return state
      const newResume = { ...state.resume, updatedAt: new Date().toISOString() }
      newResume.versions = newResume.versions.map((v) => ({
        ...v,
        sections: v.sections.filter((s) => s.id !== sectionId),
      }))
      scheduleAutoSaveResume(newResume)
      return {
        resume: newResume,
        activeSectionId: state.activeSectionId === sectionId ? null : state.activeSectionId,
      }
    })
  },

  reorderSections: (sectionIds) => {
    set((state) => {
      if (!state.resume) return state
      const newResume = { ...state.resume, updatedAt: new Date().toISOString() }
      newResume.versions = newResume.versions.map((v) => ({
        ...v,
        sections: v.sections
          .slice()
          .sort((a, b) => sectionIds.indexOf(a.id) - sectionIds.indexOf(b.id))
          .map((s, i) => ({ ...s, order: i })),
      }))
      scheduleAutoSaveResume(newResume)
      return { resume: newResume }
    })
  },

  toggleSection: (sectionId) => {
    set((state) => {
      if (!state.resume) return state
      const newResume = { ...state.resume, updatedAt: new Date().toISOString() }
      newResume.versions = newResume.versions.map((v) => ({
        ...v,
        sections: v.sections.map((s) =>
          s.id === sectionId ? { ...s, enabled: !s.enabled } : s
        ),
      }))
      scheduleAutoSaveResume(newResume)
      return { resume: newResume }
    })
  },

  addItem: (sectionId) => {
    set((state) => {
      if (!state.resume) return state
      const section = findSection(state.resume, sectionId)
      if (!section) return state

      const newItem = getDefaultItem(section.type)
      const newResume = { ...state.resume, updatedAt: new Date().toISOString() }
      newResume.versions = newResume.versions.map((v) => ({
        ...v,
        sections: v.sections.map((s) => {
          if (s.id !== sectionId) return s
          const items = (s.content.items || []) as any[]
          return {
            ...s,
            content: { ...s.content, items: [...items, newItem] },
          }
        }),
      }))
      scheduleAutoSaveResume(newResume)
      return { resume: newResume }
    })
  },

  updateItem: (sectionId, itemId, updates) => {
    set((state) => {
      if (!state.resume) return state
      const newResume = { ...state.resume, updatedAt: new Date().toISOString() }
      newResume.versions = newResume.versions.map((v) => ({
        ...v,
        sections: v.sections.map((s) => {
          if (s.id !== sectionId) return s
          return {
            ...s,
            content: {
              ...s.content,
              items: (s.content.items || []).map((item: any) =>
                item.id === itemId ? { ...item, ...updates } : item
              ),
            },
          }
        }),
      }))
      scheduleAutoSaveResume(newResume)
      return { resume: newResume }
    })
  },

  removeItem: (sectionId, itemId) => {
    set((state) => {
      if (!state.resume) return state
      const newResume = { ...state.resume, updatedAt: new Date().toISOString() }
      newResume.versions = newResume.versions.map((v) => ({
        ...v,
        sections: v.sections.map((s) => {
          if (s.id !== sectionId) return s
          return {
            ...s,
            content: {
              ...s.content,
              items: (s.content.items || []).filter((item: any) => item.id !== itemId),
            },
          }
        }),
      }))
      scheduleAutoSaveResume(newResume)
      return { resume: newResume }
    })
  },

  reorderItems: (sectionId, itemIds) => {
    set((state) => {
      if (!state.resume) return state
      const newResume = { ...state.resume, updatedAt: new Date().toISOString() }
      newResume.versions = newResume.versions.map((v) => ({
        ...v,
        sections: v.sections.map((s) => {
          if (s.id !== sectionId) return s
          const items = (s.content.items || []).map((item: any) => ({
            ...item,
            order: itemIds.indexOf(item.id),
          }))
          return { ...s, content: { ...s.content, items } }
        }),
      }))
      scheduleAutoSaveResume(newResume)
      return { resume: newResume }
    })
  },

  updateResumeName: (name) => {
    set((state) => {
      if (!state.resume) return state
      const newResume = { ...state.resume, name, updatedAt: new Date().toISOString() }
      scheduleAutoSaveResume(newResume)
      return { resume: newResume }
    })
  },

  updateFontSize: (fontSize) => {
    set((state) => {
      if (!state.resume) return state
      const newResume = { ...state.resume, fontSize, updatedAt: new Date().toISOString() }
      scheduleAutoSaveResume(newResume)
      return { resume: newResume }
    })
  },

  updateStyleOverrides: (overrides) => {
    set((state) => {
      if (!state.resume) return state
      const newOverrides = { ...state.resume.styleOverrides }
      for (const [key, value] of Object.entries(overrides)) {
        if (value === undefined) {
          delete newOverrides[key as keyof StyleOverrides]
        } else {
          newOverrides[key as keyof StyleOverrides] = value as any
        }
      }
      const newResume = { ...state.resume, styleOverrides: newOverrides, updatedAt: new Date().toISOString() }
      scheduleAutoSaveResume(newResume)
      return { resume: newResume }
    })
  },

  setEditorTab: (tab) => set({ editorTab: tab }),

  updateTargetJob: (targetJob) => {
    set((state) => {
      if (!state.resume) return state
      const newResume = { ...state.resume, updatedAt: new Date().toISOString() }
      newResume.versions = newResume.versions.map((v) =>
        v.id === newResume.activeVersionId ? { ...v, targetJob } : v
      )
      scheduleAutoSaveResume(newResume)
      return { resume: newResume }
    })
  },

  updateContactInfo: (updates) => {
    set((state) => {
      if (!state.resume) return state
      const newResume = { ...state.resume, updatedAt: new Date().toISOString() }
      newResume.versions = newResume.versions.map((v) => ({
        ...v,
        contactInfo: { ...v.contactInfo, ...updates },
      }))
      scheduleAutoSaveResume(newResume)
      return { resume: newResume }
    })
  },

  setAIConfig: (config) => {
    set({ aiConfig: config })
    window.electronAPI?.saveAIConfig(config)
  },

  loadAIConfig: async () => {
    if (!window.electronAPI) return
    const config = await window.electronAPI.loadAIConfig()
    set({ aiConfig: config })
  },

  toggleAIAssistant: () => set((state) => ({ showAIAssistant: !state.showAIAssistant })),
  toggleAIConfigModal: () => set((state) => ({ showAIConfigModal: !state.showAIConfigModal })),
  toggleExportModal: () => set((state) => ({ showExportModal: !state.showExportModal })),

  windowMinimize: () => window.electronAPI?.windowMinimize(),
  windowMaximize: () => window.electronAPI?.windowMaximize(),
  windowClose: () => window.electronAPI?.windowClose(),
}))

// Helper functions
function findSection(resume: Resume, sectionId: string) {
  const version = resume.versions.find(v => v.id === resume.activeVersionId) || resume.versions[0]
  return version?.sections.find(s => s.id === sectionId)
}

function getMaxOrder(resume: Resume): number {
  const version = resume.versions.find(v => v.id === resume.activeVersionId) || resume.versions[0]
  if (!version?.sections.length) return 0
  return Math.max(...version.sections.map(s => s.order))
}

function getDefaultContent(type: string) {
  switch (type) {
    case 'education': return { items: [] }
    case 'internship': return { items: [] }
    case 'project': return { items: [] }
    case 'skills': return { items: [] }
    case 'custom': return { text: '' }
    default: return { items: [] }
  }
}

function getDefaultItem(type: string) {
  const id = uuidv4()
  switch (type) {
    case 'education':
      return { id, school: '', major: '', degree: '', startDate: '', endDate: '', gpa: '', scholarship: '', courses: [], order: 999 }
    case 'internship':
    case 'project':
      return { id, role: '', organization: '', projectName: '', dateRange: '', description: [], order: 999 }
    case 'skills':
      return { id, category: '', content: '', order: 999 }
    default:
      return { id, order: 999 }
  }
}

function scheduleAutoSaveResume(resume: Resume) {
  if (saveTimeout) clearTimeout(saveTimeout)
  saveTimeout = setTimeout(async () => {
    try {
      if (window.electronAPI) {
        await window.electronAPI.saveResume(resume)
      } else {
        localStorage.setItem('resume-data', JSON.stringify(resume))
      }
    } catch { /* ignore */ }
  }, 1000)
}

function scheduleAutoSave() {
  const { resume } = useResumeStore.getState()
  if (resume) scheduleAutoSaveResume(resume)
}

function migrateResume(data: any): Resume {
  if (!data.styleOverrides) data.styleOverrides = {}
  return data as Resume
}
