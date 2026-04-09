import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  // Window control
  windowMinimize: () => ipcRenderer.send('window-minimize'),
  windowMaximize: () => ipcRenderer.send('window-maximize'),
  windowClose: () => ipcRenderer.send('window-close'),

  // File system
  loadResume: (filePath?: string) => ipcRenderer.invoke('load-resume', filePath),
  saveResume: (data: any) => ipcRenderer.invoke('save-resume', data),
  listResumes: () => ipcRenderer.invoke('list-resumes'),
  deleteResume: (id: string) => ipcRenderer.invoke('delete-resume', id),

  // Export
  exportPDF: (resumeData: any, selectedSections: string[]) =>
    ipcRenderer.invoke('export-pdf', resumeData, selectedSections),
  exportDOCX: (resumeData: any, selectedSections: string[]) =>
    ipcRenderer.invoke('export-docx', resumeData, selectedSections),

  // AI Chat
  aiChat: (messages: any[], config: any) =>
    ipcRenderer.invoke('ai-chat', messages, config),
  aiChatStream: (messages: any[], config: any, onChunk: (chunk: string) => void) =>
    ipcRenderer.invoke('ai-chat-stream', messages, config),

  // AI Config
  saveAIConfig: (config: any) => ipcRenderer.invoke('save-ai-config', config),
  loadAIConfig: () => ipcRenderer.invoke('load-ai-config'),

  // File parsing
  parseFile: (fileName: string, buffer: number[]) =>
    ipcRenderer.invoke('parse-file', fileName, buffer),
})
