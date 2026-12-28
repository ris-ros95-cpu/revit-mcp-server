import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Activity, AgentRow, RouteChoice, RouteMode, Usage } from '../types'

const PANE = 'tableau-agents'
const TITLE = 'Tableau agents'

const agents = atom({ plugin: 'tableau-agents', key: 'agents' } as const, [] as AgentRow[], { shape: 'agents-1' })
const mode = atom({ plugin: 'tableau-agents', key: 'mode' } as const, 'auto' as RouteMode)
const choices = atom({ plugin: 'tableau-agents', key: 'choices' } as const, [] as RouteChoice[], { shape: 'choices-1' })
const EMPTY: Activity = {
  prompts: 0, turns: 0, tools: 0, reads: 0, edits: 0, commands: 0,
  agents: 0, tasksOpen: 0, tasksDone: 0, haikuTurns: 0, sonnetTurns: 0, opusTurns: 0,
}
const activity = atom({ plugin: 'tableau-agents', key: 'activity' } as const, EMPTY, { shape: 'activity-1' })
const usage = atom({ plugin: 'tableau-agents', key: 'usage' } as const, { limits: [] } as Usage, { shape: 'usage-1' })
const now = atom({ plugin: 'tableau-agents', key: 'now' } as const, 0)

// ---------- Routeur ----------

const HARD = [
  'planifi', 'plan ', 'architect', 'refactor', 'refacto', 'débog', 'debog', 'debug',
  'migr', 'concevoir', 'conception', 'stratég', 'strateg', 'optimis', 'optimiz',
  'sécurité', 'securite', 'security', 'audit', 'implément', 'implement', 'from scratch',
  'de zéro', 'ne marche pas', 'ne fonctionne pas', 'crash', 'race condition', 'fuite mémoire',
  'performance', 'investig', 'analyse en profondeur', 'tout le projet', 'whole codebase',
  'design', 'system', 'complexe', 'complex', 'bug', 'calcul', 'dimension', 'sélectivit', 'selectivit', 'câble', 'cable',
]
const EASY = [
  'corrige la faute', 'faute', 'typo', 'orthographe', 'renomme', 'rename', 'lis ', 'lire ',
  'read ', 'affiche', 'montre', 'show ', 'liste', 'list ', "c'est quoi", "qu'est-ce",
  'what is', 'formate', 'format ', 'traduis', 'translate', 'combien', 'où est', 'where is',
  'ouvre', 'open ', 'cat ',
]

type Pick = { model?: 'haiku' | 'sonnet' | 'opus'; reason: string }

function classify(text: string): Pick {
  const t = text.toLowerCase()
  const hard = HARD.filter(k => t.includes(k))
  const easy = EASY.filter(k => t.includes(k))
  if (t.length > 600) return { model: 'opus', reason: 'demande longue (> 600 car.)' }
  if (hard.length > 0) return { model: 'opus', reason: `difficile: « ${(hard[0] ?? '').trim()} »` }
  if (easy.length > 0) return { model: 'haiku', reason: `facile: « ${(easy[0] ?? '').trim()} »` }
  return { model: 'sonnet', reason: 'défaut: Sonnet' }
}

function decide(m: RouteMode, text: string): Pick {
  if (m === 'off') return { reason: 'routeur désactivé' }
  if (m === 'haiku') return { model: 'haiku', reason: 'forcé: Haiku' }
  if (m === 'sonnet') return { model: 'sonnet', reason: 'forcé: Sonnet' }
  if (m === 'opus') return { model: 'opus', reason: 'forcé: Opus' }
  return classify(text)
}

// Préfixe ponctuel en début de message: "!haiku ..." ou "!opus ..."
const FORCE = /^\s*!(haiku|sonnet|opus|auto)\b\s*/i

// ---------- Utilitaires ----------

function short(s: string, n: number): string {
  const one = s.replace(/\s+/g, ' ').trim()
  return one.length > n ? `${one.slice(0, n - 1)}…` : one
}

function duration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  return m < 60 ? `${m}m${String(s % 60).padStart(2, '0')}` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`
}

function modelName(id: string): string {
  const t = id.toLowerCase()
  if (t.includes('haiku')) return 'Haiku'
  if (t.includes('opus')) return 'Opus'
  if (t.includes('sonnet')) return 'Sonnet'
  if (t.includes('fable')) return 'Fable'
  return id || '?'
}

function describe(tool: string, args: Record<string, unknown>): string {
  const pick = (k: string) => (typeof args[k] === 'string' ? (args[k] as string) : '')
  const target =
    pick('file_path') || pick('path') || pick('pattern') || pick('command') ||
    pick('description') || pick('url') || pick('query') || pick('prompt')
  return short(target ? `${tool}: ${target}` : tool, 70)
}

const READS = new Set(['Read', 'Glob', 'Grep', 'NotebookRead'])
const EDITS = new Set(['Edit', 'Write', 'NotebookEdit', 'MultiEdit'])

function bump($: EngineInterface, k: keyof Activity, n = 1) {
  return update($, activity, a => ({ ...EMPTY, ...a, [k]: Math.max(0, (a?.[k] ?? 0) + n) }))
}

// ---------- Hooks ----------

export const register: Register = on => {
  let ticker: { cancel: () => unknown } | undefined
  let force: 'haiku' | 'sonnet' | 'opus' | undefined
  const turnModel = new Map<string, string>()

  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'tableau', description: 'Ouvre le tableau de bord des agents' })
    await $.command.register({
      name: 'routeur',
      description: 'Routeur de modèles: auto, haiku, sonnet, opus ou off',
      argumentHint: 'auto|haiku|sonnet|opus|off',
    })
    void $.ui.open({ id: PANE, title: TITLE })

    ticker?.cancel()
    ticker = $.clock.every(1000, async () => {
      const list = await read($, agents)
      if (list.some(a => a.status === 'running')) {
        const t = await $.clock.now()
        await update($, now, () => t)
      }
    })

    return next(e)
  })

  on('command.run', { command: 'tableau' }, async $ => {
    await $.ui.open({ id: PANE, title: TITLE })
    return { text: 'Tableau de bord ouvert.' }
  })

  on('command.run', { command: 'routeur' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    if (arg === 'auto' || arg === 'haiku' || arg === 'sonnet' || arg === 'opus' || arg === 'off') {
      await update($, mode, () => arg)
      return { text: `Routeur: ${arg}.` }
    }
    return { text: `Routeur actuel: ${await read($, mode)}. Usage: /routeur auto|haiku|sonnet|opus|off` }
  })

  // Préfixe !haiku / !opus sur un message
  on('prompt.submit', async ($, e, next) => {
    if (e.command || e.isMeta) return next(e)
    await bump($, 'prompts')
    const m = e.text.match(FORCE)
    if (m) {
      const word = (m[1] ?? '').toLowerCase()
      force = word === 'auto' ? undefined : (word as 'haiku' | 'sonnet' | 'opus')
      return next({ ...e, text: e.text.replace(FORCE, '') || e.text })
    }
    force = undefined
    return next(e)
  })

  // Choix du modèle pour le tour principal
  on('turn.start', async ($, e, next) => {
    if (e.agentId !== undefined) return next(e)
    if (e.text) {
      const pick: Pick = force
        ? { model: force, reason: `forcé sur ce message: ${modelName(force)}` }
        : decide(await read($, mode), e.text)
      force = undefined
      const at = await $.clock.now()
      const model = pick.model ?? (await $.session.model())
      if (pick.model) turnModel.set(e.turnId, pick.model)
      await update($, choices, list =>
        [...list, { model: modelName(model), reason: pick.reason, prompt: short(e.text, 60), at, target: 'session' as const }].slice(-8),
      )
    }
    return next(e)
  })

  on('turn.step', async function* ($, e, next) {
    const model = e.agentId === undefined ? turnModel.get(e.turnId) : undefined
    if (!model) return yield* next(e)
    if (model === 'haiku') {
      const { effort: _effort, ...rest } = e
      return yield* next({ ...rest, model })
    }
    return yield* next({ ...e, model })
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      await bump($, 'turns')
      const m = turnModel.get(e.turnId) ?? e.usage?.model ?? ''
      if (m.includes('haiku')) await bump($, 'haikuTurns')
      if (m.includes('sonnet')) await bump($, 'sonnetTurns')
      if (m.includes('opus')) await bump($, 'opusTurns')
      turnModel.delete(e.turnId)
    }
    return next(e)
  })

  // Sous-agents: routage + suivi
  on('agent.spawn', async ($, e, next) => {
    let input = e
    let reason = 'modèle demandé par l’appel'
    if (e.subagentType !== 'fork' && e.model === undefined) {
      const pick = decide(await read($, mode), `${e.description} ${e.prompt}`)
      reason = pick.reason
      if (pick.model) input = { ...e, model: pick.model }
    }
    const res = await next(input)
    if (!res || res.deny !== undefined) return res
    const at = await $.clock.now()
    const model = modelName(res.model ?? input.model ?? e.parentModel)
    if (res.agentId) {
      const row: AgentRow = {
        id: res.agentId, type: e.subagentType, description: short(e.description || e.prompt, 50),
        model, status: 'running', action: 'démarrage', startedAt: at,
      }
      await update($, agents, list => [...list.filter(a => a.id !== row.id), row].slice(-30))
      await update($, now, () => at)
    }
    await update($, choices, list =>
      [...list, { model, reason, prompt: short(e.description || e.prompt, 60), at, target: 'agent' as const }].slice(-8),
    )
    await bump($, 'agents')
    return res
  })

  on('agent.report', async ($, e, next) => {
    const at = await $.clock.now()
    await update($, agents, list =>
      list.map(a => (a.id === e.agentId ? { ...a, status: e.status, endedAt: at, action: e.status === 'completed' ? 'terminé' : e.status } : a)),
    )
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const args = e as unknown as Record<string, unknown>
    await bump($, 'tools')
    if (READS.has(e.tool)) await bump($, 'reads')
    if (EDITS.has(e.tool)) await bump($, 'edits')
    if (e.tool === 'Bash') await bump($, 'commands')
    if (e.tool === 'TaskCreate') await bump($, 'tasksOpen')
    if (e.tool === 'TaskUpdate' && args.status === 'completed') {
      await bump($, 'tasksOpen', -1)
      await bump($, 'tasksDone')
    }
    if (e.agentId) {
      const id = e.agentId
      const action = describe(e.tool, args)
      await update($, agents, list => list.map(a => (a.id === id ? { ...a, action } : a)))
    }
    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    const ctx = e.context
    const pct = ctx.percent ?? (ctx.tokens !== undefined && ctx.window ? Math.round((ctx.tokens / ctx.window) * 1000) / 10 : undefined)
    await update($, usage, () => ({
      usd: e.cost?.usd,
      contextPct: pct,
      limits: e.rateLimits.map(r => ({ kind: r.kind, percentUsed: r.percentUsed, resetsAt: r.resetsAt })),
    }))
    return next(e)
  })

  // ---------- Dessin ----------

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button, Progress } = $.ui.resolve(e)
    const list = await read($, agents)
    const m = await read($, mode)
    const picks = await read($, choices)
    const act = { ...EMPTY, ...(await read($, activity)) }
    const use = await read($, usage)
    const t = Math.max(await read($, now), list.reduce((x, a) => Math.max(x, a.endedAt ?? a.startedAt), 0))
    const running = list.filter(a => a.status === 'running')
    const last = picks[picks.length - 1]

    if (e.props.placement === 'widget') {
      return (
        <Box flexDirection="column">
          <Text bold>{running.length} agent(s) actif(s)</Text>
          <Text dimColor>Routeur: {m} · dernier: {last ? last.model : '—'}</Text>
          <Text dimColor>{use.usd !== undefined ? `$${use.usd.toFixed(2)}` : 'coût: —'}</Text>
        </Box>
      )
    }

    const shown = [...running, ...list.filter(a => a.status !== 'running').reverse()].slice(0, 8)
    const mark = (s: AgentRow['status']) => (s === 'running' ? '●' : s === 'completed' ? '✓' : s === 'failed' ? '✗' : '■')
    const color = (s: AgentRow['status']) => (s === 'running' ? 'green' : s === 'completed' ? undefined : 'red')
    const mb = (k: RouteMode, label: string) => (
      <Button key={`mode-${k}`} label={m === k ? `• ${label}` : label} variant={m === k ? 'primary' : 'secondary'}
        onPress={() => update($, mode, () => k)} />
    )
    const worst = use.limits.reduce((x, l) => Math.max(x, l.percentUsed), 0)

    return (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="column">
          <Text bold>AGENTS · {running.length} actif(s) / {list.length}</Text>
          {shown.length === 0 && <Text dimColor>Aucun sous-agent lancé pour l’instant.</Text>}
          {shown.map(a => (
            <Box flexDirection="column">
              <Text color={color(a.status)}>
                {mark(a.status)} {a.type} · {a.model} · {duration((a.endedAt ?? t) - a.startedAt)}
              </Text>
              <Text dimColor>  {a.description}</Text>
              {a.status === 'running' && <Text dimColor>  ↳ {a.action}</Text>}
            </Box>
          ))}
        </Box>

        <Box flexDirection="column">
          <Text bold>ROUTEUR DE MODÈLES</Text>
          <Box flexDirection="row" gap={1} flexWrap="wrap">
            {mb('auto', 'Auto')}
            {mb('haiku', 'Forcer Haiku')}
            {mb('sonnet', 'Forcer Sonnet')}
            {mb('opus', 'Forcer Opus')}
            {mb('off', 'Off')}
          </Box>
          {last
            ? <Text>Dernier choix: <Text bold color={last.model === 'Haiku' ? 'cyan' : 'magenta'}>{last.model}</Text> ({last.target === 'agent' ? 'sous-agent' : 'conversation'})</Text>
            : <Text dimColor>Aucun choix encore.</Text>}
          {last && <Text dimColor>  {last.reason} · « {last.prompt} »</Text>}
          {picks.slice(0, -1).reverse().slice(0, 4).map(p => (
            <Text dimColor>  {p.model.padEnd(6)} {p.prompt}</Text>
          ))}
          <Text dimColor>Ponctuel: commencez un message par !haiku, !sonnet ou !opus</Text>
        </Box>

        <Box flexDirection="column">
          <Text bold>SECOND CERVEAU · ACTIVITÉ</Text>
          <Text>Messages {act.prompts} · Tours {act.turns} · Agents {act.agents}</Text>
          <Text>Outils {act.tools} · Lectures {act.reads} · Modifs {act.edits} · Cmd {act.commands}</Text>
          <Text>Tâches ouvertes {act.tasksOpen} · terminées {act.tasksDone}</Text>
          <Text dimColor>Tours Haiku {act.haikuTurns} · Sonnet {act.sonnetTurns} · Opus {act.opusTurns}</Text>
        </Box>

        <Box flexDirection="column">
          <Text bold>COÛT & LIMITES</Text>
          <Text>
            Coût estimé: <Text bold color={(use.usd ?? 0) > 5 ? 'red' : undefined}>{use.usd !== undefined ? `$${use.usd.toFixed(2)}` : '—'}</Text>
          </Text>
          {use.contextPct !== undefined && (
            <Progress label="Contexte" value={Math.min(1, use.contextPct / 100)} />
          )}
          {use.limits.map(l => (
            <Progress label={l.kind === 'five_hour' ? 'Limite 5 h' : l.kind === 'seven_day' ? 'Limite 7 j' : l.kind}
              value={Math.min(1, l.percentUsed / 100)} />
          ))}
          {use.limits.length === 0 && <Text dimColor>Limites: pas encore de mesure.</Text>}
          {worst >= 80 && <Text color="red">Attention: {worst}% d’une limite consommée.</Text>}
        </Box>
      </Box>
    )
  })
}
