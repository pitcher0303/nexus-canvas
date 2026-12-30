/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import babel from '@rolldown/plugin-babel'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// React Compiler는 Babel 프리셋으로 켠다 (Rust 버전은 아직 실험 단계라 사용하지 않음)
export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    // VITE_MOCK=off 로 실행하면 실제 서버(Spring, 기본 8080)로 보낸다. 세션 쿠키가 같은 출처로 가도록 프록시를 쓴다.
    // 서버 주소를 바꾸려면 NEXUS_SERVER=http://호스트:포트 로 실행한다
    proxy: {
      '/api': { target: process.env.NEXUS_SERVER ?? 'http://localhost:8080', changeOrigin: false },
      '/ws': { target: process.env.NEXUS_SERVER ?? 'http://localhost:8080', ws: true, changeOrigin: false },
      // 외부 로그인(OAuth2/OIDC): 공급자로 보내는 주소와 공급자가 돌려보내는 주소. 웹 화면 /login/select 는 넘기지 않는다
      '/oauth2': { target: process.env.NEXUS_SERVER ?? 'http://localhost:8080', changeOrigin: false },
      '/login/oauth2': { target: process.env.NEXUS_SERVER ?? 'http://localhost:8080', changeOrigin: false },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    testTimeout: 30_000,
    // 이 PC는 jsdom이 느려 파일을 한꺼번에 많이 돌리면 서로 느려져 시간 초과가 난다
    maxWorkers: 4,
    css: { modules: { classNameStrategy: 'non-scoped' } },
    reporters: ['default', 'junit'],
    outputFile: {junit: './test-results/junit.xml'}
  },
})
