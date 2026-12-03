import {
  acquirePosition,
  createDropShadow,
  createSvgEffects,
  generateClipPath,
  getLayoutSize,
  observeAnchor,
  observeResize,
  parseBorder,
  parseBoxShadow,
  releasePosition,
  type BorderConfig,
  type DropShadowHandle,
  type EffectsConfig,
  type ShadowConfig,
  type SmoothCornerOptions,
  type SvgEffectsHandle,
} from "@lisse/core"

const SMOOTHING = 0.6
const MIN_RADIUS = 3
const CANDIDATES = '[class*="rounded"]'
const OPTED_OUT = '[data-squircle="off"]'
const SELF_MANAGED = '[data-sonner-toast], [data-vaul-drawer], [data-slot="tooltip-content"]'
const HIDDEN_BORDER = "linear-gradient(transparent, transparent) 1"
const WATCHED_ATTRIBUTES = [
  "class",
  "aria-invalid",
  "aria-expanded",
  "aria-checked",
  "aria-selected",
  "aria-pressed",
  "data-state",
  "data-disabled",
  "data-range-start",
  "data-range-middle",
  "data-range-end",
  "data-selected-single",
  "disabled",
]
const EVENTS = [
  "focusin",
  "focusout",
  "pointerover",
  "pointerout",
  "transitionend",
  "animationstart",
  "animationend",
  "animationcancel",
] as const

type Corners = [number, number, number, number]

interface Layers {
  below: HTMLElement
  above: HTMLElement
}

interface Snapshot {
  width: number
  height: number
  rendered: boolean
  layered: boolean
  zIndex: string
  hostPosition: "fixed" | "absolute"
  border?: BorderConfig
  outline?: BorderConfig
  drops: ShadowConfig[]
  position: [number, number]
}

interface Entry {
  el: HTMLElement
  corners: Corners
  inline: { borderRadius: string; borderImage: string; clipPath: string }
  suspended: boolean
  anchor: HTMLElement | null
  layers: Layers | null
  acquired: boolean
  effects?: SvgEffectsHandle
  shadow?: DropShadowHandle
  effectsLayer?: SVGSVGElement
  shadowLayer?: SVGSVGElement
  clipKey: string
  signature: string
  stopResize: () => void
  stopAnchor?: () => void
}

const entries = new Map<HTMLElement, Entry>()
const pending = new Set<Entry>()
let frame: number | undefined
let observers: MutationObserver[] = []

function cornersOf(cs: CSSStyleDeclaration): Corners {
  return [
    parseFloat(cs.borderTopLeftRadius) || 0,
    parseFloat(cs.borderTopRightRadius) || 0,
    parseFloat(cs.borderBottomRightRadius) || 0,
    parseFloat(cs.borderBottomLeftRadius) || 0,
  ]
}

function probeCorners(el: HTMLElement, inlineRadius: string): Corners {
  const probe = el.cloneNode(false) as HTMLElement
  probe.removeAttribute("id")
  probe.setAttribute("data-squircle", "off")
  probe.setAttribute("aria-hidden", "true")
  probe.style.borderRadius = inlineRadius
  probe.style.position = "absolute"
  probe.style.visibility = "hidden"
  probe.style.pointerEvents = "none"
  probe.style.transition = "none"
  el.after(probe)
  const corners = cornersOf(getComputedStyle(probe))
  probe.remove()
  return corners
}

function withoutTransition(el: HTMLElement, write: () => void) {
  const transition = el.style.transition
  el.style.transition = "none"
  write()
  void getComputedStyle(el).borderTopLeftRadius
  el.style.transition = transition
}

function toOptions([tl, tr, br, bl]: Corners): SmoothCornerOptions {
  if (tl === tr && tr === br && br === bl) return { radius: tl, smoothing: SMOOTHING }
  return {
    topLeft: { radius: tl, smoothing: SMOOTHING },
    topRight: { radius: tr, smoothing: SMOOTHING },
    bottomRight: { radius: br, smoothing: SMOOTHING },
    bottomLeft: { radius: bl, smoothing: SMOOTHING },
  }
}

function isCapsule(corners: Corners, width: number, height: number) {
  return Math.max(...corners) >= Math.min(width, height) / 2
}

function hasRunningAnimation(el: HTMLElement) {
  return el
    .getAnimations()
    .some(
      (animation) =>
        typeof CSSAnimation !== "undefined" &&
        animation instanceof CSSAnimation &&
        (animation.playState === "running" || animation.playState === "paused"),
    )
}

function fade<T extends { opacity: number }>(value: T, opacity: number): T {
  return opacity >= 1 ? value : { ...value, opacity: value.opacity * opacity }
}

function read(entry: Entry): Snapshot {
  const { el } = entry
  const cs = getComputedStyle(el)
  const { width, height } = getLayoutSize(el, cs)
  const rendered = width > 0 && height > 0 && el.getClientRects().length > 0
  const opacity = parseFloat(cs.opacity) || 0
  const layered =
    cs.position === "fixed" ||
    (cs.position !== "static" && cs.zIndex !== "auto") ||
    el.parentElement === document.body

  let ring: BorderConfig | undefined
  const drops: ShadowConfig[] = []
  for (const shadow of parseBoxShadow(cs.boxShadow).shadow ?? []) {
    const isRing = shadow.blur === 0 && shadow.offsetX === 0 && shadow.offsetY === 0
    if (!isRing) drops.push(fade(shadow, opacity))
    else if (shadow.spread > (ring?.width ?? 0)) {
      ring = { width: shadow.spread, color: shadow.color, opacity: shadow.opacity }
    }
  }

  const outlineWidth = parseFloat(cs.outlineWidth) || 0
  const outline =
    cs.outlineStyle !== "none" && outlineWidth > (ring?.width ?? 0)
      ? { width: outlineWidth, color: cs.outlineColor, opacity: 1 }
      : ring
  const border = parseBorder(el, cs)

  return {
    width,
    height,
    rendered,
    layered,
    zIndex: cs.zIndex,
    hostPosition: cs.position === "fixed" ? "fixed" : "absolute",
    border: border && fade(border, opacity),
    outline: outline && fade(outline, opacity),
    drops,
    position: layered ? [0, 0] : [el.offsetLeft, el.offsetTop],
  }
}

function createHost(snapshot: Snapshot) {
  const host = document.createElement("div")
  host.setAttribute("aria-hidden", "true")
  host.style.cssText = `position:${snapshot.hostPosition};inset:0;pointer-events:none;z-index:${snapshot.zIndex}`
  return host
}

function placeFirst(anchor: HTMLElement) {
  const overlay = anchor.lastElementChild
  if (overlay && overlay !== anchor.firstChild) anchor.insertBefore(overlay, anchor.firstChild)
}

function takeLayer(anchor: HTMLElement) {
  const layer = anchor.lastElementChild
  return layer instanceof SVGSVGElement ? layer : undefined
}

function pinLayer(layer: SVGSVGElement | undefined, width: number, height: number) {
  if (!layer) return
  Object.assign(layer.style, {
    width: `${width}px`,
    height: `${height}px`,
    minWidth: "0",
    minHeight: "0",
    maxWidth: "none",
    maxHeight: "none",
    margin: "0",
    padding: "0",
    border: "0",
  })
}

function dropEffects(entry: Entry) {
  entry.effects?.destroy()
  entry.shadow?.destroy()
  entry.stopAnchor?.()
  if (entry.acquired && entry.anchor) releasePosition(entry.anchor)
  entry.layers?.below.remove()
  entry.layers?.above.remove()
  entry.effects = entry.shadow = entry.stopAnchor = undefined
  entry.effectsLayer = entry.shadowLayer = undefined
  entry.anchor = entry.layers = null
  entry.acquired = false
  entry.signature = ""
}

function restore(entry: Entry) {
  dropEffects(entry)
  const { el, inline } = entry
  entry.clipKey = ""
  withoutTransition(el, () => {
    el.style.clipPath = inline.clipPath
    el.style.borderRadius = inline.borderRadius
    el.style.borderImage = inline.borderImage
  })
}

function prepareLayers(entry: Entry, snapshot: Snapshot) {
  const { el } = entry
  const layers = entry.layers
  const stale =
    !layers ||
    layers.above.style.zIndex !== snapshot.zIndex ||
    layers.above.style.position !== snapshot.hostPosition ||
    layers.below.nextElementSibling !== el ||
    el.nextElementSibling !== layers.above
  if (!stale) return layers
  dropEffects(entry)
  const next = { below: createHost(snapshot), above: createHost(snapshot) }
  el.before(next.below)
  el.after(next.above)
  entry.layers = next
  return next
}

function prepareAnchor(entry: Entry) {
  const anchor = entry.el.parentElement
  if (!anchor) return null
  if (entry.anchor === anchor && !entry.layers) return anchor
  dropEffects(entry)
  entry.anchor = anchor
  entry.acquired = acquirePosition(anchor)
  entry.stopAnchor = observeAnchor(anchor, entry.el)
  return anchor
}

function write(entry: Entry, snapshot: Snapshot) {
  const { el } = entry
  if (entry.suspended || !el.isConnected) return
  if (!snapshot.rendered) {
    if (entry.anchor || entry.layers) dropEffects(entry)
    return
  }
  if (isCapsule(entry.corners, snapshot.width, snapshot.height)) {
    if (entry.clipKey || entry.anchor || entry.layers) restore(entry)
    return
  }

  const options = toOptions(entry.corners)
  const clipKey = `${snapshot.width}x${snapshot.height}:${entry.corners.join(",")}`
  if (clipKey !== entry.clipKey) {
    if (!entry.clipKey) withoutTransition(el, () => (el.style.borderRadius = "0px"))
    el.style.clipPath = generateClipPath(snapshot.width, snapshot.height, options)
    entry.clipKey = clipKey
  }

  const borderImage = snapshot.border ? HIDDEN_BORDER : entry.inline.borderImage
  if (el.style.borderImage !== borderImage) el.style.borderImage = borderImage

  const effects: EffectsConfig = { innerBorder: snapshot.border, outerBorder: snapshot.outline }
  const needsEffects = Boolean(snapshot.border || snapshot.outline || snapshot.drops.length)
  if (!needsEffects) {
    if (entry.anchor || entry.layers) dropEffects(entry)
    return
  }

  const signature = JSON.stringify([clipKey, snapshot.layered, snapshot.zIndex, effects, snapshot.drops, snapshot.position])
  if (signature === entry.signature) return

  let effectsAnchor: HTMLElement
  let shadowAnchor: HTMLElement
  if (snapshot.layered) {
    const layers = prepareLayers(entry, snapshot)
    effectsAnchor = layers.above
    shadowAnchor = layers.below
  } else {
    const anchor = prepareAnchor(entry)
    if (!anchor) return
    effectsAnchor = shadowAnchor = anchor
  }
  entry.signature = signature

  if (!entry.effects) {
    entry.effects = createSvgEffects(effectsAnchor, el)
    entry.effectsLayer = takeLayer(effectsAnchor)
    if (!snapshot.layered) placeFirst(effectsAnchor)
  }
  entry.effects.update(options, effects, snapshot.width, snapshot.height)
  pinLayer(entry.effectsLayer, snapshot.width, snapshot.height)

  if (snapshot.drops.length > 0) {
    if (!entry.shadow) {
      entry.shadow = createDropShadow(shadowAnchor, el)
      entry.shadowLayer = takeLayer(shadowAnchor)
      if (!snapshot.layered) placeFirst(shadowAnchor)
    }
    entry.shadow.update(options, snapshot.drops, snapshot.width, snapshot.height)
    pinLayer(entry.shadowLayer, snapshot.width, snapshot.height)
  } else if (entry.shadow) {
    entry.shadow.destroy()
    entry.shadow = entry.shadowLayer = undefined
  }
}

function flush() {
  frame = undefined
  const batch = [...pending].filter((entry) => entries.get(entry.el) === entry && !entry.suspended)
  pending.clear()
  const snapshots = batch.map(read)
  batch.forEach((entry, index) => write(entry, snapshots[index]))
}

function schedule(entry: Entry) {
  pending.add(entry)
  frame ??= requestAnimationFrame(flush)
}

function isCandidate(node: Element): node is HTMLElement {
  if (!(node instanceof HTMLElement) || entries.has(node)) return false
  if (node.matches(SELF_MANAGED) || node.closest(OPTED_OUT)) return false
  const display = getComputedStyle(node).display
  return display !== "inline" && display !== "contents"
}

function enhance(el: HTMLElement) {
  if (!isCandidate(el)) return
  const corners = cornersOf(getComputedStyle(el))
  if (Math.max(...corners) < MIN_RADIUS) return
  const { width, height } = getLayoutSize(el)
  if (width > 0 && height > 0 && isCapsule(corners, width, height)) return

  const entry: Entry = {
    el,
    corners,
    inline: {
      borderRadius: el.style.borderRadius,
      borderImage: el.style.borderImage,
      clipPath: el.style.clipPath,
    },
    suspended: hasRunningAnimation(el),
    anchor: null,
    layers: null,
    acquired: false,
    clipKey: "",
    signature: "",
    stopResize: () => {},
  }
  entries.set(el, entry)
  el.setAttribute("data-squircle", "")
  entry.stopResize = observeResize(el, () => schedule(entry))
}

function release(el: HTMLElement) {
  const entry = entries.get(el)
  if (!entry) return
  entries.delete(el)
  pending.delete(entry)
  entry.stopResize()
  restore(entry)
  el.removeAttribute("data-squircle")
}

function scan(root: Element) {
  if (root.matches(CANDIDATES)) enhance(root as HTMLElement)
  root.querySelectorAll<HTMLElement>(CANDIDATES).forEach(enhance)
}

function scheduleAncestors(node: EventTarget | null) {
  let el = node instanceof Element ? node : null
  while (el) {
    const entry = entries.get(el as HTMLElement)
    if (entry) schedule(entry)
    el = el.parentElement
  }
}

function onAnimation(event: AnimationEvent) {
  const entry = entries.get(event.target as HTMLElement)
  if (!entry) return
  if (event.type === "animationstart") {
    if (!entry.suspended) {
      entry.suspended = true
      restore(entry)
    }
  } else if (entry.suspended && !hasRunningAnimation(entry.el)) {
    entry.suspended = false
    schedule(entry)
  }
}

function onEvent(event: Event) {
  if (event.type.startsWith("animation")) onAnimation(event as AnimationEvent)
  else scheduleAncestors(event.target)
}

function onMutations(mutations: MutationRecord[]) {
  let removed = false
  for (const mutation of mutations) {
    if (mutation.type === "childList") {
      mutation.addedNodes.forEach((node) => {
        if (node instanceof HTMLElement) scan(node)
      })
      removed ||= mutation.removedNodes.length > 0
      for (const child of (mutation.target as Element).children) {
        const sibling = entries.get(child as HTMLElement)
        if (sibling) schedule(sibling)
      }
      continue
    }
    const target = mutation.target as HTMLElement
    const entry = entries.get(target)
    if (entry) {
      entry.corners = probeCorners(target, entry.inline.borderRadius)
      if (Math.max(...entry.corners) < MIN_RADIUS) release(target)
      else schedule(entry)
    } else if (mutation.attributeName === "class" && target.matches?.(CANDIDATES)) {
      enhance(target)
    }
    scheduleAncestors(target.parentElement)
  }
  if (removed) for (const el of [...entries.keys()]) if (!el.isConnected) release(el)
}

export function startSquircles() {
  if (observers.length > 0) return
  scan(document.body)

  const tree = new MutationObserver(onMutations)
  tree.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: WATCHED_ATTRIBUTES,
  })
  const theme = new MutationObserver(() => entries.forEach(schedule))
  theme.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "style", "data-theme"],
  })
  observers = [tree, theme]

  for (const type of EVENTS) {
    document.addEventListener(type, onEvent, { capture: true, passive: true })
  }
}

export function stopSquircles() {
  observers.forEach((observer) => observer.disconnect())
  observers = []
  for (const type of EVENTS) {
    document.removeEventListener(type, onEvent, { capture: true })
  }
  if (frame !== undefined) cancelAnimationFrame(frame)
  frame = undefined
  pending.clear()
  for (const el of [...entries.keys()]) release(el)
}
