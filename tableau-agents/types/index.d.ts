export type AgentRow = {
  id: string
  type: string
  description: string
  model: string
  status: 'running' | 'completed' | 'failed' | 'stopped'
  action: string
  startedAt: number
  endedAt?: number
}

export type RouteMode = 'auto' | 'haiku' | 'sonnet' | 'opus' | 'off'

export type RouteChoice = {
  model: string
  reason: string
  prompt: string
  at: number
  target: 'session' | 'agent'
}

export type Activity = {
  prompts: number
  turns: number
  tools: number
  reads: number
  edits: number
  commands: number
  agents: number
  tasksOpen: number
  tasksDone: number
  haikuTurns: number
  sonnetTurns: number
  opusTurns: number
}

export type Usage = {
  usd?: number
  contextPct?: number
  limits: { kind: string; percentUsed: number; resetsAt?: string }[]
}

declare module 'claude-code' {
  interface PluginState {
    'tableau-agents': {
      agents: Shaped<AgentRow[]>
      mode: RouteMode
      choices: Shaped<RouteChoice[]>
      activity: Shaped<Activity>
      usage: Shaped<Usage>
      now: number
    }
  }
}
