/*
Copyright 2020 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/

const Command = require('../../src/commands/report')
const { stdout } = require('stdout-stderr')
const envinfo = require('envinfo')
jest.mock('envinfo')
const open = jest.fn()
jest.unstable_mockModule('open', () => ({ default: open }))

test('exports', async () => {
  expect(typeof Command).toEqual('function')
})

test('description', async () => {
  expect(Command.description).toBeDefined()
})

test('flags', async () => {
  expect(Command.flags).toBeDefined()
})

test('aliases', async () => {
  expect(Command.aliases).toBeDefined()
})

describe('instance methods', () => {
  let command

  beforeEach(() => {
    command = new Command([])
    envinfo.run.mockResolvedValue('ok')
    open.mockResolvedValue('mkay')
  })

  describe('run', () => {
    test('exists', async () => {
      expect(command.run).toBeInstanceOf(Function)
    })

    test('calls envinfo.run for bugs (object)', () => {
      command.argv = []
      command.config = { runHook: jest.fn().mockResolvedValue({ successes: [], failures: [] }), pjson: { bugs: { url: 'some-link' } } }
      return command.run()
        .then(() => {
          expect(envinfo.run).toHaveBeenCalledWith(expect.objectContaining({
            Binaries: expect.any(Array),
            System: expect.any(Array),
            Virtualization: expect.any(Array),
            npmGlobalPackages: expect.any(Array)
          }), expect.objectContaining({
            console: false
          }))
          expect(stdout.output).toMatch('')
          expect(open).toHaveBeenCalled()
        })
    })

    test('calls envinfo.run for bugs (string)', () => {
      command.argv = []
      command.config = { runHook: jest.fn().mockResolvedValue({ successes: [], failures: [] }), pjson: { bugs: 'some-link' } }
      return command.run()
        .then(() => {
          expect(envinfo.run).toHaveBeenCalledWith(expect.objectContaining({
            Binaries: expect.any(Array),
            System: expect.any(Array),
            Virtualization: expect.any(Array),
            npmGlobalPackages: expect.any(Array)
          }), expect.objectContaining({
            console: false
          }))
          expect(stdout.output).toMatch('')
          expect(open).toHaveBeenCalled()
        })
    })

    test('does not call envinfo.run for feature', () => {
      command.argv = ['-f']
      command.config = { runHook: jest.fn().mockResolvedValue({ successes: [], failures: [] }), pjson: { bugs: { url: 'some-link' } } }
      return command.run().then(() => {
        expect(envinfo.run).not.toHaveBeenCalled()
        expect(open).toHaveBeenCalled()
        expect(stdout.output).toMatch('')
      })
    })

    test('warns if the browser cannot be opened', async () => {
      command.argv = ['-f']
      command.config = { runHook: jest.fn().mockResolvedValue({ successes: [], failures: [] }), pjson: { bugs: { url: 'some-link' } } }
      command.warn = jest.fn()
      open.mockRejectedValueOnce(new Error('spawn xdg-open ENOENT'))
      await command.run()
      expect(open).toHaveBeenCalled()
      expect(command.warn).toHaveBeenCalledWith('Could not open browser: spawn xdg-open ENOENT')
    })

    test('outputs error if cli package.json does not define a bugs.url', async () => {
      command.argv = []
      command.config = { runHook: jest.fn().mockResolvedValue({ successes: [], failures: [] }), pjson: { bugs: { } } }
      command.error = jest.fn(() => { throw new Error('Bang bang there goes your heart') })
      const unexpectedError = new Error('it should not reach here')

      let e
      try {
        await command.run()
        throw unexpectedError
      } catch (err) {
        e = err
      }

      expect(e).not.toEqual(unexpectedError)
      expect(envinfo.run).not.toHaveBeenCalled()
      expect(stdout.output).toMatch('')
      expect(command.error).toHaveBeenCalled()
      expect(open).not.toHaveBeenCalled()
    })
  })
})
