import JestWorkerPlanner from '../../../../kit/skills/hora-fast/scripts/JestWorkerPlanner.mjs'

const MEBIBYTE = 1024 * 1024

describe('JestWorkerPlanner', () => {
  describe('#plan()', () => {
    describe('should bound workers by memory, with the parent and each heap cap counted, and by CPUs', () => {
      const cases = [
        {
          input: { cpuCount: 12, availableBytes: 24576 * MEBIBYTE, workerMemoryMegabytes: 2048, capsHeap: true },
          expected: { workerCount: 9, idleLimitMebibytes: 512, heapCapMebibytes: 2560 },
        },
        {
          input: { cpuCount: 12, availableBytes: 4096 * MEBIBYTE, workerMemoryMegabytes: 1024, capsHeap: true },
          expected: { workerCount: 3, idleLimitMebibytes: 256, heapCapMebibytes: 1280 },
        },
        {
          input: { cpuCount: 12, availableBytes: 4095 * MEBIBYTE, workerMemoryMegabytes: 1024, capsHeap: true },
          expected: { workerCount: 2, idleLimitMebibytes: 256, heapCapMebibytes: 1280 },
        },
        {
          input: { cpuCount: 12, availableBytes: 4096 * MEBIBYTE, workerMemoryMegabytes: 1024, capsHeap: false },
          expected: { workerCount: 4, idleLimitMebibytes: null, heapCapMebibytes: null },
        },
        {
          input: { cpuCount: 12, availableBytes: 512 * MEBIBYTE, workerMemoryMegabytes: 1024, capsHeap: true },
          expected: { workerCount: 1, idleLimitMebibytes: 256, heapCapMebibytes: 1280 },
        },
        {
          input: { cpuCount: 1, availableBytes: 24576 * MEBIBYTE, workerMemoryMegabytes: 1024, capsHeap: true },
          expected: { workerCount: 1, idleLimitMebibytes: 256, heapCapMebibytes: 1280 },
        },
      ]

      test.each(cases)('cpus: $input.cpuCount, available: $input.availableBytes, per worker: $input.workerMemoryMegabytes MB, heap capped: $input.capsHeap', ({ input, expected }) => {
        const received = JestWorkerPlanner.create(input)
          .plan()

        expect(received)
          .toEqual(expected)
      })
    })

    describe('when a worker keeps memory just under its idle limit and takes another file', () => {
      test.each([400, 768, 1536, 2048])('should leave the figure free under the heap cap: %i MB', workerMemoryMegabytes => {
        const { idleLimitMebibytes, heapCapMebibytes } = JestWorkerPlanner.create({
          cpuCount: 12,
          availableBytes: 65536 * MEBIBYTE,
          workerMemoryMegabytes,
          capsHeap: true,
        })
          .plan()

        expect(heapCapMebibytes - idleLimitMebibytes)
          .toBeGreaterThanOrEqual(workerMemoryMegabytes)
      })
    })

    describe('when every worker and the parent reach their caps', () => {
      test.each([1000, 4096, 5000, 24576])('should stay within the available memory: %i MB available', availableMebibytes => {
        const workerMemoryMegabytes = 768
        const { workerCount, idleLimitMebibytes, heapCapMebibytes } = JestWorkerPlanner.create({
          cpuCount: 64,
          availableBytes: availableMebibytes * MEBIBYTE,
          workerMemoryMegabytes,
          capsHeap: true,
        })
          .plan()

        expect((workerCount * heapCapMebibytes) + idleLimitMebibytes)
          .toBeLessThanOrEqual(Math.max(availableMebibytes, heapCapMebibytes + idleLimitMebibytes))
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
