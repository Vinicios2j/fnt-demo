import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { createBoardScene, shouldUse3D } from './board3d.js'
import FallbackBoard from './FallbackBoard.jsx'

gsap.registerPlugin(ScrollTrigger)

const WHATSAPP = 'https://wa.me/5511966538060'
const INSTAGRAM = 'https://www.instagram.com/fnt_cnc_industrial/'

const STEPS = [
  { n: '00', label: 'Base' },
  { n: '01', label: 'Trilhas' },
  { n: '02', label: 'Componentes' },
  { n: '03', label: 'Controle' },
  { n: '04', label: 'Operação' },
]

const PANELS = [
  { n: '01', t: 'Cada sinal no caminho certo.', d: 'Leitura de esquemas e rastreio de trilhas para encontrar a origem da falha.' },
  { n: '02', t: 'Componente por componente.', d: 'Capacitores, resistores e semicondutores avaliados e substituídos com critério.' },
  { n: '03', t: 'Controle e comunicação.', d: 'Processadores, conectores e interfaces revisados antes de voltar à máquina.' },
  { n: '04', t: 'De volta à produção.', d: 'Placa testada, circuito energizado, máquina pronta para operar.' },
]

const SERVICES = [
  { t: 'Manutenção de máquinas CNC', d: 'Centros de usinagem, tornos e fresadoras com diagnóstico no equipamento.', i: 'cnc' },
  { t: 'Reparo de servo drives', d: 'Análise de potência, controle e realimentação em bancada.', i: 'drive' },
  { t: 'Reparo de motores e servomotores', d: 'Enrolamentos, rolamentos, encoders e ensaios elétricos.', i: 'motor' },
  { t: 'Manutenção de comandos numéricos', d: 'Placas, fontes, IHMs e parametrização de CNC.', i: 'cn' },
  { t: 'Manutenção preventiva e corretiva', d: 'Planos de inspeção e atuação rápida em paradas.', i: 'tool' },
  { t: 'Integração e adequação NR12', d: 'Dispositivos de segurança, intertravamentos e painéis.', i: 'shield' },
]

const BRANDS = ['FANUC', 'Siemens', 'Yaskawa', 'Fagor', 'WEG', 'KUKA', 'Romi']

const DIFFS = [
  { t: 'Conhecimento técnico especializado', d: 'Eletrônica de potência, controle e mecânica de máquinas-ferramenta.' },
  { t: 'Diagnóstico de falhas', d: 'Investigação da causa, não só a troca da peça.' },
  { t: 'Soluções para equipamentos industriais', d: 'Do componente na placa ao sistema completo.' },
  { t: 'Foco na continuidade da produção', d: 'Prioridade em reduzir o tempo de máquina parada.' },
]

function Icon({ name }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }
  const paths = {
    cnc: <><rect x="3" y="4" width="18" height="12" rx="1.5" {...p} /><path d="M8 20h8M12 16v4M7 8h4M7 11h7" {...p} /></>,
    drive: <><rect x="6" y="3" width="12" height="18" rx="1.5" {...p} /><path d="M9 7h6M9 10h6M10 15h4v3h-4z" {...p} /></>,
    motor: <><circle cx="10" cy="12" r="6" {...p} /><path d="M16 12h5M10 9v6M7 12h6" {...p} /></>,
    cn: <><rect x="3" y="3" width="18" height="18" rx="2" {...p} /><path d="M7 8h4v4H7zM14 8h3M14 11h3M7 16h10" {...p} /></>,
    tool: <><path d="M14.5 5.5a4 4 0 0 0-5 5L4 16l4 4 5.5-5.5a4 4 0 0 0 5-5L16 12l-4-4z" {...p} /></>,
    shield: <><path d="M12 3l8 3v6c0 4.5-3.5 7.5-8 9-4.5-1.5-8-4.5-8-9V6z" {...p} /><path d="M9 12l2 2 4-4" {...p} /></>,
  }
  return <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">{paths[name]}</svg>
}

function WaIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3z" />
    </svg>
  )
}

function useReducedMotion() {
  const [r, setR] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const fn = () => setR(mq.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [])
  return r
}

function Stage({ reduced }) {
  const canvasRef = useRef(null)
  const wrapRef = useRef(null)
  const [use3D] = useState(() => shouldUse3D())
  const [progress, setProgress] = useState(reduced ? 1 : 0)
  const sceneRef = useRef(null)

  useEffect(() => {
    let scene
    if (use3D) {
      try {
        scene = createBoardScene(canvasRef.current)
        sceneRef.current = scene
      } catch {
        scene = null
      }
    }
    const wrap = wrapRef.current
    const ro = new ResizeObserver(() => {
      const r = wrap.getBoundingClientRect()
      scene?.resize(r.width, r.height)
    })
    ro.observe(wrap)

    let io
    if (scene) {
      scene.setProgress(reduced ? 1 : 0)
      if (reduced) scene.renderOnce()
      else {
        io = new IntersectionObserver(([e]) => (e.isIntersecting ? scene.start() : scene.stop()))
        io.observe(wrap)
      }
    }

    let st
    if (!reduced) {
      st = ScrollTrigger.create({
        trigger: '#inicio',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.6,
        onUpdate: (self) => {
          scene?.setProgress(self.progress)
          setProgress(self.progress)
        },
      })
    }
    return () => {
      st?.kill()
      io?.disconnect()
      ro.disconnect()
      scene?.dispose()
    }
  }, [use3D, reduced])

  const active = Math.min(4, Math.round(progress * 4))

  return (
    <div className="stage" aria-hidden="true">
      <div className="stage-grid" />
      <div className="stage-canvas" ref={wrapRef}>
        {use3D ? <canvas ref={canvasRef} /> : <FallbackBoard progress={progress} />}
      </div>
      <ol className="steps">
        {STEPS.map((s, i) => (
          <li key={s.n} className={i <= active ? 'on' : ''}>
            <span>{s.n}</span>{s.label}
          </li>
        ))}
      </ol>
      <div className="stage-meter"><i style={{ transform: `scaleX(${progress})` }} /></div>
    </div>
  )
}

export default function App() {
  const reduced = useReducedMotion()
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    if (reduced) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray('[data-reveal]').forEach((el) => {
        gsap.from(el, {
          y: 28, opacity: 0, duration: 0.9, ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        })
      })
      gsap.utils.toArray('[data-stagger]').forEach((group) => {
        gsap.from(group.children, {
          y: 36, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08,
          scrollTrigger: { trigger: group, start: 'top 85%', once: true },
        })
      })
      gsap.from('.hero-in', { y: 24, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.1, delay: 0.15 })
    })
    return () => ctx.revert()
  }, [reduced])

  const close = () => setMenu(false)

  return (
    <>
      <header className="top">
        <a href="#inicio" className="brand" onClick={close}>
          <span className="mark" aria-hidden="true"><i /><i /><i /></span>
          <span>FNT <b>CNC</b> Industrial</span>
        </a>
        <nav className={menu ? 'open' : ''} aria-label="Principal">
          <a href="#inicio" onClick={close}>Início</a>
          <a href="#servicos" onClick={close}>Serviços</a>
          <a href="#especialidades" onClick={close}>Especialidades</a>
          <a href="#contato" onClick={close}>Contato</a>
        </nav>
        <a className="btn btn-sm" href={WHATSAPP} target="_blank" rel="noopener noreferrer"><WaIcon /> <span>WhatsApp</span></a>
        <button className="burger" aria-label="Abrir menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
          <i /><i />
        </button>
      </header>

      <main>
        <section id="inicio" className="track">
          <Stage reduced={reduced} />
          <div className="track-content">
            <div className="hero panel">
              <p className="eyebrow hero-in">Manutenção CNC · Eletrônica industrial</p>
              <h1 className="hero-in">Precisão que movimenta sua produção.</h1>
              <p className="lead hero-in">Soluções especializadas em manutenção de máquinas CNC e eletrônica industrial.</p>
              <div className="hero-actions hero-in">
                <a className="btn" href={WHATSAPP} target="_blank" rel="noopener noreferrer">Solicitar atendimento <span aria-hidden="true">→</span></a>
                <a className="link" href="#servicos">Ver serviços</a>
              </div>
              <span className="scroll-hint hero-in" aria-hidden="true">Role para montar a placa</span>
            </div>
            {PANELS.map((p) => (
              <div className="panel step-panel" key={p.n}>
                <div className="step-card" data-reveal>
                  <span className="step-n">{p.n}</span>
                  <h2>{p.t}</h2>
                  <p>{p.d}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="servicos" className="section">
          <div className="wrap">
            <div className="sec-head">
              <p className="eyebrow" data-reveal>Serviços</p>
              <h2 data-reveal>Do diagnóstico à máquina operando.</h2>
            </div>
            <div className="cards" data-stagger>
              {SERVICES.map((s, i) => (
                <article className="card" key={s.t}>
                  <div className="card-top">
                    <span className="card-icon"><Icon name={s.i} /></span>
                    <span className="card-n">{String(i + 1).padStart(2, '0')}</span>
                  </div>
                  <h3>{s.t}</h3>
                  <p>{s.d}</p>
                  <svg className="card-trace" viewBox="0 0 200 40" aria-hidden="true">
                    <path d="M0 30 H60 L75 15 H140 L150 25 H200" />
                    <circle cx="75" cy="15" r="2.5" /><circle cx="150" cy="25" r="2.5" />
                  </svg>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="especialidades" className="section section-alt">
          <div className="wrap">
            <div className="sec-head">
              <p className="eyebrow" data-reveal>Especialidades</p>
              <h2 data-reveal>Experiência com os principais comandos e acionamentos.</h2>
            </div>
            <ul className="brands" data-stagger>
              {BRANDS.map((b) => <li key={b}>{b}</li>)}
            </ul>
            <p className="note" data-reveal>Marcas citadas apenas como referência de equipamentos atendidos. Não há parceria oficial nem vínculo com os fabricantes.</p>
          </div>
        </section>

        <section className="section">
          <div className="wrap diffs-wrap">
            <div className="sec-head">
              <p className="eyebrow" data-reveal>Diferenciais</p>
              <h2 data-reveal>Por que a FNT.</h2>
            </div>
            <ol className="diffs" data-stagger>
              {DIFFS.map((d, i) => (
                <li key={d.t}>
                  <span className="diff-n">{String(i + 1).padStart(2, '0')}</span>
                  <div><h3>{d.t}</h3><p>{d.d}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="contato" className="cta">
          <div className="wrap">
            <svg className="cta-lines" viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 220 H300 L340 180 H620 L650 210 H1200" />
              <path d="M0 80 H180 L220 120 H520 L560 80 H1200" />
            </svg>
            <h2 data-reveal>Sua produção não pode parar.</h2>
            <p className="lead" data-reveal>Fale com a equipe técnica e descreva o equipamento e a falha.</p>
            <div className="cta-actions" data-reveal>
              <a className="btn btn-lg" href={WHATSAPP} target="_blank" rel="noopener noreferrer"><WaIcon /> Falar no WhatsApp</a>
              <a className="btn btn-ghost" href={INSTAGRAM} target="_blank" rel="noopener noreferrer">Instagram</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="wrap foot-in">
          <span>FNT CNC Industrial</span>
          <span className="demo-tag">Demonstração não oficial · site conceitual</span>
          <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer">@fnt_cnc_industrial</a>
        </div>
      </footer>
    </>
  )
}
