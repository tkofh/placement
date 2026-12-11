# placement

## 0.4.0-next.0

### Minor Changes

- 4053005: Add `placement/alignment`, the self-alignment slice. `AlignInput` is the
  one-axis flavor (`align`, `stretch`) for a layout that names the axis:
  flex, hierarchy, and adornments. `Align2dInput` is the two-axis flavor
  (`alignX`, `alignY`, `stretchX`, `stretchY`) for a layout that names none.
  `resolve` takes an item's alignment on one axis and its layout's default,
  and `x` and `y` read each axis of the two-axis flavor, so both flavors
  share one resolve. `inherit` is the `Infinity` sentinel, and `fields` and
  `fields2d` are the field tables. `FrameInput` extends `AlignInput`.

  `Box` takes the two-axis flavor. `stretchX` is how much of the room its
  insets leave the box absorbs into its width, and `alignX` is where it sits
  in the room left over. An inherited field takes the box's default, which
  is what `Box.apply` already did: the box fills the room unless its width
  is set or the ratio sizes it, and it anchors to `right` only when `left`
  is unset. `Box.setAlign`, `setAlignX`, `setAlignY`, `setStretch`,
  `setStretchX`, and `setStretchY` set them.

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

- 4053005: Add `placement/box`, a positioned-box spec and solver. It is CSS absolute
  positioning without a DOM, and the counterpart to `Frame`/`Flexbox.apply`.
  `Box.make` takes insets (`top`/`right`/`bottom`/`left`), sizing
  (`width`/`height`/`aspectRatio`), and constraints (min/max per axis). All of
  them are optional, and any non-finite value acts as unset.
  `Box.apply(box, parent)` resolves each axis from the explicit size, else the
  inset pair, else the ratio from the other determined axis, else a fill. It
  then clamps to the constraints and anchors to the start inset, else to the end
  inset measured with the used size. The setters mirror those of `Frame`:
  `setInset` (CSS shorthand), `setSize`, `setAspectRatio`,
  `setMinSize`/`setMaxSize`, and the per-field forms.

  Fix crossed sizing constraints in `Frame`. The minimum now wins over a lower
  maximum, as in CSS `clamp()` and as the JSDoc already promised.
  `Frame.make({ width: 120, minWidth: 100, maxWidth: 50 }).width` is now `100`
  (previously `50`). The effective `maxWidth`/`maxHeight` getters report the
  raised bound, and the flex solvers inherit the ordered constraints.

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

- 4053005: Add `placement/connector`, which routes edges between rects that are
  already placed, around the other rects. `Connector.apply(rects, edges,
connector)` takes rects keyed by id (such as the `nodes` that
  `Hierarchy.apply` returns), `Edge`s between them, and a `Connector` spec:
  a `clearance` that routes keep from rects, a `gap` between routes that run
  alongside each other, and a `bendCost` per corner, the one scale of every
  cost: a crossing (a route running straight across another) costs two
  fifths of it, and a corner against an edge's preferred turn as much again.
  Omitted, the bend cost is twice the clearance and gap together, so the
  costs scale with the room the routes keep. Each route is found among the routes
  found before it, and each one that still crosses another is found again
  among all the others; ports and merged lanes next to each other whose
  routes cross trade places when that leaves fewer crossings. Routes are orthogonal, leave and enter
  their ports straight out from the side, and report their corner `radii`.
  Gaps are between strokes: `Edge` gains a `thickness` (and
  `Edge.setThickness`), and routes sit their gap apart plus half of each
  thickness, and keep half their thickness more off the rects they run along
  where they can.
  Routes in a passage too narrow for the gap spread evenly across it.
  An edge's `radius` is the least its corners turn: every corner reaches
  that far unless a leg is too short for it, and `Edge.minRadius` is gone.
  The search prices a jog shorter than twice the radius, whose two corners
  could not both fit, at its two corners in proportion to its length, so
  that a route's cost varies smoothly as the rects move and no route flips
  to another over a jog of a pixel, and a route that comes onto another's
  line on one side of it and leaves on the other pays for the crossing that
  is. Nudging leaves the segment beside such a kink where it is rather than
  balance a staircase around it, and leaves a kink right past a port for
  the port to slide away.
  Routes that turn together get corners about one center, as on a metro
  map: the innermost corner keeps the radius and each corner outside it
  grows by how far it sits outside the one inside it, tapering off as the
  routes drift apart so that no corner jumps. Where a leg is too short for
  a grown corner and the corner at its other end, that corner gives way, by
  no more than the leg has spare past the two radii, so that a nest holds
  together where its leg falls a little short and lets go slowly where it
  falls far short. Each route's `outsets` say how much larger than the
  innermost corner of its nest each corner is, for a renderer to draw it as
  that corner moved out.
  Around a corner that a slanted jog flattens, the corners inside grow to
  its arc.
  An auto side is the side of the cheapest route, where a side with less
  room in front of its port than the end needs for its adornments and the
  corner past them costs up to twice the bend cost more, so an end comes in
  on a side with room where that costs less than the way around. Auto ports
  that share a
  side spread out in the order their routes part in, so that the routes nest
  instead of crossing at the rect. Ports sit on the rects, or on the shapes
  that `apply`'s `shapes` option gives them, as `Hierarchy.apply` takes
  them. Ports that touch, where two rects meet, make a route of no length
  that keeps both its ends. Each edge can also pass through `via` points,
  each with the way the route arrives there (`arriving`) and leaves
  (`leaving`) when it matters, and the routes beside such a point keep the
  gap from it; stay out of its own `avoid` rects; and prefer clockwise or
  counterclockwise turns. Nudging never takes a waypoint off its route, and
  a segment that moves takes the open side of one that stays put on the
  line of a wall. Routes that run alongside each other sit in the order
  their ends ask for; two that must cross whichever way they sit take the
  sides that leave them where they want to be, and where the orders that
  pairs of routes ask for conflict, the pairs that must cross anyway give
  way first, so the lanes of a merge peel off in order. A route whose
  waypoints hold a run on the line of another route's port leg, which
  nudging can move neither of, goes around it instead, and so does a route
  that runs along or beside such a leg where nudging could not move it the
  gap off, in a strip between the leg and a rect's clearance too narrow for
  it: it crosses the other route, or goes around, rather than lie on it. A jog, the rise of a Z-shaped route, sits at the
  spec's `jogAt` of the run it shifts (the middle by default, or per edge),
  and passes routes that run alongside all of it, since that adds no
  crossing. A jog too short for its two corners slants into an S (two arcs
  that meet halfway) instead of shrinking them into a kink, as far as the
  spec's `jogSlant` and the free length around it allow, so a route's
  `points` may include one slanted segment per such jog. Routes place their
  edges' adornments. Each straight run lays out
  its `flow` adornments like a flex container with no thickness: packed
  against the port at either end, otherwise on the nearest stretch of a run
  where no other route comes within the `gap` of them, or failing that on the
  run nearest where they fall that has room for them and its corners, justified by
  `justifyAdornments`, `justifyAdornmentsSpace`, and
  `justifyAdornmentsSpaceOuter`, `adornmentGap` apart, and aligned across the
  line by `alignAdornments`, with corners kept clear of them. `absolute`
  adornments sit on the route as drawn.
  With the spec's `merge` set to `side` or `near`, ends on one side of a rect
  that carry the same adornments there merge: they share one port and one
  copy of the adornments. Their routes come in on lanes whose strokes are
  `mergeGap` apart (`gap` by default) and step onto the line out of the port
  on arcs that leave the merge gap inside them, meeting right behind the
  adornments; the lanes on
  one side meet the line on the same circle, so they peel off one another
  like a whisk. Back from the merge, the routes stay the merge gap apart
  for as long as they run alongside each other, turning the same ways, and
  their jogs sit beside one another rather than at `jogAt`, so they turn
  together as one bundle with nested corners. Other routes never run inside
  a bundle: they go past it, and a route whose port leaves it among the lanes
  steps out past them once it clears its rect. A route parts from its bundle
  as far from the merge as its corners leave room for, and, where its run
  has the room, as leaves the flow adornments between its ports a stretch
  of their own past the bundle. Routes whose ends at one rect could merge
  pull each other along while sides are chosen: a stretch along a partner's
  route costs a quarter of its length, within the span of the route's own
  two rects, so that routes group up where a long run together pays for the
  bend and length it takes them to meet, and never go out of their way to
  join one. The search finds every route on its own first, without the
  pull, and then with it, so that each is drawn toward where its partners
  would go by themselves and no route's choice settles a tie for the next
  and holds it there. Where a route goes on alone from a group that goes on without
  it, its parting jog stays upright.
  A short jog right past an auto port slides the port along its side to
  straighten the route where it can (short for what its two corners need,
  with the corner at the port given no more of the leg out of it than the
  adornments packed there leave; the port keeps the gap from the routes
  alongside, or the merge gap from those that share a merge with it), and a
  slanted jog keeps its curve the
  gap from the routes and rects beside it. Jogs in a bundle, or where a
  route leaves a group, stay upright. Merged lanes stop short of a far end
  that faces them close by, so no route has to turn back past them. `near` merges
  only ends whose routes come in from the same way, and each route's
  `merged` names the edge that draws the shared adornments.
  `AdornmentPlacement` in `placement/adornment` is the shape that both
  layouts report placed adornments in.
  The layout's `notes` say what the routes gave up, and what would have fit
  them, for a caller or a layout that places the rects to act on: an edge
  with no route, a channel too narrow for the gaps of the routes in it (with
  the rects on either side and how much more room they need between them),
  a merge with no room in front of its side for its lanes, and a flow
  adornment longer than every run of its route.
- 4053005: Rewrite the core around an exact-arithmetic numerical contract and a redesigned API.

  Precision changes (see PRECISION.md):
  - Constructions are exact IEEE 754. The stored `precision` concept and per-constructor rounding are gone everywhere (factories, `rect.from*`, `setPrecision`, `precision` ops).
  - Predicates are tolerance-aware instead. Every value type gains `equals`, and `Interval`/`Rect` gain `contains`/`intersects`. All of them scale to the data through `curvy/number`.
  - `pipe`/`dual`/`Pipeable` now come from `curvy`, a new dependency.

  Renames:
  - The canonical style is now Effect-style namespace imports (`import * as Interval from 'placement/interval'`).
  - Every factory is `make`. `Interval.make(0, 100)` replaces `interval(0, 100)`.
  - Factory statics are plain module exports. `Rect.zero`, `Rect.fromInterval`, `Point.infinity`, and `Offset.xy` replace `rect.zero`, `point.infinity`, and the other statics.
  - `applyFlexbox` is `Flexbox.apply`.
  - The bare-noun setters of `dimensions` and `offset` are now `set*`.
  - `mix`/`polarMix` are `lerp`.
  - `frame.setSize`/`setMinSize`/`setMaxSize` take `(width, height?)`, with width first.
  - `rect.shrinkByOffset`/`growByOffset` are `contract`/`expand`, and they accept plain numbers.
  - `offset.invert` is `negate`.
  - `frame.stretchCross` is `stretch`.
  - The point `delta` is `subtract`, and the point getters `r`/`theta` are the `magnitude`/`angle` functions.
  - Angles are radians (atan2 convention).

  Removed:
  - Offset's string-keyed `set()` and its 8 `min*`/`max*` ops.
  - Rect's 8 `min*`/`max*` ops, fixed `align*` variants, `adjust*` family, and `setTop`/`setLeft` aliases.
  - Dimensions' `scaleX`/`scaleY` and `aspectRatio.fixWidth`/`fixHeight`.
  - Point's polar setters, corner ops, `arcLength`, and raw `r`/`theta`/`x`/`y` helpers.
  - The unused `Frame.justify`/`stretchMain` options.
  - The root entrypoint. The package has subpath exports only.
  - The `placement/utils` subpath. `pipe`, `flow`, and `dual` come from `curvy/utils`, and every value has a `.pipe` method.
  - CommonJS output. The package is ESM only.

  Added:
  - `interval` `join`/`intersect`/`min`/`max`.
  - point `add`/`scale`/`min`/`max`.
  - rect `lerp`/`scaleFrom`/`center`/`isRectLike`.
  - `isPointLike`/`isDimensionsLike`.
  - Exported `FrameInput`/`FlexboxInput`/`FlexDirection`/`FlexWrap`/`StackItem`/`SequenceItem` types.
  - `flexbox.stretchItems` now works. It is the container default for per-item `stretch`, and an item inherits it through a non-finite sentinel.
  - Frames keep unset sizing through setter chains.
  - JSDoc on the entire public surface.

  Fixed:
  - `interval()` returned a NaN-sized interval.
  - `dimensions.cover` was wrong for all non-square inputs.
  - `rect.fromDimensions` leaked its precision argument into `x`.
  - The two-argument form of `track.remap` returned a function.
  - `interval.avoid` sometimes left the interval overlapping the forbidden zone.
  - Polar angles broke beyond one negative revolution.
  - Every multi-argument data-last `frame` setter constructed invalid values.
  - Rect's curried clamp overloads produced NaN rects.
  - Main-axis auto margins leaked `Infinity` positions.
  - The solver laid out a lone overflowing frame in a wrapping container twice.
  - `stack` dropped definite offsets beside auto offsets, truncated overflowing items below their `min`, and let auto offsets go negative.
  - `sequence` let `place` shift auto-margin layouts, and resolved auto offsets negative on overflow.
  - Fractional `growRatio`/`shrinkRatio` misreported consumed space, which misplaced `place`/`space`.
  - Grow/shrink distribution no longer runs extra rounds on float dust.
  - The wrap decision and all boundary predicates are tolerance-aware and scale-invariant.
  - `equals` compares non-finite fields exactly (an infinity equals only itself), and infinite bounds no longer break the `contains`/`intersects` band.
  - Frame margins are physical in reversed flows. A `columnReverse` `marginTop` stays at the physical top.
  - A wrapping item's cross-axis `min` no longer inflates the previous line.
  - Crossed clamp bounds resolve with the minimum winning (CSS semantics) everywhere.

- 4053005: Rename the frame's offsets to margins, as in CSS: `offsetTop`,
  `offsetRight`, `offsetBottom`, and `offsetLeft` are now `marginTop`,
  `marginRight`, `marginBottom`, and `marginLeft`, on `FrameInput` and on
  `Frame`. The setters follow: `setOffset` is `setMargin`, and
  `setOffsetX`, `setOffsetY`, `setOffsetTop`, `setOffsetRight`,
  `setOffsetBottom`, and `setOffsetLeft` are `setMarginX`, `setMarginY`,
  `setMarginTop`, `setMarginRight`, `setMarginBottom`, and `setMarginLeft`.
  Their behavior is unchanged: a non-finite margin is still auto.
- 4053005: Add `placement/hierarchy`, `placement/edge`, and `placement/adornment`, a
  layered (Sugiyama-style) graph layout for flowcharts and other directed
  diagrams, as a peer of `Flexbox` and `Box`. `Hierarchy.apply(nodes, edges,
spec)` takes its nodes as a record of `Frame`s keyed by id, as
  `Connector.apply` takes its rects, and `Edge` specs that reference those
  ids. The types check the references: an edge to an unknown id is a compile
  error. It returns a record of rects keyed by id, a route per edge, and the
  bounds of the drawing. The solver breaks cycles, ranks nodes by network
  simplex, reduces crossings by barycenter sweeps, and assigns coordinates by
  Brandes-Köpf with an edge-straightening pass. It is deterministic, and ties
  follow input order: the order of the record's keys, which puts integer-like
  keys first, then the order of the edges.

  The layout places the nodes and `Connector.apply` (see
  `placement/connector`) routes the edges around them, so the two layouts
  draw edges the same way. Routes are orthogonal: every segment runs along
  or across the flow. An edge that shifts across the flow does so on a jog
  between two ranks, in the middle of the gap, and jogs that share the gap
  sit `edgeGap` apart, in the order that avoids crossings. An edge that
  leaves through a node's side, or around it from the side facing away,
  runs in a column of its own beside the node, and the layout reserves room
  for it. Where the routes still find a channel between two ranks, or the
  room between two nodes of a rank, too narrow for their gaps, the layout
  grows it by what they need and places and routes again, up to two more
  times, and the layout's `notes` report what the routes gave up after
  that, as `Connector.apply` reports it.

  Back edges (the edges reversed to break cycles) run straight back against
  the flow by default. With `backEdges: Hierarchy.backEdges.loop`, they leave
  the source downstream and loop around into the target from upstream, as
  flowcharts often draw loops.

  Edges carry a `weight`, a `minLength`, ports (`sourceSide`/`sourceAt`,
  `targetSide`/`targetAt`, each auto when omitted), corner sizes, and
  adornments. A route reports how far each of its corners reaches
  (`radii`): the edge's `radius` at least, more where routes turn together
  and nest about one center, and less only where a run across the flow is
  short or an adornment sits close, and how much larger than the innermost
  corner of its nest each corner is (`outsets`). The layout keeps room for
  corners of the edge's `radius` along the flow and out of each port.

  An `Adornment` decorates an edge, such as a label or an arrowhead, placed
  at `at` along it and turned to face along the line or kept upright. Its
  input is flat: the sizing and margin fields that a `Frame` takes, `align`
  for its side of the line, and its own `at`, `position`, `layer`, and
  `orient`, with setters for each. A `flow` adornment (the default) sits on a straight run,
  never on a corner: at `at` `0` or `1` it packs against the port, and the
  route runs straight out of the port as far as the adornments there take
  and an edge gap more; otherwise it sits on the run nearest `at` with room
  for it, and a rank between the nodes grows to hold the adornments of the
  edges through it. Adornments in the same `layer` line up one after
  another like flex items, with their margins as gaps. An `absolute`
  adornment sits at `at` of the way along the route as drawn, with its
  rounded corners, and takes no room. Each route reports where its
  adornments landed and the stretch of the route each covers.

  Ports sit on each node's rect by default. `apply`'s fourth argument takes
  `shapes`, a `Polygon` per node id, so that ports sit on a node's shape
  instead: edges meet a diamond (`Polygon.make({ phase: 0.5 })`) at its tips
  and on its slopes, and a rounded rect on its curve. Shapes only move ports.
  The layout still spaces nodes by their rects. A side port needs a
  `nodeGap` or an `edgeGap` to leave room beside its node for the route to
  turn in.

  Nodes stack within their rank by the frames' `align` and `stretch`.
  `Hierarchy.make` configures the flow `direction`, the `backEdges` style,
  the `rankGap`/`nodeGap`/`edgeGap` spacing, and the
  `alignItems`/`stretchItems`/`alignAdornments` defaults.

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

- 4053005: Add `placement/margin`, the margin inputs of an item: `MarginInput`, with
  the length type as a parameter, `fields`, which names each margin's
  percentage axis, and `normalize`, which gives an omitted margin `0` and
  keeps a non-finite one auto. `FrameInput` extends `MarginInput`.
- 4053005: Add `placement/polygon`, regular polygons and star polygons that fill a
  rect. `Polygon.make({ sides, loops, phase, radius })` describes one:
  `sides` corners (4 by default) on a polygon with a flat top, `phase`
  sliding each corner along its edge toward the next (`0.5` turns a rect into
  a diamond and a triangle to point up), and `loops` joining every
  `loops`-th corner into a star (`sides: 5, loops: 2` is a pentagram).
  `Polygon.apply(polygon, rect)` returns its corners, stretched to fill the
  rect, and the radius that rounds them. A rounded polygon grows past the
  rect until its rounded outline fills it, so rounding a diamond keeps its
  tips on the rect. The radius is at most what every corner fits, which makes
  a rect at most a pill.
- 4053005: Add `localize`, `normalize`, and `denormalize` to `Rect` and `Interval`. Each takes the reference as `self` and expresses a target against it. `localize` makes the target relative to the origin of the reference, `normalize` expresses it as fractions of the reference, and `denormalize` converts it back from fractions. `Rect` targets are points or rects (`Rect.denormalize(rect, Point.half)` is the center), and `Interval` targets are positions or intervals (`Interval.denormalize(interval, 0.5)` is the midpoint).

  Breaking change: `Interval.normalize` swaps its arguments. It was `Interval.normalize(subject, reference)` and is now `Interval.normalize(reference, subject)`. Both arguments are intervals, so the compiler does not flag old call sites. Swap them by hand. `Track.normalize` is unchanged.

  `Box` and `Frame` no longer use `#private` fields, so they work inside Vue `ref`/`reactive` proxies. `Rect.make` is about 40% cheaper.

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

### Patch Changes

- 4053005: `Connector.apply` keeps, of the layouts it routes in several orders, one
  whose routes that could merge run together as far as their directions
  agree, and whose routes keep out of the fan of a node's ports. The score
  it compares layouts by charges each route for the length it travels
  apart from its merge partners, up to what the way their far ends lie
  says they could share, at three quarters of a pixel per pixel. A
  crossing near a route's port now costs up to three crossings, the extra
  fading to nothing a fifth of the route's length from the port, and a
  crossing near the ports of both its routes pays it for each. The side
  search also finds a route again when it crosses another on a run they
  share, which it used to count as no crossing, so an end no longer takes
  a side whose route runs over another's on a shared line.
- 4053005: `Connector.apply` routes no longer depend on the order of the edges (with
  their `options.edges`) or of the rects' keys. The connector solves the
  edges in an order of its own, the edges between the rects nearest the
  middle of the graph first, then by their ids and the rest of their specs,
  and maps the layout back to the input order. An edge removed and added
  back at the end routes as before, and parallel edges that differ keep
  their own routes. Notes list their edges in ascending order, and the notes
  of one kind go in the order of their edges.

  Nudging also holds a segment to the room a waypoint leaves for its corner
  when the segment starts at the edge of that room. Before, it could slip
  past it and close up on a route beside it, short of the gap and without a
  note. Where that room reaches into a rect's clearance, the clearance wins,
  so no segment moves into a rect.

- 4053005: `Connector.apply` gives each auto end a weak preference for the side of
  its rect that faces where its network comes from: the mean of the centers
  of the rects at the far ends of the edges that enter the rect, for a
  target end, or that leave it, for a source end. A side costs up to a
  quarter of a corner by how far it turns from that direction. The cost
  settles near-ties, so the routes of a network come in, or leave, on one
  side, and it never turns a route the long way round.
- 4053005: `Connector.apply` now weighs how full a channel between rects is when it
  searches for routes. Each route takes its stroke and the `gap` of the
  room across the channels it runs through, and the routes of a merge take
  it as one bundle, their lanes a `mergeGap` apart, as far as they run
  together out of their shared port. A channel too narrow
  for the routes in it makes each unit of length through it cost more by
  how many routes it is over by, while a channel that only one route or one
  merge runs through never costs more, however narrow. Over a few rounds,
  pressing harder each time, the search then moves routes out of such
  channels, first the route that gains the most, so the route with the
  cheapest other way leaves a channel too narrow for it, and a route
  without one stays and is squeezed as before. The price rises smoothly as
  a channel narrows, so a route never jumps away over a pixel of room. An
  end with an auto side weighs the same price, so it comes in on a side
  whose approach has room when that costs less than squeezing through a
  full channel. Layouts whose channels all have room route as they did.
- 4053005: `Connector.apply` no longer squeezes a route onto two others that hold
  still on either side of it. The runs out of ports and through waypoints
  never move, and a route that ran between two of them, beside one
  over part of its run and the other over the rest, closer together than
  the `gap` and the strokes on both sides, had nowhere to go: the nudge
  pressed it onto them or split it into jogs, and reported a crowded
  channel between no rects. Such a route now crosses them or goes around
  them instead. It also keeps out of every other gap that narrow between
  runs that hold still, so it does not slip from one into the next.
- 4053005: `Connector.apply` keeps a route out of more of the places where nudging
  would squeeze it beside a port leg. A leg that turns off a line it shares
  with routes that cross it there now counts as reaching as far as nudging
  can stretch it, so a route that leaves that line the other way, along the
  leg, no longer ends up pinched between it and another leg. A narrow strip
  beside a leg now counts the routes already in it, so a second route no
  longer squeezes in where only one fits. And a route found again to keep out
  of such a place, or to trade ports with another, is checked again, so that
  its new route does not land in another one. Routing takes up to about a
  fifth longer.
- 4053005: `Connector.apply` routes the edges in several orders and keeps the layout
  that costs least as drawn: its length, its corners by how far they turn and
  how much smaller than the edge's `radius` they are drawn, its crossings, how
  far and how long its routes run closer together than the gap, the room its
  notes of merged ends and adornments say they lacked, and its edges without a
  route. The orders are its own canonical order, that order reversed, and the
  best order so far with the edge that costs the most moved to the front, one
  edge at a time. Ties keep the canonical order's layout, and the layout still
  does not depend on the order of the edges or of the rects' keys. Routing
  takes up to eight times as long as before.
- 4053005: `Connector.apply` also tries moving a node's whole ingress or egress to
  another side: the auto ends of the edges that enter the node, or of those
  that leave it, held together to one side while the rest stay auto. It
  keeps the layout that scores best, as it does for the orders it routes
  in. Routes that draw best leaving a node together by a side none of them
  would take alone, because each gains nothing by moving there on its own,
  now take that side.
- 4053005: `Connector.apply` keeps two more promises about the routes it draws. A
  route whose port leg runs between the lanes of another edge's merge, which
  hold still as the leg does, still steps past those lanes, but now it holds
  the leg straight out of its port until a gap and the reach of the step's
  corners short of them, comes back toward the port only as far as the
  routes beside the step need, and never crosses a rect or a merge's whisks.
  Before, the step came right where the leg left the rect around its port,
  where it could pass through the whisks of a merge on the same side and
  pull the rest of the route around them. And a port that slides to take
  out a short jog no longer leaves a kink. A jog a little longer than half of
  what its corners need slides only part of the way, so the slide never jumps
  as the jog grows, and the residue it leaves could be a fraction of a pixel
  drawn as two tiny upright corners when another route of the same merge ran
  beside it. A jog shorter than the `gap` now slants into an S even beside
  such a route, since the S strays off its legs no farther than the upright
  corners would.
- 4053005: `Connector.apply` keeps a route out of more of the narrow places beside
  port legs. A run that turns onto such a place and off it again, with no
  bend point between, used to cost nothing there, so a route could still
  lie a pixel or two from a leg, against an obstacle, and be squeezed by
  the nudge. It now counts like a run straight through. And the legs of
  routes in one group now hold the others off once they part: only the
  leg out of the shared port or group lets them run at the merge gap. A
  route that would part under its partner's leg into another rect now parts
  first and crosses the leg instead. Where the way around such a place is
  short, a route now takes it. Routing takes up to about a tenth longer.
- 4053005: `Connector.apply` closes three gaps in how the route search counts
  crossings. A route no longer jogs onto its own lane, or its own port's
  line, at the last moment to keep out of the strip beside another route's
  port leg: where the ports sit, and how close the lanes of two merges lie,
  is not the search's to change, so those lines cost it nothing there. A
  route that runs straight across the end of another route now crosses it,
  since the port or the lane's whisk past the end goes on the way the route
  arrives, so the column of a merge's lane ends is no longer a free corridor
  that routes pile onto. And a route that steps off its line by a jog
  shorter than twice its radius and later back onto the same line by
  another pays for the crossings it stepped around, less those it made on
  the way around, so weaving between two lines a pixel apart no longer
  dodges crossings for the price of a few short jogs. A jog onto another
  line for good still costs only its corners.
- 4053005: `Connector.apply` no longer swells a corner to match a gentle slanted jog it
  sits inside, far past its `radius`, and no longer leaves the corner before
  it sharp to make room. A corner inside a slanted jog grows toward the jog's
  arc only while that growth stays within both edges' radii together, by less
  as it nears that, and never into the `radius` of the corner at the other end
  of its leg.
- ebfcecd: Export prop types and remove unused shorthands.

## 0.3.3

### Patch Changes

- fix point bugs, loosen props

## 0.3.2

### Patch Changes

- fix some bugs

## 0.3.1

### Patch Changes

- fix sizing issues

## 0.3.0

### Minor Changes

- 47c28ef: overhaul everything, new functional api, new components

## 0.2.0

### Minor Changes

- initial vue api, solidified flex api

## 0.1.2

### Patch Changes

- eb95904: fix divide-by-zero issue with single child

## 0.1.1

### Patch Changes

- e494594: make flexbox 2d, add rects and frames

## 0.1.0

### Minor Changes

- testing minor release

## 0.0.1

### Patch Changes

- 7b44518: initial poc release
