const MEBIBYTE = 1024 * 1024
const IDLE_LIMIT_DIVISOR = 4

export default class JestWorkerPlanner {
  /**
   * Constructor.
   *
   * @param {{
   *   cpuCount: number
   *   availableBytes: number
   *   workerMemoryMegabytes: number
   *   capsHeap: boolean
   * }} params - Parameters, with whether jest takes the heap cap and the idle limit.
   */
  constructor ({
    cpuCount,
    availableBytes,
    workerMemoryMegabytes,
    capsHeap,
  }) {
    this.cpuCount = cpuCount
    this.availableBytes = availableBytes
    this.workerMemoryMegabytes = workerMemoryMegabytes
    this.capsHeap = capsHeap
  }

  /**
   * Factory method.
   *
   * @param {{
   *   cpuCount: number
   *   availableBytes: number
   *   workerMemoryMegabytes: number
   *   capsHeap: boolean
   * }} params - Parameters.
   * @returns {JestWorkerPlanner} Instance of this class.
   */
  static create ({
    cpuCount,
    availableBytes,
    workerMemoryMegabytes,
    capsHeap,
  }) {
    return new this({
      cpuCount,
      availableBytes,
      workerMemoryMegabytes,
      capsHeap,
    })
  }

  /**
   * Measure the memory a new process can still take.
   *
   * @param {{
   *   processObject: {
   *     availableMemory?: () => number
   *   }
   *   osObject: {
   *     freemem: () => number
   *   }
   * }} params - Parameters.
   * @returns {number} Available bytes.
   */
  static measureAvailableBytes ({
    processObject,
    osObject,
  }) {
    if (typeof processObject.availableMemory === 'function') {
      return processObject.availableMemory()
    }

    return osObject.freemem()
  }

  /**
   * Plan the workers that fit the available memory and the CPUs, with the limits jest takes.
   * A worker recycles above the idle limit after a file, so the heap cap leaves the figure free above it.
   * The jest parent counts as one idle limit, since it runs no test file.
   *
   * @returns {{
   *   workerCount: number
   *   idleLimitMebibytes: number | null
   *   heapCapMebibytes: number | null
   * }} Worker count, at least 1, and the limits, null when no heap cap applies.
   */
  plan () {
    const idleLimitMebibytes = Math.floor(this.workerMemoryMegabytes / IDLE_LIMIT_DIVISOR)
    const heapCapMebibytes = this.workerMemoryMegabytes + idleLimitMebibytes
    const { perWorkerMebibytes, parentMebibytes } = this.capsHeap
      ? { perWorkerMebibytes: heapCapMebibytes, parentMebibytes: idleLimitMebibytes }
      : { perWorkerMebibytes: this.workerMemoryMegabytes, parentMebibytes: 0 }
    const memoryBound = Math.floor((this.availableBytes - (parentMebibytes * MEBIBYTE)) / (perWorkerMebibytes * MEBIBYTE))
    const cpuBound = this.cpuCount - 1

    return {
      workerCount: Math.max(1, Math.min(cpuBound, memoryBound)),
      idleLimitMebibytes: this.capsHeap
        ? idleLimitMebibytes
        : null,
      heapCapMebibytes: this.capsHeap
        ? heapCapMebibytes
        : null,
    }
  }
}
