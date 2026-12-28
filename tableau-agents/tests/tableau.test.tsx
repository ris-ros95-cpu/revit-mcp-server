import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'tableau-agents',
  component: 'Pane',
  requestId: 'tableau-agents',
  props: {
    title: 'Tableau agents', isFocused: false, bodyColumns: 60, placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 }, view: {},
  },
} as const

test('un sous-agent simple part sur Haiku et apparaît dans le panneau', async ($, on) => {
  on('agent.spawn', (_, e) => ({ model: e.model ?? 'claude-opus-5-5', agentId: 'a1' }))
  on('tool.call', () => ({ result: {} }))
  on('clock.now', () => ({ value: 1000 }))

  const res = await $.agent.spawn({
    tool_use_id: 't1', prompt: 'lis le fichier README', description: 'Lire README',
    subagentType: 'Explore', provider: { plugin: 'engine', tier: 'core' }, parentModel: 'claude-opus-5-5',
  } as never)
  expect((res as { model: string }).model).toBe('haiku')

  for (const surface of ['terminal', 'desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect(await ui.find({ type: 'Text', text: /Explore · Haiku/ })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /Dernier choix/ })).toBeTruthy()
    await ui.unmount()
  }
})

test('une demande de refactor part sur Opus', async ($, on) => {
  on('agent.spawn', (_, e) => ({ model: e.model ?? 'x', agentId: 'a2' }))
  on('clock.now', () => ({ value: 1000 }))
  const res = await $.agent.spawn({
    tool_use_id: 't2', prompt: 'refactor complet du module paiement', description: 'Refactor',
    subagentType: 'general-purpose', provider: { plugin: 'engine', tier: 'core' }, parentModel: 'x',
  } as never)
  expect((res as { model: string }).model).toBe('opus')
})

const SPAWN = { provider: { plugin: 'engine', tier: 'core' }, parentModel: 'x' } as const

test('une demande courte sans mot clé part sur Sonnet', async ($, on) => {
  on('agent.spawn', (_, e) => ({ model: e.model ?? 'x', agentId: 'a3' }))
  on('clock.now', () => ({ value: 1000 }))
  const res = await $.agent.spawn({ tool_use_id: 't3', prompt: 'ajoute un bouton au panneau', description: 'Ajout bouton', subagentType: 'general-purpose', ...SPAWN } as never)
  expect((res as { model: string }).model).toBe('sonnet')
})

test('le mot outils ne déclenche plus Haiku', async ($, on) => {
  on('agent.spawn', (_, e) => ({ model: e.model ?? 'x', agentId: 'a4' }))
  on('clock.now', () => ({ value: 1000 }))
  const res = await $.agent.spawn({ tool_use_id: 't4', prompt: 'vérifie les outils disponibles', description: 'Outils', subagentType: 'general-purpose', ...SPAWN } as never)
  expect((res as { model: string }).model).toBe('sonnet')
})

test('un bug part sur Opus', async ($, on) => {
  on('agent.spawn', (_, e) => ({ model: e.model ?? 'x', agentId: 'a5' }))
  on('clock.now', () => ({ value: 1000 }))
  const res = await $.agent.spawn({ tool_use_id: 't5', prompt: 'corrige le bug de timeout', description: 'Bug', subagentType: 'general-purpose', ...SPAWN } as never)
  expect((res as { model: string }).model).toBe('opus')
})

test('une faute reste sur Haiku', async ($, on) => {
  on('agent.spawn', (_, e) => ({ model: e.model ?? 'x', agentId: 'a6' }))
  on('clock.now', () => ({ value: 1000 }))
  const res = await $.agent.spawn({ tool_use_id: 't6', prompt: 'corrige la faute dans le README', description: 'Faute', subagentType: 'general-purpose', ...SPAWN } as never)
  expect((res as { model: string }).model).toBe('haiku')
})
