# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Resume Maker is an **Electron + React + TypeScript** desktop application for creating and editing Chinese-style professional resumes. It features drag-and-drop section management, real-time A4 preview, rich text editing, AI-assisted content generation, and export to PDF/DOCX.

## Key Commands

```bash
npm run dev       # Start Vite dev server + Electron (HMR for React, hot-reload for Electron)
npm run build     # Type check + build + package as NSIS installer (Windows)
npx tsc --noEmit  # Type check without emitting files
```

## Architecture

### Two-Process Model (Electron)

**Main Process** (`electron/`)
- `main.ts` — Window creation (`preload: path.join(__dirname, 'preload.cjs')`), IPC registration
- `preload.ts` — Source; compiled by **esbuild** (not vite-plugin-electron) via a custom `buildPreload` plugin in `vite.config.ts`. Output: `dist-electron/preload.cjs`
- `ipc/file-system.ts` — Resume JSON read/write to `~/Documents/简历maker/resumes/{id}.json`; `load-resume` returns most-recently-modified file
- `ipc/export-pdf.ts` — Writes HTML to a **temp file** → loads in hidden BrowserWindow → `printToPDF()`. Uses `scaleFactor: 100` to prevent scaling issues
- `ipc/export-docx.ts` — DOCX via `docx` library
- `ipc/ai-chat.ts` — OpenAI-compatible API calls (GLM/Qwen/DeepSeek/OpenAI)

**Renderer Process** (`src/`)
- `store/resume-store.ts` — Single Zustand store; all mutations create immutable copies and schedule auto-save (1s debounce). Falls back to `localStorage` when `window.electronAPI` is undefined (browser mode)
- `types/resume.ts` — All TypeScript interfaces including `ElectronAPI` global declaration
- `utils/pdf-html.ts` — **Shared HTML generation** used by both `PreviewPanel` (via iframe `srcDoc`) and the browser-mode PDF export in `ExportModal`. The Electron export has its own copy in `export-pdf.ts` — **keep both in sync** when changing PDF layout

### Preload Build (Critical)

`electron/preload.ts` is compiled by **esbuild** directly (not vite-plugin-electron), via the `buildPreload()` plugin in `vite.config.ts`. This was necessary because vite-plugin-electron's Rollup output generated invalid mixed ESM/CJS code. If you change the preload compilation, ensure `dist-electron/preload.cjs` starts with `"use strict"` and uses `require('electron')`, not `import`.

### Data Model

```
Resume
  ├── id, name, fontSize (pt, default 10.5), createdAt, updatedAt
  ├── activeVersionId
  └── versions: ResumeVersion[]
        ├── contactInfo: { phone, email, birthDate, location, availability, internshipDuration, photo? }
        │     photo is stored as a base64 data URL string
        └── sections: Section[]
              ├── type: 'header' | 'education' | 'internship' | 'project' | 'skills' | 'custom'
              ├── enabled, order
              └── content.items[] (polymorphic) or content.text (custom)
```

**ExperienceContent** (internship/project items) has `role`, `organization`, `dateRange` (free text, e.g. "2025.4至今"), and `description: ExperienceBullet[]` where `bullet.content` stores **HTML** (from RichTextEditor).

**Custom section** `content.text` also stores HTML from RichTextEditor.

### UI Layout

```
┌──────────────┬──────────────────────────┬──────────────┐
│  Sidebar     │  EditorPanel             │  PreviewPanel│
│  (256px)     │  (flex: 1)               │  (384px)     │
│  Section list│  Active section editor   │  A4 iframe   │
│  + drag-sort │  + drag-sort items       │  + font size │
└──────────────┴──────────────────────────┴──────────────┘
```

### Key Patterns

- **Drag & Drop**: `@dnd-kit/core` + `@dnd-kit/sortable` at section level (Sidebar) and item level (editors). `PointerSensor` has `activationConstraint: { distance: 8 }` to not block clicks
- **`-webkit-app-region`**: Only on the TitleBar div in `App.tsx`. The `body` must NOT have `drag` — it breaks all div click handlers. `globals.css` exempts `button, input, select, textarea, .no-drag`
- **Rich text**: `RichTextEditor` component uses `contentEditable` + `document.execCommand`. Stores HTML. Used for bullet `content` and custom section `text`
- **Preview**: `PreviewPanel` renders an iframe with `srcDoc={buildPDFHTML(...)}` scaled via ResizeObserver to fit the panel. Preview = PDF output exactly (same HTML/CSS)
- **Font size**: Stored on `Resume.fontSize` (default 10.5pt). `buildPDFHTML` uses `em`-based sizing so all elements scale proportionally. Adjusted via `−/+` buttons in PreviewPanel header
- **IPC**: Renderer accesses Electron via `window.electronAPI`; all store actions check `window.electronAPI` before calling, fall back to localStorage

### PDF HTML Layout (target format)

Matches standard Chinese resume format:
- Name centered large, contact info as `field1 | field2 | ...`, photo top-right (base64)
- Section titles with bottom border line
- Education: school+major left, date right; GPA/scholarship/courses below
- Experience: role|company left, dateRange right; `●**title：**content` bullets
- Skills: `●**category：**content` per item
- Custom: `white-space: pre-wrap` HTML block

### File Storage

- Resumes: `~/Documents/简历maker/resumes/{id}.json`
- AI Config: `~/Documents/简历maker/ai-config.json`

## Adding New Section Types

1. Add type to `SectionType` in `src/types/resume.ts`
2. Add defaults in `getDefaultContent()` / `getDefaultItem()` in `resume-store.ts`
3. Create editor component in `src/components/editor/`
4. Wire in `EditorPanel.tsx` switch statement
5. Add rendering in `src/utils/pdf-html.ts` (`buildSection`) **and** duplicate in `electron/ipc/export-pdf.ts` (`buildSection`)
