import { objective } from '../../data'
import Split from '../ui/Split'

const beats = [
  ['FROM GUNUPUR', objective],
  ['BY DAY, I STUDY', 'B.Tech in Computer Science and Engineering at GIET University, 2024 to 2028.'],
  ['BY NIGHT, I BUILD', 'Web apps with Java, Spring Boot and React. There’s always something on the desk.'],
]

export default function About({ beat }) {
  return (
    <section id="about" data-section className="tall" style={{ '--h': '460vh' }}>
      <div className="sticky">
        {beats.map(([t, p], i) => (
          <div className={`beat ${beat === i ? 'on' : ''}`} key={t}>
            <Split text={t} className="huge" />
            <p>{p}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
