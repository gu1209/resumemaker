import { ipcMain } from 'electron'
import fs from 'fs'
import path from 'path'
import os from 'os'

function getResumesDir(): string {
  const dir = path.join(os.homedir(), 'Documents', '简历maker', 'resumes')
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
  return dir
}

export function setupFileSystemIPC(ipc: typeof ipcMain) {
  ipc.handle('load-resume', async (_event, filePath?: string) => {
    try {
      if (filePath) {
        const data = fs.readFileSync(filePath, 'utf-8')
        return JSON.parse(data)
      }
      // Load most recent resume
      const resumes = await listResumeFiles()
      if (resumes.length === 0) return null
      const data = fs.readFileSync(resumes[0].path, 'utf-8')
      return JSON.parse(data)
    } catch (error) {
      console.error('Error loading resume:', error)
      return null
    }
  })

  ipc.handle('save-resume', async (_event, data) => {
    try {
      const dir = getResumesDir()
      const fileName = `${data.id || Date.now()}.json`
      const filePath = path.join(dir, fileName)
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8')
      return { success: true, path: filePath }
    } catch (error) {
      console.error('Error saving resume:', error)
      return { success: false, error: String(error) }
    }
  })

  ipc.handle('list-resumes', async () => {
    return await listResumeFiles()
  })

  ipc.handle('delete-resume', async (_event, id: string) => {
    try {
      const filePath = path.join(getResumesDir(), `${id}.json`)
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath)
      }
      return { success: true }
    } catch (error) {
      return { success: false, error: String(error) }
    }
  })
}

async function listResumeFiles(): Promise<{ id: string; path: string; name: string; updatedAt: string }[]> {
  const dir = getResumesDir()
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'))
  const result = []
  for (const file of files) {
    try {
      const filePath = path.join(dir, file)
      const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'))
      result.push({
        id: data.id || file.replace('.json', ''),
        path: filePath,
        name: data.name || 'Untitled',
        updatedAt: data.updatedAt || '',
      })
    } catch {
      // Skip invalid files
    }
  }
  return result.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
}
