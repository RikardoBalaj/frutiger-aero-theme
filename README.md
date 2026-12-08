# Frutiger Aero theme for Claude Code

A bright, aquatic **Frutiger Aero** theme for Claude Code in the Claude desktop app. It's inspired by the glossy water-and-technology look of the mid-2000s, with a slightly chunky pixel finish.

![Sunlit turquoise water seen from below, with sunbeams, glossy bubbles, a school of fish and seagrass on pale sand](assets/screenshot.png)

> Unofficial fan theme. Not made by or affiliated with Anthropic.

## What you get

- **Animated underwater backdrop:** sunlit turquoise water seen from below, drawn on your GPU at a slightly pixelated block size with a soft retro dither.
  - A rippling silver surface lets swaying sunbeams and caustic light nets through.
  - Glossy bubbles and soft light orbs rise at three depths, and a small school of fish crosses near the top.
  - Seagrass waves in the corners over pale sunlit sand.
  - Everything drifts slowly, and nothing flashes.
  - With Reduce Motion on, or without a GPU, a matching still picture shows instead.
- **Colours:** bright pool-glass panels with deep-navy text in light mode, and deep lagoon blues in dark mode. Aqua accents, with grass green, sunny amber and ember red for the role colours.
- **Messages:** your messages sit in glossy aqua gel bubbles with a hard Vista-style gloss line. Claude's replies sit on glass panels with a top sheen, and tool calls show as small glass chips.
- **Sound (optional):** a soft underwater hush with occasional chimes, plus bubble-pop and chime cues. Turn it on with the speaker in the session's title bar.

The backdrop and message styles draw in the Claude desktop app (the Code tab) and the mobile app.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install frutiger-aero --marketplace RikardoBalaj/frutiger-aero-theme
```

Answer `y` to add the marketplace, then pick a scope (user is the usual one).

From a shell:

```
claude plugin install frutiger-aero --marketplace RikardoBalaj/frutiger-aero-theme
```

In the desktop app, where `/plugin` doesn't run: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `RikardoBalaj/frutiger-aero-theme`, then **Add plugin**.

Restart the Claude desktop app if the theme doesn't show straight away.

To remove it:

```
claude plugin uninstall frutiger-aero
```

## How it's made

| File | What it does |
| --- | --- |
| `hooks/register.tsx` | Sets the colours, message styles, sound and backdrop |
| `hooks/ocean.ts` | The GPU shader for the underwater scene |
| `hooks/scene.ts` | The still SVG version of the scene |
| `hooks/make-colors.js` | Builds the full colour set from a few base colours |

## See also

[Aero Deck](https://github.com/RikardoBalaj/aero-deck): a matching Frutiger Aero dashboard for Claude Code usage, sessions and approvals on a second monitor.

## License

MIT
