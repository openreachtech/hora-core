import path from 'node:path'

import JsonFile from './JsonFile.js'
import ValueValidator from './ValueValidator.js'

import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * The `package.json` of the consuming repository.
 */
export default class ProjectPackageFile {
  /**
   * Constructor.
   *
   * @param {{
   *   workingDirectoryPath: string
   * }} params - Parameters.
   */
  constructor ({
    workingDirectoryPath,
  }) {
    this.workingDirectoryPath = workingDirectoryPath
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof ProjectPackageFile ? X : never} T, X
   * @param {{
   *   workingDirectoryPath: string
   * }} params - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create ({
    workingDirectoryPath,
  }) {
    return new this({
      workingDirectoryPath,
    })
  }

  /**
   * get: Node path module.
   *
   * @returns {typeof path} Node path module.
   */
  static get path () {
    return path
  }

  /**
   * get: Constructor of the JSON file.
   *
   * @returns {typeof JsonFile} Constructor of the JSON file.
   */
  static get JsonFileCtor () {
    return JsonFile
  }

  /**
   * get: Constructor of the value validator.
   *
   * @returns {typeof ValueValidator} Constructor of the value validator.
   */
  static get ValueValidatorCtor () {
    return ValueValidator
  }

  /**
   * get: Constructor of this instance.
   *
   * @returns {typeof ProjectPackageFile} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof ProjectPackageFile} */ (this.constructor)
  }

  /**
   * Tell whether the project's `package.json` carries the script that runs every installer.
   *
   * @returns {boolean} Whether the script is a filled string.
   * @public
   */
  hasInitScript () {
    const packageFile = this.Ctor.JsonFileCtor.create({
      filePath: this.Ctor.path.join(
        this.workingDirectoryPath,
        'package.json'
      ),
    })
    const { hash } = packageFile.loadContent()
    const validator = this.Ctor.ValueValidatorCtor.create({
      value: hash?.scripts?.[STACK_FORMAT.INIT_SCRIPT_NAME],
    })

    return validator.isFilledString()
  }
}
