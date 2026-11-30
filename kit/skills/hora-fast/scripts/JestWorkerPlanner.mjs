const MEBIBYTE = 1024 * 1024

export default class JestWorkerPlanner {
  /**
   * Constructor.
   *
   * @param {{
   *   cpuCount: number
   *   availableBytes: number
   *   workerMemoryMegabytes: number
   * }} params - Parameters.
   */
  constructor ({
    cpuCount,
    availableBytes,
    workerMemoryMegabytes,
  }) {
    this.cpuCount = cpuCount
    this.availableBytes = availableBytes
    this.workerMemoryMegabytes = workerMemoryMegabytes
  }

  /**
   * Factory method.
   *
   * @param {{
   *   cpuCount: number
   *   availableBytes: number
   *   workerMemoryMegabytes: number
   * }} params - Parameters.
   * @returns {JestWorkerPlanner} Instance of this class.
   */
  static create ({
    cpuCount,
    availableBytes,
    workerMemoryMegabytes,
  }) {
    return new this({
      cpuCount,
      availableBytes,
      workerMemoryMegabytes,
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
   * Count the workers that fit both the available memory and the CPUs.
   *
   * @returns {number} Worker count, at least 1.
   */
  plan () {
    const memoryBound = Math.floor(this.availableBytes / (this.workerMemoryMegabytes * MEBIBYTE))
    const cpuBound = this.cpuCount - 1

    return Math.max(1, Math.min(cpuBound, memoryBound))
  }
}
