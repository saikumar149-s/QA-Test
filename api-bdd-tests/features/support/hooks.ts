import { Before, After } from '@cucumber/cucumber'
import { ApiWorld } from './world'

// Per-scenario setup

Before(async function (this: ApiWorld) {
  this.uid = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
})

// Per-scenario cleanup: release any booking this scenario created and left
// behind, so reruns always start clean — even when a step failed midway.

After(async function (this: ApiWorld) {
  for (const rec of this.createdBookings) {
    const client = this.clients[rec.by] ?? this.client
    await client.request({ method: 'DELETE', url: `/bookings/${rec.id}` })
  }
  this.createdBookings = []
})
 