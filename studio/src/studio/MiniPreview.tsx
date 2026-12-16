import { useLayoutEffect, useRef, useState } from 'react'
import type { Block, Portal } from '../types'
import { GuestProvider, Photo, themeVars } from '../guest/context'
import { BlockView } from '../guest/sections'
import { Footer, Header } from '../guest/GuestShell'

const W = 390 // drawn at real phone width, then zoomed down to the tile

/** The real component, rendered at a given layout and shrunk into a layout tile, so the tile always matches the portal. */
export function MiniPreview({ portal, block, layout, pageId }: { portal: Portal; block: Block; layout: 0 | 1 | 2; pageId: string }) {
  const box = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [k, setK] = useState(0.2)
  // Fit the whole component in the square tile: tall layouts shrink further instead of being cut off.
  useLayoutEffect(() => {
    const el = box.current, body = inner.current; if (!el || !body) return
    const fit = () => { const natural = body.scrollHeight || 1; setK(Math.min(el.clientWidth / W, el.clientHeight / natural)) }
    const ro = new ResizeObserver(fit); ro.observe(el); ro.observe(body); return () => ro.disconnect()
  }, [])
  const p: Portal = { ...portal, theme: { ...portal.theme } } // shallow: nothing below is mutated deeply
  const b: Block = { ...block, layout }
  const styles = ['solid', 'transparent', 'minimal'] as const
  let body
  if (block.type === 'header') {
    p.theme.header = styles[layout]; p.header = { ...b, vis: { ...b.vis, hidden: false } }
    const hero = portal.pages.flatMap(x => x.blocks).find(x => x.type === 'hero')
    body = <div className="relative">
      <Header overlay={layout === 1} />
      <Photo src={hero?.content.image} phone={hero?.content.imageMobile} icon="mountain" className={layout === 1 ? 'aspect-[4/5]' : 'aspect-[16/10]'} />
    </div>
  } else if (block.type === 'footer') {
    p.footer = { ...b, vis: { ...b.vis, hidden: false } }
    body = <Footer />
  } else body = <BlockView block={b} />
  // A breadcrumb only shows on inner pages, so preview it on one.
  const pid = block.type === 'breadcrumb' && pageId === portal.pages[0].id ? portal.pages[1]?.id || pageId : pageId
  return (
    <div ref={box} className="w-full h-full overflow-hidden pointer-events-none select-none grid place-items-center" inert aria-hidden="true">
      <GuestProvider portal={p} mode="guest" desktop={false} pageId={pid} go={() => {}}>
        <div style={{ zoom: k }}><div ref={inner} className="g-root" style={{ ...themeVars(p.theme), width: W }}>{body}</div></div>
      </GuestProvider>
    </div>
  )
}
