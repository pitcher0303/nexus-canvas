import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { handlers } from '@/mocks/handlers'

// 테스트도 화면과 같은 가짜 API를 쓴다
export const server = setupServer(...handlers)
beforeAll(() => server.listen())
afterEach(() => { server.resetHandlers(); cleanup(); localStorage.clear() })
afterAll(() => server.close())
