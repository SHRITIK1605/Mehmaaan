import { useLayoutEffect, useRef, useState } from 'react'
import type { Block, Portal } from '../types'
import { GuestProvider, themeVars } from '../guest/context'
import { BlockView } from '../guest/sections'
import { Footer, Header } from '../guest/GuestShell'

const PHONE = 390 // drawn at real phone width, then zoomed down to the tile

/** A low-fidelity wireframe of the component in a given layout: drawn from the real component (so the structure always matches), with text as grey bars and photos as crossed boxes. */
export function MiniPreview({ portal, block, layout, pageId, desktop = false }: { portal: Portal; block: Block; layout: 0 | 1 | 2; pageId: string; desktop?: boolean }) {
  // Thin bars (header, announcement) are drawn narrower so they stay readable in a small tile. Desktop tiles are drawn at a laptop-ish width.
  const thin = block.type === 'header' || block.type === 'announcement' || block.type === 'breadcrumb'
  const W = desktop ? (thin ? 700 : 960) : thin ? 250 : PHONE
  const box = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [k, setK] = useState(0.2)
  // Fit the whole component in the square tile: tall layouts shrink further instead of being cut off.
  useLayoutEffect(() => {
    const el = box.current, body = inner.current; if (!el || !body) return
    const fit = () => { const natural = body.scrollHeight || 1; setK(Math.min(el.clientWidth / W, el.clientHeight / natural)) }
    const ro = new ResizeObserver(fit); ro.observe(el); ro.observe(body); return () => ro.disconnect()
  }, [W])
  const p: Portal = { ...portal, theme: { ...portal.theme } } // shallow: nothing below is mutated deeply
  const b: Block = { ...block, layout, layoutDesktop: layout }
  const styles = ['solid', 'transparent', 'minimal'] as const
  let body
  if (block.type === 'header') {
    // Only the header: "over the hero" sits on an image placeholder so the see-through bar reads.
    p.theme.header = p.theme.headerDesktop = styles[layout]; p.header = { ...b, vis: { ...b.vis, hidden: false } }
    body = layout === 1 ? <div className="g-photo relative h-16"><Header overlay /></div> : <Header overlay={false} />
  } else if (block.type === 'footer') {
    p.footer = { ...b, vis: { ...b.vis, hidden: false } }
    body = <Footer />
  } else body = <BlockView block={b} />
  // A breadcrumb only shows on inner pages, so preview it on one.
  const pid = block.type === 'breadcrumb' && pageId === portal.pages[0].id ? portal.pages[1]?.id || pageId : pageId
  return (
    <div ref={box} className="w-full h-full overflow-hidden pointer-events-none select-none grid place-items-center" inert aria-hidden="true">
      <GuestProvider portal={p} mode="guest" desktop={desktop} pageId={pid} go={() => {}}>
        <div style={{ zoom: k }}><div ref={inner} className="g-root wire" style={{ ...themeVars(p.theme), width: W }}>{body}</div></div>
      </GuestProvider>
    </div>
  )
}
