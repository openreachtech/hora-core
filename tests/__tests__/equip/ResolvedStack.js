import ResolvedStack from '../../../lib/equip/ResolvedStack.js'

describe('ResolvedStack', () => {
  describe('constructor', () => {
    describe('should keep property', () => {
      describe('#stackHash', () => {
        const alphaStackHash = {
          backend: 'acme-api',
        }

        const cases = [
          {
            input: {
              stackHash: alphaStackHash,
              origins: [],
            },
            expected: alphaStackHash,
          },
          {
            input: {
              stackHash: null,
              origins: [],
            },
            expected: null,
          },
        ]

        test.each(cases)('stackHash: $input.stackHash', ({ input, expected }) => {
          const stack = new ResolvedStack(input)

          expect(stack)
            .toHaveProperty('stackHash', expected)
        })
      })

      describe('#origins', () => {
        const alphaOrigins = [
          {
            name: 'acme-api',
          },
        ]

        const cases = [
          {
            input: {
              stackHash: null,
              origins: alphaOrigins,
            },
            expected: alphaOrigins,
          },
          {
            input: {
              stackHash: null,
              origins: [],
            },
            expected: [],
          },
        ]

        test.each(cases)('origins: $input.origins', ({ input, expected }) => {
          const stack = new ResolvedStack(input)

          expect(stack)
            .toHaveProperty('origins', expected)
        })
      })
    })
  })
})

describe('ResolvedStack', () => {
  describe('.create()', () => {
    describe('should be an instance of own class', () => {
      const cases = [
        {
          input: {
            stackHash: null,
            origins: [],
          },
        },
        {
          input: {
            stackHash: {
              backend: 'acme-api',
            },
            origins: [
              {
                name: 'acme-api',
              },
            ],
          },
        },
      ]

      test.each(cases)('stackHash: $input.stackHash', ({ input }) => {
        const received = ResolvedStack.create(input)

        expect(received)
          .toBeInstanceOf(ResolvedStack)
      })
    })

    describe('should call constructor', () => {
      const cases = [
        {
          tally: {
            stackHash: null,
            origins: [],
          },
        },
        {
          tally: {
            stackHash: {
              backend: 'acme-api',
            },
            origins: [
              {
                name: 'acme-api',
              },
            ],
          },
        },
      ]

      test.each(cases)('stackHash: $tally.stackHash', ({ tally }) => {
        const SpyClass = constructorSpy.spyOn(ResolvedStack)

        SpyClass.create(tally)

        expect(SpyClass.__spy__)
          .toHaveBeenCalledWith(tally)
      })
    })
  })
})

describe('ResolvedStack', () => {
  describe('#toHash()', () => {
    const apiOrigin = {
      name: 'acme-api',
      role: 'backend',
      defaultProtocol: 'graphql@1',
    }
    const webOrigin = {
      name: 'acme-web',
      role: 'frontend',
      defaultProtocol: null,
    }
    const appOrigin = {
      name: 'acme-app',
      role: 'fullstack',
      defaultProtocol: 'rest@1',
    }

    describe('should build the stack of the file or of the installed origins', () => {
      const cases = [
        {
          input: {
            stackHash: null,
            origins: [
              apiOrigin,
              webOrigin,
            ],
          },
          expected: {
            source: 'installed-origins',
            topology: 'spa',
            layout: 'multi-repo',
            backend: 'acme-api',
            frontends: ['acme-web'],
            defaultProtocol: 'graphql@1',
          },
        },
        {
          input: {
            stackHash: null,
            origins: [
              appOrigin,
            ],
          },
          expected: {
            source: 'installed-origins',
            topology: 'spa',
            layout: 'multi-repo',
            backend: 'acme-app',
            frontends: [],
            defaultProtocol: 'rest@1',
          },
        },
        {
          input: {
            stackHash: null,
            origins: [],
          },
          expected: {
            source: 'installed-origins',
            topology: 'spa',
            layout: 'multi-repo',
            backend: null,
            frontends: [],
            defaultProtocol: null,
          },
        },
        {
          input: {
            stackHash: {
              schemaVersion: 1,
              topology: 'spa',
              backend: 'acme-api',
              frontends: ['acme-web'],
              defaultProtocol: 'graphql@1',
              layout: 'shared-repo',
            },
            origins: [
              apiOrigin,
              webOrigin,
            ],
          },
          expected: {
            source: 'hora.stack.json',
            topology: 'spa',
            layout: 'shared-repo',
            backend: 'acme-api',
            frontends: ['acme-web'],
            defaultProtocol: 'graphql@1',
          },
        },
      ]

      test.each(cases)('stackHash: $input.stackHash', ({ input, expected }) => {
        const stack = ResolvedStack.create(input)

        const received = stack.toHash()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('ResolvedStack', () => {
  describe('#collectProblems()', () => {
    const apiOrigin = {
      name: 'acme-api',
      role: 'backend',
      package: 'acme-api-package',
      serves: ['graphql@1'],
      consumes: [],
      defaultProtocol: 'graphql@1',
    }
    const webOrigin = {
      name: 'acme-web',
      role: 'frontend',
      package: 'acme-web-package',
      serves: [],
      consumes: ['graphql@1'],
      defaultProtocol: 'graphql@1',
    }
    const stackHash = {
      schemaVersion: 1,
      topology: 'spa',
      backend: 'acme-api',
      frontends: ['acme-web'],
      defaultProtocol: 'graphql@1',
      layout: 'shared-repo',
    }

    describe('should collect what the origins lack for the stack', () => {
      const cases = [
        {
          input: {
            stackHash: null,
            origins: [
              apiOrigin,
              webOrigin,
            ],
          },
          expected: [],
        },
        {
          input: {
            stackHash: null,
            origins: [
              apiOrigin,
              {
                ...apiOrigin,
                name: 'acme-other',
              },
            ],
          },
          expected: [
            'More than one backend origin is installed (acme-api, acme-other). Name the one to use in hora.stack.json',
          ],
        },
        {
          input: {
            stackHash,
            origins: [
              apiOrigin,
              webOrigin,
            ],
          },
          expected: [],
        },
        {
          input: {
            stackHash,
            origins: [
              webOrigin,
            ],
          },
          expected: [
            'acme-api is not an installed origin',
          ],
        },
      ]

      test.each(cases)('stackHash: $input.stackHash, expected: $expected', ({ input, expected }) => {
        const stack = ResolvedStack.create(input)

        const received = stack.collectProblems()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('ResolvedStack', () => {
  describe('#collectOriginsByRole()', () => {
    const apiOrigin = {
      name: 'acme-api',
      role: 'backend',
    }
    const webOrigin = {
      name: 'acme-web',
      role: 'frontend',
    }
    const rowOrigin = {
      name: 'acme-row',
      role: null,
    }

    describe('should collect the origins of the role', () => {
      const cases = [
        {
          input: {
            role: 'backend',
          },
          expected: [apiOrigin],
        },
        {
          input: {
            role: 'frontend',
          },
          expected: [webOrigin],
        },
        {
          input: {
            role: 'worker',
          },
          expected: [],
        },
      ]

      test.each(cases)('role: $input.role', ({ input, expected }) => {
        const stack = ResolvedStack.create({
          stackHash: null,
          origins: [
            apiOrigin,
            webOrigin,
            rowOrigin,
          ],
        })

        const received = stack.collectOriginsByRole(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('ResolvedStack', () => {
  describe('#collectInstalledProblems()', () => {
    const apiOrigin = {
      name: 'acme-api',
      role: 'backend',
      package: 'acme-api-package',
      serves: ['graphql@1'],
      consumes: [],
      defaultProtocol: 'graphql@1',
    }
    const webOrigin = {
      name: 'acme-web',
      role: 'frontend',
      package: 'acme-web-package',
      serves: [],
      consumes: ['rest@1'],
      defaultProtocol: null,
    }
    const appOrigin = {
      name: 'acme-app',
      role: 'fullstack',
      package: 'acme-app-package',
      serves: ['graphql@1'],
      consumes: [],
      defaultProtocol: 'graphql@1',
    }

    describe('should collect why the installed origins cannot make a stack', () => {
      const cases = [
        {
          input: {
            origins: [
              apiOrigin,
              webOrigin,
            ],
          },
          expected: [
            'graphql@1 is not consumed by acme-web, a frontend',
          ],
        },
        {
          input: {
            origins: [
              appOrigin,
              webOrigin,
            ],
          },
          expected: [
            'graphql@1 is not consumed by acme-web, a frontend',
          ],
        },
        {
          input: {
            origins: [
              apiOrigin,
              {
                ...apiOrigin,
                name: 'acme-other',
              },
            ],
          },
          expected: [
            'More than one backend origin is installed (acme-api, acme-other). Name the one to use in hora.stack.json',
          ],
        },
        {
          input: {
            origins: [
              {
                ...apiOrigin,
                defaultProtocol: null,
              },
              webOrigin,
            ],
          },
          expected: [],
        },
        {
          input: {
            origins: [
              appOrigin,
            ],
          },
          expected: [],
        },
      ]

      test.each(cases)('origins: $input.origins', ({ input, expected }) => {
        const stack = ResolvedStack.create({
          stackHash: null,
          origins: input.origins,
        })

        const received = stack.collectInstalledProblems()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('ResolvedStack', () => {
  describe('#buildInstalledHash()', () => {
    const apiOrigin = {
      name: 'acme-api',
      role: 'backend',
      defaultProtocol: 'graphql@1',
    }
    const webOrigin = {
      name: 'acme-web',
      role: 'frontend',
      defaultProtocol: null,
    }
    const appOrigin = {
      name: 'acme-app',
      role: 'fullstack',
      defaultProtocol: 'rest@1',
    }

    describe('should build the stack of the installed origins', () => {
      const cases = [
        {
          input: {
            origins: [
              apiOrigin,
              webOrigin,
            ],
          },
          expected: {
            source: 'installed-origins',
            topology: 'spa',
            layout: 'multi-repo',
            backend: 'acme-api',
            frontends: ['acme-web'],
            defaultProtocol: 'graphql@1',
          },
        },
        {
          input: {
            origins: [
              appOrigin,
              webOrigin,
            ],
          },
          expected: {
            source: 'installed-origins',
            topology: 'spa',
            layout: 'multi-repo',
            backend: 'acme-app',
            frontends: ['acme-web'],
            defaultProtocol: 'rest@1',
          },
        },
        {
          input: {
            origins: [
              webOrigin,
            ],
          },
          expected: {
            source: 'installed-origins',
            topology: 'spa',
            layout: 'multi-repo',
            backend: null,
            frontends: ['acme-web'],
            defaultProtocol: null,
          },
        },
      ]

      test.each(cases)('origins: $input.origins', ({ input, expected }) => {
        const stack = ResolvedStack.create({
          stackHash: null,
          origins: input.origins,
        })

        const received = stack.buildInstalledHash()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('ResolvedStack', () => {
  describe('#decideInstalledBackend()', () => {
    const apiOrigin = {
      name: 'acme-api',
      role: 'backend',
    }
    const webOrigin = {
      name: 'acme-web',
      role: 'frontend',
    }
    const appOrigin = {
      name: 'acme-app',
      role: 'fullstack',
    }
    const otherAppOrigin = {
      name: 'acme-other',
      role: 'fullstack',
    }
    const rowOrigin = {
      name: 'acme-row',
      role: null,
    }

    describe('should decide the backend origin, else the sole fullstack origin', () => {
      const cases = [
        {
          input: {
            origins: [
              apiOrigin,
              webOrigin,
            ],
          },
          expected: apiOrigin,
        },
        {
          input: {
            origins: [
              appOrigin,
              apiOrigin,
              webOrigin,
            ],
          },
          expected: apiOrigin,
        },
        {
          input: {
            origins: [
              appOrigin,
            ],
          },
          expected: appOrigin,
        },
        {
          input: {
            origins: [
              appOrigin,
              webOrigin,
              rowOrigin,
            ],
          },
          expected: appOrigin,
        },
      ]

      test.each(cases)('origins: $input.origins', ({ input, expected }) => {
        const stack = ResolvedStack.create({
          stackHash: null,
          origins: input.origins,
        })

        const received = stack.decideInstalledBackend()

        expect(received)
          .toBe(expected)
      })
    })

    describe('should be null without a backend origin or a sole fullstack origin', () => {
      const cases = [
        {
          input: {
            origins: [
              appOrigin,
              otherAppOrigin,
              webOrigin,
            ],
          },
        },
        {
          input: {
            origins: [
              webOrigin,
              rowOrigin,
            ],
          },
        },
        {
          input: {
            origins: [],
          },
        },
      ]

      test.each(cases)('origins: $input.origins', ({ input }) => {
        const stack = ResolvedStack.create({
          stackHash: null,
          origins: input.origins,
        })

        const received = stack.decideInstalledBackend()

        expect(received)
          .toBeNull()
      })
    })
  })
})

describe('ResolvedStack', () => {
  describe('#collectFileProblems()', () => {
    const apiOrigin = {
      name: 'acme-api',
      role: 'backend',
      package: 'acme-api-package',
      serves: ['graphql@1'],
      consumes: [],
    }
    const webOrigin = {
      name: 'acme-web',
      role: 'frontend',
      package: 'acme-web-package',
      serves: [],
      consumes: ['graphql@1'],
    }

    describe('should collect what the file names that the origins cannot meet', () => {
      const cases = [
        {
          input: {
            stackHash: {
              backend: 'acme-api',
              frontends: ['acme-web'],
              defaultProtocol: 'graphql@1',
            },
          },
          expected: [],
        },
        {
          input: {
            stackHash: {
              backend: 'acme-api',
              frontends: ['acme-api'],
              defaultProtocol: 'graphql@1',
            },
          },
          expected: [
            'acme-api is the frontend in hora.stack.json, and its role is backend',
            'graphql@1 is not consumed by acme-api, a frontend',
          ],
        },
      ]

      test.each(cases)('stackHash: $input.stackHash', ({ input, expected }) => {
        const stack = ResolvedStack.create({
          stackHash: input.stackHash,
          origins: [
            apiOrigin,
            webOrigin,
          ],
        })

        const received = stack.collectFileProblems()

        expect(received)
          .toEqual(expected)
      })
    })

    describe('should check the stack hash it is given before the own one', () => {
      test('should use the argument', () => {
        const stack = ResolvedStack.create({
          stackHash: {
            backend: 'acme-api',
            frontends: ['acme-web'],
            defaultProtocol: null,
          },
          origins: [
            apiOrigin,
            webOrigin,
          ],
        })

        const received = stack.collectFileProblems({
          stackHash: {
            backend: 'acme-missing',
            frontends: [],
            defaultProtocol: null,
          },
        })

        expect(received)
          .toEqual([
            'acme-missing is not an installed origin',
          ])
      })
    })
  })
})

describe('ResolvedStack', () => {
  describe('#collectNamedOriginProblems()', () => {
    const origins = [
      {
        name: 'acme-api',
        role: 'backend',
      },
      {
        name: 'acme-row',
        role: null,
      },
    ]

    describe('should collect what one named origin lacks for its role', () => {
      const cases = [
        {
          input: {
            name: 'acme-api',
            role: 'backend',
          },
          expected: [],
        },
        {
          input: {
            name: 'acme-row',
            role: 'frontend',
          },
          expected: [],
        },
        {
          input: {
            name: 'acme-api',
            role: 'frontend',
          },
          expected: [
            'acme-api is the frontend in hora.stack.json, and its role is backend',
          ],
        },
        {
          input: {
            name: 'acme-missing',
            role: 'backend',
          },
          expected: [
            'acme-missing is not an installed origin',
          ],
        },
      ]

      test.each(cases)('name: $input.name, role: $input.role', ({ input, expected }) => {
        const stack = ResolvedStack.create({
          stackHash: null,
          origins,
        })

        const received = stack.collectNamedOriginProblems(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('ResolvedStack', () => {
  describe('#collectProtocolProblems()', () => {
    const apiOrigin = {
      name: 'acme-api',
      role: 'backend',
      package: 'acme-api-package',
      serves: ['graphql@1'],
      consumes: [],
    }
    const webOrigin = {
      name: 'acme-web',
      role: 'frontend',
      package: 'acme-web-package',
      serves: [],
      consumes: ['graphql@1'],
    }
    const rowOrigin = {
      name: 'acme-row',
      role: null,
      package: null,
      serves: [],
      consumes: [],
    }

    describe('should collect where the default protocol is not served or consumed', () => {
      const cases = [
        {
          input: {
            stackHash: {
              backend: 'acme-api',
              frontends: ['acme-web'],
              defaultProtocol: 'graphql@1',
            },
          },
          expected: [],
        },
        {
          input: {
            stackHash: {
              backend: 'acme-api',
              frontends: ['acme-web'],
              defaultProtocol: 'json-rpc@1',
            },
          },
          expected: [
            'json-rpc@1 is not served by acme-api, the backend',
            'json-rpc@1 is not consumed by acme-web, a frontend',
          ],
        },
        {
          input: {
            stackHash: {
              backend: 'acme-api',
              frontends: ['acme-row'],
              defaultProtocol: 'json-rpc@1',
            },
          },
          expected: [
            'json-rpc@1 is not served by acme-api, the backend',
          ],
        },
        {
          input: {
            stackHash: {
              backend: 'acme-api',
              frontends: ['acme-web'],
              defaultProtocol: null,
            },
          },
          expected: [],
        },
      ]

      test.each(cases)('stackHash: $input.stackHash', ({ input, expected }) => {
        const stack = ResolvedStack.create({
          stackHash: input.stackHash,
          origins: [
            apiOrigin,
            webOrigin,
            rowOrigin,
          ],
        })

        const received = stack.collectProtocolProblems()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})
