/* eslint-env mocha */

const assert = require('assert')
const Registry = require('prismarine-registry')

const oldState = { name: 'minecraft:stone', runtime_id: 900, component_based: false }
const newState = { name: 'minecraft:stone', runtime_id: 900, component_based: true, version: 'none', nbt: { type: 'compound', name: '', value: {} } }
const customState = { ...newState, name: 'test:custom', runtime_id: 901, version: 'data_driven' }

describe('bedrock item ids', () => {
  it('are in start_game before 1.21.60', () => {
    const registry = Registry('bedrock_1.21.50')
    registry.handleStartGame({ itemstates: [oldState] })
    assert.strictEqual(registry.itemsByName.stone.id, 900)
    assert.strictEqual(registry.items[900].displayName, 'Stone')
    assert.deepStrictEqual(registry.writeItemStates(), [oldState])
  })

  it('are in item_registry from 1.21.60 on', () => {
    const registry = Registry('bedrock_1.21.60')
    const { id } = registry.itemsByName.stone
    registry.handleStartGame({})
    assert.strictEqual(registry.itemsByName.stone.id, id)
    registry.handleItemRegistry({ itemstates: [newState, customState] })
    assert.strictEqual(registry.itemsByName.stone.id, 900)
    assert.strictEqual(registry.items[901].name, 'test:custom')
    assert.deepStrictEqual(registry.writeItemStates(), [newState, customState])
  })
})
