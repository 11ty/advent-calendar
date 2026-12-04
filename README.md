# @11ty/advent-calendar

Advent calendar web components: `<advent-door>` and `<advent-container>`.

See it live at https://build.awesome.me/

## Install

```sh
npm install @11ty/advent-calendar
```

## Usage

```html
<link rel="stylesheet" href="advent-container.css">
<script type="module" src="advent-door.js"></script>
<script type="module" src="advent-container.js"></script>

<advent-container src="https://build.awesome.me/api/advent/content.json">
  <advent-door day="1" unlock="2026-12-01T00:00-06:00"></advent-door>
  <advent-door day="2" unlock="2026-12-02T00:00-06:00"></advent-door>
  <!-- … through day 24 -->
</advent-container>
```

When the JSON supplies each door's `unlock` date, the authored `<advent-door>` elements can be dropped — the container builds and dates the doors itself:

```html
<advent-container src="https://build.awesome.me/api/advent/content.json"></advent-container>
```

Demo and full docs: https://advent-calendar.11ty.dev/

## Sample service

The `src` attribute on `<advent-container>` can point to a static JSON file:

```json
{
  "doors": [
    { "day": 1, "unlock": "2026-12-01T00:00-06:00", "brand": "build-awesome", "html": "<h2>Day one</h2>", "confetti": "🎉" },
    { "day": 2, "unlock": "2026-12-02T00:00-06:00", "html": "<h2>Day two</h2>" },
    { "day": 3, "unlock": "2026-12-03T00:00-06:00" }
  ]
}
```

`unlock` is optional: include it and the container builds the door (future days can omit everything else, rendering as a locked frame). Omit it and the door must be authored in the markup with its own `unlock`. The content fields (`brand`, `image`, `imagePosition`, `html`, `confetti`, `attributes`) fill a door once it unlocks.

## License

MIT
