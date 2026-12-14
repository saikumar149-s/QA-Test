const cred = (envUser: string, envPass: string, user: string, pass: string) => ({
  user: process.env[envUser] ?? user,
  pass: process.env[envPass] ?? pass,
})

export const config = {
  apiUrl: process.env.API_URL ?? 'http://localhost:8000',
  users: {
    alice: cred('ALICE_USER', 'ALICE_PASS', 'alice', 'alice'),
    bob: cred('BOB_USER', 'BOB_PASS', 'bob', 'bob'),
    admin: cred('ADMIN_USER', 'ADMIN_PASS', 'admin', 'admin'),
  },
  // Postgres used by the API under test (podman container day4-db-1, port 5433)
  db: {
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5433),
    name: process.env.DB_NAME ?? 'chairbnb',
    user: process.env.DB_USER ?? 'postgres',
    pass: process.env.DB_PASSWORD ?? 'example',
  },
}
 