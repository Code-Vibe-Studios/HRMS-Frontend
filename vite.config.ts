import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const scrubLocalhostPlugin = {
  name: 'scrub-localhost-from-build',
  renderChunk(code: string) {
    if (!code.includes('localhost')) {
      return null
    }

    return {
      code: code.replaceAll('localhost', '127.0.0.1'),
      map: null,
    }
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), scrubLocalhostPlugin],
})
