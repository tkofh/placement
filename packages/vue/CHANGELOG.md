# @placement/vue

## 0.3.0-next.0

### Minor Changes

- 4053005: Add smoothed corners. `GraphicRect` takes `smoothing`, and `GraphicCurve`
  (with `curve="linear"`) and `HierarchyEdge` take `r` and `smoothing`, which
  round a polyline's corners. `smoothing` runs from `0` (circular corners, the
  default) to `1` (fully smoothed, squircle-like), as a number or a percentage.

  A smoothed corner eases its curvature in from the straight sides instead of
  jumping to the arc's, so every join is continuous in position, direction, and
  curvature. It reaches `(1 + smoothing)` radii along each side. When a side
  is too short, the corner gives up smoothing first and radius second, the
  way CSS and SVG clamp radii. A closed `GraphicCurve` rounds its closing
  corners too. `GraphicRect` keeps rendering a native `<rect>` until
  `smoothing` is set.

- 4053005: Positional layout now runs through the new `placement/box` solver of the core,
  instead of a hand-rolled axis solver in `useRect`. The composable builds a
  `Box` from the inset, sizing, and constraint props and applies it against the
  parent rect. `GraphicText` and `GraphicCircle` share it through the new
  `useRect` options: a `size` override for measured or radius-derived
  dimensions, and an `origin` fallback. `useAxisInterval` is removed.

  These behavior changes all move toward CSS semantics:
  - Explicit `width`/`height` now clamp to `min-*`/`max-*`. Previously, only
    auto sizes did.
  - `right`/`bottom`-anchored boxes measure with the used (clamped) size.
  - `aspect-ratio` can now derive a dimension from an inset-determined axis.
    `top="0" bottom="0" aspect-ratio="1"` sizes the width from the height.
  - `GraphicCircle` honors the `x`/`y` translate props that it previously
    ignored.

- 4053005: `ConnectorLayout` exposes `snapshot()`, which returns the problem the
  layout last routed as plain JSON (`ConnectorScene`): the spec, the node
  rects by id, the edges with their adornments, and each edge's route
  constraints, with every class reduced to the fields its `make` takes and
  unset or non-finite fields left out. `useConnectorLayout` returns the same
  `snapshot`. Reach it through a template ref typed `ConnectorLayoutExposed`.
- 4053005: Add `ConnectorLayout`, `ConnectorNode`, `ConnectorEdge`, and
  `ConnectorAdornment`, the Vue layer for `placement/connector`: orthogonal
  routes between boxes that are already placed, around the others.
  - `ConnectorLayout` takes the spec as props (`clearance`, `gap`,
    `bendCost`, `alignAdornments`, `justifyAdornments` in the
    `justifyContent` form, `adornmentGap`, `jogAt`, `jogSlant`, `merge`, and `mergeGap`)
    or a prebuilt `layout`. With `merge="side"` or `"near"`, edges whose ends
    merge draw their shared adornments once. Corners grow to fill the room the layout gives them,
    so a slanted jog draws as a smooth S. It is
    a box like `GraphicGroup`, filling its parent by default, and routes in
    the coordinates that its descendants' rects resolve in.
  - `ConnectorNode` registers its box, which fills its parent by default, so
    wrapping the content of a flex item, a hierarchy node, or a group makes
    that box a node. Its `id` is what edges reference. A node without one is
    an obstacle that routes go around.
  - `ConnectorEdge` takes `from`, `to`, `fromPort`, `toPort`, `via`, `turn`,
    `jogAt`, `r`, `smoothing`, and paint props, and draws its route as a path, with
    corners rounded within the sizes the layout solved. Its stroke width is
    the thickness the layout routes it with, unless a `thickness` prop pins
    it, as for a stroke that widens on hover. The corners of
    routes that turn together draw as their innermost corner moved out, so
    smoothed corners keep one center too.
  - `ConnectorAdornment` decorates an edge with the props of
    `HierarchyAdornment`. At `'start'` or `'end'`, it packs against the node
    and trims the drawn line, as an arrowhead needs.

  Edges that name a missing node, nodes that share an id, and edges that no
  route connects draw nothing, with a warning in development.

- 4053005: Add curves, built on curvy. `GraphicCurve` draws a spline through its
  `GraphicPoint` children, with centripetal Catmull-Rom by default. Its props:
  - `curve` selects basis, cubic Bézier, or polyline.
  - `tension`/`alpha` tune the cardinal family.
  - `ends` chooses the endpoint padding: `duplicate` (the default), `reflect`,
    `interpolate`, or `natural`.
  - `closed` closes the path.

  `GraphicPath` renders any curvy path or spline object, and approximates
  rational forms to `tolerance`. It draws either in parent-local pixels or with
  `fit`, which maps its bounding box onto the parent rect (`fill`, `contain`,
  `cover`). Both components take the usual paint props and default to
  `fill="none"`.

- 4053005: Sizing resolution now belongs entirely to the core. `FlexItem` passes
  `width`/`height`/`aspect-ratio` and the min/max constraints raw into
  `Frame.make`, instead of deriving the ratio in vue first. `GraphicRoot`
  resolves its own size through a `Box` applied to the measured `<svg>` rect.
  This release removes the `useSize` composable, its
  `useBasisSize`/`useMinSize`/`useMaxSize`/`useConstrainedSize` wrappers, and
  the `@placement/vue/props/size` subpath. `useLengthPercentage` is the per-axis
  composable that remains.

  These behavior changes all match the documented semantics of the core:
  - A ratio now derives from the clamped source dimension.
    `width="100px" aspect-ratio="2" max-width="50px"` yields 50x25, not 50x50.
  - A ratio plus a positive minimum on one axis drives the other axis.
    `aspect-ratio="2" min-width="100px"` yields 100x50, not 100x0.
  - A `max-*` constraint on `GraphicRoot` caps the measured dimension instead of
    replacing an unset one.

- 4053005: Add `HierarchyLayout`, `HierarchyNode`, `HierarchyEdge`, and `HierarchyAdornment`,
  the Vue layer for `placement/hierarchy` flowcharts and other directed
  diagrams.
  - `HierarchyLayout` takes the spec as props (`direction`, `backEdges`,
    `rankGap`, `nodeGap`, `edgeGap`, `alignItems`, `alignAdornments`) or a
    prebuilt `layout`.
    The drawing has its own size, so the inset and transform props only
    position it (`left="50%" top="50%" origin="center"` centers it).
  - `HierarchyNode` takes an `id` plus the sizing, margin, and `alignSelf`
    props of `FlexItem`. Its percentages resolve against the layout's parent,
    because the layout's own size depends on its nodes. A `GraphicRect` or
    `GraphicPolygon` that fills a node gives it the outline its edges meet,
    so that they touch a diamond's rounded tips or a rounded rect's curve
    rather than the bounding box.
  - `HierarchyEdge` references nodes with `from` and `to`, sets ports with
    `fromPort`/`toPort` (`'right'`, `'25%'`, or `'right 25%'`), and takes
    `weight` and `minLength`. It draws its route as a path with the paint
    props, and passes other attributes through to it. `r` and `smoothing`
    round its corners to the sizes the layout solves: at least `r`, which
    the layout keeps room for, and more where the edge turns outside others
    that turn with it. The corners of routes that turn together draw as
    their innermost corner moved out, so smoothed corners keep one center.
    Its slot receives the route's `points` and corner `radii`.
  - `HierarchyAdornment` children decorate an edge. `at` places one along it
    (`'start'`, `'end'`, `'center'`, or a ratio), and `position="flow"` (the
    default) keeps it on a straight run that the layout makes long enough,
    where adornments in the same `layer` line up one after another and their
    margins keep them and the corners apart. `position="absolute"` sits it on
    the drawn line at `at`, corners included, without room. `orient` turns it
    with the line (`'forward'`, `'backward'`), keeps it upright (`'none'`), or
    by default faces it into the node at `'start'` and `'end'`, which draws
    arrowheads without SVG `<marker>`s. The edge's line stops where its
    `'start'` and `'end'` adornments begin.

  Nodes and edges register in any order and may sit inside other elements. An
  edge that names a missing node, and a node whose id is missing or already
  taken, is left out of the layout with a dev warning instead of throwing.

- 4053005: Adopt the placement 0.4 core rewrite, fix reactivity bugs, and make the package smaller.

  Changes that follow from the core rewrite:
  - Upgrade to valued 0.5. Combinators and multipliers import from its root.
  - Precision props and params are gone.
  - `contract` replaces `shrinkByOffset`, and `stretch` replaces `stretchCross`.
  - The `justifySelf` prop and its `./props/justifySelf` subpath are removed, because justify-self does not apply to flexbox.
  - `vue` is now a peer dependency.
  - `@nuxt/kit`/`@nuxt/schema` are optional peers, so plain Vue apps no longer install Nuxt.
  - The unused `colorjs.io` dependency is gone.
  - Exports are ESM-only and list types first.

  Fixed:
  - `GraphicPoint`s registered at index 0 and overwrote each other on reactive updates.
  - `FlexItem` swapped `margin-top` and `margin-bottom`.
  - Four of the six `preferCached*` prop wrappers never received their previous value, which defeated structural sharing.
  - The `r` prop cache ignored its fallback and sometimes served another component's default.
  - A frame update without a registered index overwrote the last item.
  - When a child created sizing-context computeds, they were disposed with that child while siblings still held them.
  - `align-items="stretch"` did nothing, because per-item stretch was pinned to `0` instead of inheriting.
  - `fill-opacity`/`stroke-opacity`/`fill-rule` were emitted as camelCase attributes, which browsers ignore.
  - `:opacity="0"` rendered no attribute at all.
  - The internal LRU cache evicted every entry it returned, so every hit was a miss.
  - Child indexes went permanently stale when items mounted, unmounted, or reordered behind an intermediate component boundary.

  Child registration is a new registry that walks the VNode tree (`useChildren`/`useChild`). Children resolve in component-tree order without DOM `compareDocumentPosition`. They survive mount, unmount, and keyed reorder behind intermediate component boundaries. Traversal stops at nested same-type providers, and resolution is synchronous under SSR. The registry replaces the index-based frames/rects/points arrays outright (`useFlex` dropped from 105 lines to 30).

  Other internal changes:
  - An `Infinity` size sentinel from the sizing props no longer leaks into frames as a literal infinite preference, which defeated inherited stretch.
  - Frames and points live in `shallowRef`s. Core values are immutable, so deep proxying was pure overhead.
  - Injection keys are namespaced under `Symbol.for('placement/*')`.
  - Dead resolvers (`size2d`, `inset`, `fit`) and commented-out code are deleted.
  - `GraphicLineProps`/`GraphicPointProps` are exported, and the props interface of `GraphicGroup` is no longer named after `GraphicRect`.

- 4053005: Add `GraphicPolygon`, which draws a regular polygon or star polygon that
  fills its box (see `placement/polygon`). `sides` sets the number of corners
  (a rect by default), `phase` slides them along their edges (`phase="0.5"`
  draws a diamond), and `loops` joins them into a star. `r` and `smoothing`
  round its corners, and a rounded polygon grows so that its rounded outline
  still fills its box.

### Patch Changes

- 4053005: Edge adornment components build their core adornment from the flat
  adornment input. Their behavior is unchanged.
- 4053005: Ratio fields accept a `[width, height]` pair, such as `[16, 9]` for CSS
  `16 / 9`, wherever they took a ratio number: `Box.make`, `Frame.make`,
  their `setAspectRatio`, and the `Dimensions` ops `contain`, `cover`, and
  `setAspectRatio`. A `[w, h]` pair derives a width as `height * w / h` in
  one rounding, where the number `16 / 9` is already rounded before it
  scales anything. With the number, a height of
  `7` derives a width of `12.444444444444443`. With the pair it derives the
  correctly rounded `12.444444444444445`. A plain number `n` behaves exactly
  as before, the same as `[n, 1]`. The `aspectRatio` getters still return
  numbers, and `toJSON` keeps the pair.

  `placement/aspectRatio` exports the `AspectRatio` type
  (`number | readonly [width, height]`) and the plain functions
  `toNumber`, `heightFor`, and `widthFor`.

  `@placement/vue` passes a ratio prop such as `'16 / 9'` to the core as a
  pair, so boxes and frames derive from it with one rounding.

- 4053005: Merged ends in `Connector.apply` no longer share a port. Ends that merge
  now group on ports next to each other, their strokes `mergeGap` apart, in
  the order their routes part in, and their routes run together the merge
  gap apart for as long as they run alongside each other. Each route draws
  its own adornments, so `ConnectorRoute.merged` is always `[-1, -1]`. The
  lanes, the steps onto a shared line, and the zones that kept other routes
  out of them are gone.

  The groups and the lone auto ports on a side spread along it with as much
  free space between each two as at either end, so sides without groups
  spread as before. A group pinned to one spot centers on it as far as the
  side allows. A group too wide for its side packs its ports closer to fit,
  and the `shared` note now reports how much longer the side would have to
  be. The ports of a group slide along their side together, as one, to take
  out a short jog right past one of them.

  A slid port no longer stops for a route that lies wholly behind its leg,
  and the `crowded` notes describe the routes as returned: a channel that
  nudging crowds and then clears is no longer noted.

  In `@placement/vue`, the docs of `ConnectorLayout`'s `merge` and
  `mergeGap` describe grouped ends.

- a170882: Render `<g>` tags on group components when they receive `class` or `style` attributes.
- 4053005: Add `placement/length`, a CSS `<length-percentage>` value: `Length.px(10)`,
  `Length.percent(50)`, or `Length.make(value, unit)`. `Length.resolve(length,
basis)` returns the pixels, and a percentage `p` resolves to
  `basis * p / 100`. That result is correctly rounded for an integer basis
  and an integer percentage. A plain number passes through as pixels. The
  layout specs (`Box`, `Frame`) still take numbers: whatever knows the basis
  resolves a length before it builds a spec.

  `@placement/vue` now resolves every percentage through `Length.resolve`.
  The result differs from the old `basis * value * 0.01` only in the last
  bit of some non-integer results.

- ebfcecd: Export prop types and remove unused shorthands.
- 4053005: Add `placement/sizing`, the sizing inputs that every layout reads:
  `width`, `height`, `aspectRatio`, and the min/max bounds. `SizingInput`
  is the input type, and `fields` names each field's percentage axis.
  `normalize` reads every non-finite size or bound as unset, and `resolve`
  gives an item its width and height from its sizing and from what its
  layout supplies: the size of an unset axis, and which axes the layout has
  fixed. A fixed axis drives the ratio. `FrameInput` and `BoxInput` extend
  `SizingInput`, and both take the length type as a parameter
  (`FrameInput<LengthInput>`), as `SizingInput` does.

  `Frame` and `Box` now resolve their sizing through `resolve`, and read
  sizing the same way. A non-finite size or bound on a frame is unset, as it
  already was on a box: `Frame.make({ width: Infinity })` is no longer an
  infinite width, a `NaN` bound no longer poisons the frame, and an infinite
  `aspectRatio` is unset.

  An item's aspect ratio now follows the sizes its layout gives it:
  - In `Flexbox.apply`, an unset cross size follows the main size that
    `grow` and `shrink` give the item, unless a stretch sizes the cross axis.
    An unset main size follows a stretched cross size: a lone line stretches
    into the container's cross size, and each of several lines into its
    largest item, after which the line solves its main axis again.
  - In `Hierarchy.apply`, a node stretched within its rank takes its unset
    size across the flow from its stretched size along it.

  `@placement/vue` items with an `aspect-ratio` follow the same rules.

- 4053005: Add `placement/unstable/utils`, which exports `auto`, the resolver for the
  `Infinity`-as-auto sentinels. It returns the first finite candidate, or the
  last candidate when none is finite. The subpath is not covered by semver.
  `@placement/vue` now imports `auto` from it instead of keeping its own copy.
- 4053005: Fix sibling-group resolution in the children context. Each enclosing element
  now has its own sibling group, instead of one group per nesting depth. Two
  containers at the same depth no longer merge their children into a single
  group. The ancestors of a child now contain only earlier children from
  enclosing groups. As a result, `before()` and `after()` no longer leak
  children from sibling subtrees, return results out of order, or yield the
  child itself.
- 4053005: Harden child collection. Children inside `KeepAlive` now leave the layout on
  deactivate and rejoin on activate, even when the provider itself never
  re-renders. On the client, input changes no longer trigger a redundant
  vnode-tree resolution, because the reactive tracking of the mappers already
  re-runs the solve. The synchronous re-resolution now runs only during SSR,
  where it is required. If a mounted child is not reachable from the
  vnode tree of its provider, dev builds warn instead of silently dropping the
  child from the layout.
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [ebfcecd]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
- Updated dependencies [4053005]
  - placement@0.4.0-next.0

## 0.2.3

### Patch Changes

- fix point bugs, loosen props
- Updated dependencies
  - placement@0.3.3

## 0.2.2

### Patch Changes

- fix some bugs
- Updated dependencies
  - placement@0.3.2

## 0.2.1

### Patch Changes

- fix sizing issues
- Updated dependencies
  - placement@0.3.1

## 0.2.0

### Minor Changes

- 47c28ef: overhaul everything, new functional api, new components

### Patch Changes

- Updated dependencies [47c28ef]
  - placement@0.3.0

## 0.1.0

### Minor Changes

- initial vue api, solidified flex api

### Patch Changes

- Updated dependencies
  - placement@0.2.0
