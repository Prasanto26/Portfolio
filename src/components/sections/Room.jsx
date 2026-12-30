import Split from '../ui/Split'

export default function Room({ goTo, index }) {
  return (
    <section id="room" data-section className="tall" style={{ '--h': '280vh' }}>
      <div className="sticky">
        <Split text="COME IN." className="huge title" />
        <nav className="index" aria-label="Things in the room">
          {index.map(([id, label], i) => (
            <button key={id} onClick={() => goTo(id)}>
              <small>{String(i + 1).padStart(2, '0')}</small>
              {label}
            </button>
          ))}
        </nav>
      </div>
    </section>
  )
}
