import { defineConfig, Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import electron from 'vite-plugin-electron'
import renderer from 'vite-plugin-electron-renderer'
import path from 'path'
import fs from 'fs'
import { build as esbuild } from 'esbuild'

function buildPreload(): Plugin {
  const outFile = path.resolve('dist-electron/preload.cjs')

  async function compile() {
    fs.mkdirSync(path.resolve('dist-electron'), { recursive: true })
    await esbuild({
      entryPoints: [path.resolve('electron/preload.ts')],
      bundle: true,
      platform: 'node',
      external: ['electron'],
      format: 'cjs',
      outfile: outFile,
    })
  }

  return {
    name: 'build-preload',
    async buildStart() {
      await compile()
    },
    configureServer(server) {
      const preloadSrc = path.resolve('electron/preload.ts')
      server.watcher.add(preloadSrc)
      server.watcher.on('change', async (file) => {
        if (file === preloadSrc) {
          await compile()
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [
    buildPreload(),
    react(),
    electron([
      {
        entry: 'electron/main.ts',
        onstart(args) {
          args.startup()
        },
        vite: {
          build: {
            outDir: 'dist-electron',
          },
        },
      },
    ]),
    renderer(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  base: './',
  build: {
    outDir: 'dist',
  },
})
