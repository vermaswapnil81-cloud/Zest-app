# Source and decisions
Figma file: https://www.figma.com/design/zIxfDbyyvl6MqOY7ErCmUA/Zest--Cooking-Assistant-?node-id=115-827
Design source: 115:827, original high-fidelity screens on 115:1041. `src/styles/tokens.css` holds the verified palette, type scale, spacing, dimensions and input elevation. In the older HTML prototype, some dimensions/colors differ; the Figma values take priority for new UI.

- Heading and greeting: Nebulica Bold (700), 24/22 px.
- Conversation and section label: Nebulica Medium (500), 18/16 px.
- Functional copy: SF Pro, regular/medium/bold, 16 px, helper 132% line height; metadata 12–14 px.
- Controls: 59px tall, radius 44px buttons, 16px input; suggestions 43px (source 41–43px), reply radius 14px except bottom right.
- Layout: 412×917 design reference, 16px inset, 14px gap; responsive natural document flow and safe areas.
- Voice: 140px original asset, explicit visible state. The preview shows labeled samples only, never listens.
- Nav component is a primitive, not a replacement for the original artwork; original icon exports and later information architecture decisions remain pending.

Exact font fidelity depends on licensed local fonts. This archive intentionally does not include any font binaries. Apple platform uses its native system stack; other platforms use the available fallback. Original Figma asset download URLs could not be resolved in this execution environment. No generated logo, waveform or icons replace them. No temporary URLs remain in application code.
