import { profile } from '../../data'
import Medal from '../ui/Medal'
import Split from '../ui/Split'

const ticker = [
  'Java',
  'Spring Boot',
  'React.js',
  'MySQL',
  'PostgreSQL',
  'REST APIs',
  'Python',
  'Git',
  'System Design',
  'UI/UX',
]

export default function Trades({ flip, setFlip, goTo }) {
  const tilt = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - 0.5) * -10}deg`)
    e.currentTarget.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`)
  }
  const reset = (e) => {
    e.currentTarget.style.setProperty('--rx', '0deg')
    e.currentTarget.style.setProperty('--ry', '0deg')
  }
  return (
    <section id="trades" data-section className="trades" aria-label="At a glance">
      <div className="trades-in">
        <button
          className={`card ${flip ? 'flip' : ''}`}
          onClick={() => setFlip(!flip)}
          onPointerMove={tilt}
          onPointerLeave={reset}
          aria-label="Flip the playing card"
        >
          <span className="card-in">
            <span className="face front">
              <span className="corner">
                J<br />♠
              </span>
              <span className="corner br">
                J<br />♠
              </span>
              <Medal />
              <span className="band">
                JACK OF ALL TRADES
                <br />
                <i>JACK OF ALL TRADES</i>
              </span>
              <span className="flipx">
                <Medal />
              </span>
            </span>
            <span className="face back">
              <span className="seal">
                ♠<br />
                One focus.<small>That one is Java.</small>
              </span>
            </span>
          </span>
        </button>
        <div className="bento">
          <div className="tile orange wide">
            <Split text="Jack of all trades" className="tile-title" />
            <div className="marquee" aria-hidden="true">
              <div>
                {[...ticker, ...ticker].map((t, i) => (
                  <span key={i}>{t} ◆</span>
                ))}
              </div>
            </div>
          </div>
          <div className="tile sun">
            <small>By day</small>
            <h3>I study</h3>
            <p>CSE at GIET University</p>
          </div>
          <div className="tile night">
            <small>By night</small>
            <h3>I build</h3>
            <p>3 web app projects</p>
          </div>
          <div className="tile red">
            <span className="checks" aria-hidden="true" />
            <h3>Humans stay in the loop.</h3>
            <p>AISO’s design asks for approval before controlled code execution.</p>
          </div>
          <div className="tile blue">
            <b>2</b>
            <p>internships</p>
          </div>
          <button className="tile sand" onClick={() => goTo('contact')}>
            <h3>Tea?</h3>
            <p>Let’s talk ↗</p>
          </button>
        </div>
      </div>
      <footer>
        <span>
          © {new Date().getFullYear()} {profile.name}{' '}
          <small className="credit">· Earth imagery: NASA, Solar System Scope (CC BY 4.0)</small>
        </span>
        <button onClick={() => goTo('hero', true)}>Play it again ↻</button>
      </footer>
    </section>
  )
}
