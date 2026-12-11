const buildIndexFromArray = require('../indexer')

module.exports = (data) => {
  function loadItemStates (itemStates) {
    const items = []
    for (const item of itemStates) {
      const name = item.name.replace('minecraft:', '')
      const entry = { ...data.itemsByName[name], name, id: item.runtime_id, componentBased: item.component_based }
      // 1.21.60+
      if (item.version !== undefined) Object.assign(entry, { version: item.version, nbt: item.nbt })
      items.push(entry)
    }
    data.itemsArray = items
    data.items = buildIndexFromArray(data.itemsArray, 'id')
    data.itemsByName = buildIndexFromArray(data.itemsArray, 'name')
  }
  function loadHashedRuntimeIds (registry) {
    data.blocksByRuntimeId = {}
    const Block = require('prismarine-block')(registry)
    for (let i = 0; i < data.blockStates.length; i++) {
      const { name, states } = data.blockStates[i]
      const hash = Block.getHash(name, states)
      data.blocksByRuntimeId[hash] = { stateId: i, ...data.blocksByStateId[i] }
    }
  }
  function loadRuntimeIds () {
    data.blocksByRuntimeId = {}
    for (let i = 0; i < data.blockStates.length; i++) {
      data.blocksByRuntimeId[i] = { stateId: i, ...data.blocksByStateId[i] }
    }
  }

  return {
    handleStartGame (packet) {
      // 1.21.60 moved the item states to the item_registry packet
      if (packet.itemstates) loadItemStates(packet.itemstates)
      if (this.supportFeature('blockHashes') && packet.block_network_ids_are_hashes) {
        loadHashedRuntimeIds(this)
      } else {
        loadRuntimeIds()
      }
    },

    handleItemRegistry (packet) {
      loadItemStates(packet.itemstates)
    },

    writeItemStates () {
      const itemstates = []
      for (const item of data.itemsArray) {
        // Custom items with different namespaces can also be in the palette
        let [ns, name] = item.name.split(':')
        if (!name) {
          name = ns
          ns = 'minecraft'
        }

        const itemstate = { name: `${ns}:${name}`, runtime_id: item.id, component_based: item.componentBased ?? ns !== 'minecraft' }
        // 1.21.60+
        if (item.version !== undefined) Object.assign(itemstate, { version: item.version, nbt: item.nbt })
        itemstates.push(itemstate)
      }

      return itemstates
    }
  }
}
