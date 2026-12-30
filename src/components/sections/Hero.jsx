import { profile } from '../../data'
import Split from '../ui/Split'

export default function Hero() {
  return (
    <section id="hero" data-section className="tall" style={{ '--h': '250vh' }}>
      <div className="sticky hero">
        <Split as="h1" text={`${profile.first}.`} className="mega hero-title" />
        <div className="hero-meta">
          <p>
            <strong>{profile.name}</strong>
            <br />
            {profile.location}
          </p>
          <p className="hint">
            Scroll
            <i aria-hidden="true" />
          </p>
        </div>
      </div>
    </section>
  )
}
