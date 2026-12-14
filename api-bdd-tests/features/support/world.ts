import { World, setWorldConstructor, IWorldOptions } from '@cucumber/cucumber'
import axios, { AxiosInstance, Method } from 'axios'
import { config } from './config'

export class ApiWorld extends World {
  client: AxiosInstance // the client of the identity acting right now
  status = 0
  body: any = undefined
  payload: any = undefined // request body prepared by a step, sent by "with the payload"
  createdId: number | undefined // id of the booking this scenario created, kept after DELETE empties body
  uid = '' // unique suffix per scenario, set in the Before hook (hooks.ts)

  // Multiple identities per scenario: one client (one Bearer token) each.
  // `client` always points at the identity that logged in last, so existing
  // steps keep working unchanged.
  clients: Record<string, AxiosInstance> = {}
  currentIdentity = ''
  createdBookings: { id: number; by: string }[] = [] // creator recorded for the After hook cleanup

  constructor(options: IWorldOptions) {
    super(options)
    this.client = axios.create({
      baseURL: config.apiUrl,
      headers: { 'Content-Type': 'application/json' },
      validateStatus: () => true, // don't throw on 4xx/5xx
    })
  }

  async send(method: Method, url: string, data?: unknown) {
    const res = await this.client.request({ method, url, data })
    this.status = res.status
    this.body = res.data
  }

  // Posts credentials and stores a dedicated client for this identity,
  // then makes it the current one (subsequent steps act as this identity).
  async loginAs(identity: string) {
    const creds = config.users[identity as keyof typeof config.users]
    if (!creds) {
      throw new Error(`Unknown identity "${identity}". Known identities: ${Object.keys(config.users).join(', ')}`)
    }
    const client = axios.create({
      baseURL: config.apiUrl,
      headers: { 'Content-Type': 'application/json' },
      validateStatus: () => true,
    })
    const res = await client.post('/login', { username: creds.user, password: creds.pass })
    const token = res.data?.access_token ?? res.data?.token
    if (!token) {
      throw new Error(`No token in /login response for "${identity}": ${JSON.stringify(res.data)}`)
    }
    client.defaults.headers.common['Authorization'] = `Bearer ${token}`
    this.clients[identity] = client
    this.currentIdentity = identity
    this.client = client
  }
}
setWorldConstructor(ApiWorld)
 