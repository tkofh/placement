import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // the property suites route whole random scenes, which takes seconds on a laptop and several times that on a
    // shared CI runner; vitest's default 5 s timed them out there
    testTimeout: 30_000,
    chaiConfig: {
      truncateThreshold: 0,
    },
  },
})
