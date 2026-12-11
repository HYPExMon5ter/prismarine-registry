const nmp = require('minecraft-protocol')
const { startServer } = require('./downloadMcpcServer')
const debug = require('debug')('prismarine-registry')

const PACKET_TIMEOUT = 30000

// Joins a vanilla server and calls `cb` with each packet in `names`, until every one has arrived
async function collectPackets (version, names = ['login'], cb) {
  const server = await startServer(version, 25569)
  console.log('Started server')

  let client
  let timeout
  try {
    client = nmp.createClient({
      version,
      host: 'localhost',
      port: 25569,
      username: 'test'
    })

    client.on('connect', () => console.log('[client] Client connected'))
    client.on('packet', (data, { name }) => debug('[client] -> ', name))

    await new Promise((resolve, reject) => {
      const missing = new Set(names)
      timeout = setTimeout(() => reject(new Error(`Did not receive ${[...missing].join(', ')}`)), PACKET_TIMEOUT)
      client.on('error', reject)
      client.on('end', (reason) => reject(new Error(`Client disconnected: ${reason}`)))

      for (const name of names) {
        client.on(name, (packet) => {
          try {
            cb(name, packet)
          } catch (err) {
            return reject(err)
          }
          missing.delete(name)
          if (missing.size === 0) resolve()
        })
      }
    })
  } finally {
    clearTimeout(timeout)
    console.log('Stopping server')
    client?.end()
    await server.stop()
  }
}

module.exports = collectPackets
