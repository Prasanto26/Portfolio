import { profile, nav } from '../../data'

export default function Header({ active, menu, lamp, inRoom, goTo, onToggleLamp, onToggleMenu }) {
  return (
    <header className="top">
      <button className="logo" onClick={() => goTo('hero')}>
        {profile.first}.
      </button>
      <nav className={menu ? 'open' : ''} aria-label="Sections">
        {nav.map(([id, label]) => (
          <button key={id} className={active === id ? 'on' : ''} onClick={() => goTo(id)}>
            {label}
          </button>
        ))}
      </nav>
      <div className="right">
        {inRoom && (
          <button
            className={`cord ${lamp ? '' : 'off'}`}
            onClick={onToggleLamp}
            aria-pressed={lamp}
            aria-label="Toggle room light"
          >
            <i />
          </button>
        )}
        <button className="talk-btn" onClick={() => goTo('contact')}>
          Let’s talk
        </button>
        <button className="burger" onClick={() => onToggleMenu()} aria-expanded={menu} aria-label="Menu">
          <span />
          <span />
        </button>
      </div>
    </header>
  )
}
