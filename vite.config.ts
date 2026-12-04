import path from 'path'
import { fileURLToPath } from 'url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'
import { fetchAndExtractArticle } from './api/article.js'
import { fetchFullArxivPaper } from './api/paper.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function articleDevApiPlugin(): Plugin {
  return {
    name: 'daily-circuit-article-api',
    configureServer(server) {
      server.middlewares.use('/api/article', async (req, res) => {
        const reqUrl = new URL(req.url || '', 'http://localhost')
        const target = reqUrl.searchParams.get('url') || ''
        if (!target) {
          res.statusCode = 400
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: false, url: '', paragraphs: [], error: 'Missing url parameter' }))
          return
        }
        const data = await fetchAndExtractArticle(target)
        res.statusCode = 200
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(data))
      })

      server.middlewares.use('/api/paper', async (req, res) => {
        const reqUrl = new URL(req.url || '', 'http://localhost')
        const id = reqUrl.searchParams.get('id') || ''
        if (!id) {
          res.statusCode = 400
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: false, arxivId: '', sections: [], error: 'Missing id parameter' }))
          return
        }
        const data = await fetchFullArxivPaper(id)
        res.statusCode = 200
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(data))
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [tailwindcss(), react(), articleDevApiPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
