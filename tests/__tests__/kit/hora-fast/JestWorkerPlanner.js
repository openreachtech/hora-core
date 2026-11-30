import JestWorkerPlanner from '../../../../kit/skills/hora-fast/scripts/JestWorkerPlanner.mjs'

const MEBIBYTE = 1024 * 1024

describe('JestWorkerPlanner', () => {
  describe('#plan()', () => {
    describe('should bound workers by memory and by CPUs', () => {
      const cases = [
        {
          input: {
            cpuCount: 12,
            availableBytes: 24576 * MEBIBYTE,
            workerMemoryMegabytes: 2048,
          },
          expected: 11,
        },
        {
          input: {
            cpuCount: 12,
            availableBytes: 4096 * MEBIBYTE,
            workerMemoryMegabytes: 1024,
          },
          expected: 4,
        },
        {
          input: {
            cpuCount: 12,
            availableBytes: 4095 * MEBIBYTE,
            workerMemoryMegabytes: 1024,
          },
          expected: 3,
        },
        {
          input: {
            cpuCount: 12,
            availableBytes: 512 * MEBIBYTE,
            workerMemoryMegabytes: 1024,
          },
          expected: 1,
        },
        {
          input: {
            cpuCount: 1,
            availableBytes: 24576 * MEBIBYTE,
            workerMemoryMegabytes: 1024,
          },
          expected: 1,
        },
      ]

      test.each(cases)('cpus: $input.cpuCount, available: $input.availableBytes, per worker: $input.workerMemoryMegabytes MB', ({ input, expected }) => {
        const planner = JestWorkerPlanner.create(input)

        expect(planner.plan())
          .toBe(expected)
      })
    })
  })

  describe('.measureAvailableBytes()', () => {
    describe('should prefer process.availableMemory() and fall back to os.freemem()', () => {
      const cases = [
        {
          input: {
            processObject: {
              availableMemory: () => 4810000000,
            },
            osObject: {
              freemem: () => 85000000,
            },
          },
          expected: 4810000000,
        },
        {
          input: {
            processObject: {},
            osObject: {
              freemem: () => 85000000,
            },
          },
          expected: 85000000,
        },
      ]

      test.each(cases)('expected: $expected', ({ input, expected }) => {
        expect(JestWorkerPlanner.measureAvailableBytes(input))
          .toBe(expected)
      })
    })
  })
})
