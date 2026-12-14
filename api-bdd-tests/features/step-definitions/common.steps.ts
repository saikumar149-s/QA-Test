import { Given, When, Then } from '@cucumber/cucumber'
import assert from 'node:assert/strict'
import { ApiWorld } from '../support/world'

Given('I am logged in as {string}', async function (this: ApiWorld, role: string) {
  await this.loginAs(role)
})

When('I send a GET request to {string}', async function (this: ApiWorld, path: string) {
  await this.send('GET', path)
})

When('I send a POST request to {string} with body:', async function (this: ApiWorld, path: string, doc: string) {
  await this.send('POST', path, JSON.parse(doc))
})

When('I send a DELETE request to {string}', async function (this: ApiWorld, path: string) {
  await this.send('DELETE', path)
})

Then('the response status is {int}', function (this: ApiWorld, code: number) {
  assert.equal(this.status, code)
})

Then('the response field {string} equals {string}', function (this: ApiWorld, field: string, value: string) {
  assert.equal(this.body[field], value)
})
 