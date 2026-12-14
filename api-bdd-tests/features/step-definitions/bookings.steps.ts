import { Given, When, Then } from '@cucumber/cucumber'
import assert from 'node:assert/strict'
import { ApiWorld } from '../support/world'
import { query } from '../support/db'

// Bookings must fall between today and today + 14 days, so dates are computed at runtime
// instead of being hard-coded (a fixed date would expire and make the suite flaky).
function dateInDays(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// Every creating scenario must use its OWN space: two concurrent scenarios
// (parallel run) booking the same space/date/hours would race into a 409.
function buildPayload(spaceId: number, startHour: number, endHour: number, uid: string) {
  return {
    space_id: spaceId,
    start_date: dateInDays(5),
    start_hour: startHour,
    end_hour: endHour,
    notes: `bdd-${uid}`, // unique per scenario (uid set in the Before hook)
  }
}

Given('I have a valid booking payload', function (this: ApiWorld) {
  this.payload = buildPayload(4, 11, 12, this.uid) // ROOM-B
})

Given('I have a valid booking payload for space {int}', function (this: ApiWorld, spaceId: number) {
  this.payload = buildPayload(spaceId, 11, 12, this.uid)
})

Given('I have a booking payload with hours {int} to {int}', function (this: ApiWorld, start: number, end: number) {
  this.payload = buildPayload(4, start, end, this.uid) // never created: always rejected with 422
})

When('I send a POST request to {string} with the payload', async function (this: ApiWorld, path: string) {
  assert.ok(this.payload, 'no payload prepared — run "I have a valid booking payload" first')
  await this.send('POST', path, this.payload)
  // Record id + creator straight away so the After hook can clean up
  // (as the creator!) even if a later assert fails or the scenario
  // switched to another identity.
  if (this.status === 201 && typeof this.body?.id === 'number') {
    this.createdBookings.push({ id: this.body.id, by: this.currentIdentity })
  }
})

When('I delete the booking I just created', async function (this: ApiWorld) {
  assert.ok(this.body?.id, 'expected the previous response to contain a booking id')
  this.createdId = this.body.id
  await this.send('DELETE', `/bookings/${this.body.id}`)
})

Then('the booking exists in the database with status {string}', async function (this: ApiWorld, status: string) {
  // After a DELETE the response body is the error/success payload, so fall back
  // to the id saved by the delete step.
  const id = this.createdId ?? this.body?.id
  assert.ok(id, 'expected a booking id (from the create response or the delete step)')
  const rows = await query<{
    id: number
    status: string
    space_id: number
    start_hour: number
    end_hour: number
    notes: string | null
  }>('SELECT id, status, space_id, start_hour, end_hour, notes FROM bookings WHERE id = $1', [id])
  assert.equal(rows.length, 1, `booking ${id} not found in the database`)
  assert.equal(rows[0].status, status)
  assert.equal(rows[0].space_id, this.payload.space_id)
  assert.equal(rows[0].start_hour, this.payload.start_hour)
  assert.equal(rows[0].end_hour, this.payload.end_hour)
  assert.equal(rows[0].notes, this.payload.notes) // unique per-scenario data round-trips to the DB
})

Then('the booking is released in the database', async function (this: ApiWorld) {
  assert.ok(this.createdId, 'no booking id stored — run "I delete the booking I just created" first')
  // The API soft-deletes: the row stays, but its status flips to "released"
  const rows = await query<{ status: string }>('SELECT status FROM bookings WHERE id = $1', [this.createdId])
  assert.equal(rows.length, 1, `booking ${this.createdId} missing — expected a soft delete`)
  assert.equal(rows[0].status, 'released')
})
 