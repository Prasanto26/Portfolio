import { why } from '../../data'
import Split from '../ui/Split'

export default function WhyMe() {
  return (
    <section id="why" data-section className="tall" style={{ '--h': '300vh' }}>
      <div className="sticky">
        <Split text="WHY ME?" className="huge title" />
        <ol className="nodes">
          {why.map((n) => (
            <li className="node" key={n.title}>
              <div>
                <h3>{n.title}</h3>
                {n.lines.map((l) => (
                  <p key={l}>{l}</p>
                ))}
              </div>
            </li>
          ))}
        </ol>
        <p className="caption">
          I design the database, write the API
          <br />
          and build the screen that uses it.
        </p>
      </div>
    </section>
  )
}
