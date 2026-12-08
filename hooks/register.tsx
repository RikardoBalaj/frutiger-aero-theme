import type { Register, ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene'

// Aquatic Frutiger Aero: bright pool-glass by day, deep lagoon glass by night, always over sunlit water.
const { theme, problems } = makeColors({
  label: 'Frutiger Aero',
  roles: { accent: '#0a8bd0', danger: '#d0431f', success: '#2fa83a', warning: '#e09a00', pro: '#12a8b8' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#c8f1fb',
        'surface-1': '#d8f6fd',
        'surface-2': '#e8fbff',
        'surface-3': '#e8fbff',
        'text-primary': '#04263f',
        'text-secondary': '#134a6c',
        'text-muted': '#2c5d7e',
      },
    },
    git: { added: '#2a9a35', removed: '#c8401d', modified: '#0a8bd0' },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#04223a',
        'surface-1': '#062c48',
        'surface-2': '#083554',
        'surface-3': '#0a3a5c',
        'text-primary': '#ecfbff',
        'text-secondary': '#bfe6f5',
        'text-muted': '#97c7dc',
      },
    },
  },
})

// Message colors per mode (these four names are read by the desktop app).
theme.inputs.light = {
  ...theme.inputs.light,
  'bg-user-message': '#bdf0ff', 'text-user-message': '#03233a',
  'bg-assistant-message': '#f4feff', 'text-assistant-message': '#04263f',
}
theme.inputs.dark = {
  ...theme.inputs.dark,
  'bg-user-message': '#0b5a86', 'text-user-message': '#f0fcff',
  'bg-assistant-message': '#072c47', 'text-assistant-message': '#ecfbff',
}

// Gel gloss: a bright top half that stops hard at the middle, like a Vista button.
const gel = { gradient: { angle: 180, stops: [
  { at: 0, color: '#ffffff47' }, { at: 0.48, color: '#ffffff1a' }, { at: 0.5, color: '#ffffff00' }, { at: 1, color: '#ffffff12' },
] } } as const
// Glass sheen: a soft highlight along the top edge of a panel.
const sheen = { gradient: { angle: 180, stops: [
  { at: 0, color: '#ffffff40' }, { at: 0.22, color: '#ffffff0d' }, { at: 0.4, color: '#ffffff00' }, { at: 1, color: '#ffffff00' },
] } } as const

const STYLE: ThemeStyle = {
  Text: { fontFamily: ['sans'], fontSize: 14, lineHeight: 22 },
  Heading: { fontFamily: ['sans'], fontWeight: 'semibold', color: 'text-accent' },
  UserMessage: {
    color: 'text-user-message', backgroundColor: 'bg-user-message', fill: gel,
    radius: 16, borderColor: 'border-accent', borderWidth: 1,
    shadow: { y: 2, blur: 12, color: '#0a6a9a45' }, paddingX: 15, paddingY: 9,
  },
  AssistantMessage: {
    color: 'text-assistant-message', backgroundColor: 'bg-assistant-message', fill: sheen,
    radius: 12, borderColor: 'border', borderWidth: 1,
    shadow: { y: 3, blur: 14, color: '#06305a30' }, paddingX: 16, paddingY: 12,
  },
  ToolUse: {
    color: 'text-secondary', backgroundColor: 'surface-2', fill: sheen,
    radius: 10, borderColor: 'border', borderWidth: 1, paddingX: 10, paddingY: 3,
  },
}

// Glassy, watery and quiet: a soft underwater hush with the odd chime, bubble pops for cues.
const SOUND: ThemeSound = {
  ambience: {
    reverb: 0.5,
    layers: [
      { wave: 'brown', drone: true, gain: 0.09, filter: { type: 'lowpass', hz: 420, to: 760 } },
      { wave: 'bell', notes: ['E6', 'G#6', 'B6', 'C#7', 'E7'], scatter: 0.07, gain: 0.07, release: 2.5 },
    ],
  },
  cues: {
    send: { layers: [{ wave: 'sine', notes: ['A5'], glide: 12, gain: 0.25, release: 0.16 }] },
    tool: { layers: [{ wave: 'sine', notes: ['E7'], glide: 5, gain: 0.06, release: 0.06 }] },
    done: { reverb: 0.4, layers: [{ wave: 'bell', notes: ['E5', 'G#5', 'B5', 'E6'], step: 0.08, gain: 0.3, release: 1.2 }] },
    ask: { reverb: 0.3, layers: [{ wave: 'bell', notes: ['B5', 'E6'], step: 0.12, gain: 0.3, release: 0.9 }] },
    compact: { layers: [{ wave: 'sine', notes: ['E6', 'B5', 'E5'], step: 0.07, gain: 0.18, release: 0.3 }] },
    error: { layers: [{ wave: 'triangle', notes: ['E4', 'C4'], step: 0.14, gain: 0.25, release: 0.4 }] },
    click: { layers: [{ wave: 'sine', notes: ['C6', 'E6', 'G6', 'B6', 'D7'], glide: 10, gain: 0.2, release: 0.18 }] },
  },
}

const BASE: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: 'aquatic-aero', glass: { blur: 8, opacity: 0.38 } },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) $.ui.toast(unpainted)

    let set
    try {
      set = await $.theme.set({ ...BASE, style: STYLE, sound: SOUND })
    } catch (error) {
      $.ui.log(`frutiger-aero: full look refused, retrying without style/sound: ${String(error)}`)
      set = await $.theme.set(BASE)
    }
    if (!set.isDrawn) $.ui.status(set.reason)
    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    const { Shader, Svg } = $.ui.resolve(e)
    return (
      <Shader module="./ocean.ts">
        <Svg source={SCENE} alt="Sunlit turquoise water seen from below: a rippling surface, sunbeams, rising bubbles, a small school of fish and seagrass on pale sand" />
      </Shader>
    )
  })
}
