import { objective } from '../../data'
import Split from '../ui/Split'

export default function Window({ goTo }) {
  return (
    <section id="window" data-section className="tall" style={{ '--h': '200vh' }}>
      <div className="sticky">
        <div className="frame" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <Split text="ABOUT" className="huge title" />
        <div className="caption shot">
          <p>{objective}</p>
          <button className="btn" onClick={() => goTo('contact')}>
            Follow me outside
          </button>
        </div>
      </div>
    </section>
  )
}
