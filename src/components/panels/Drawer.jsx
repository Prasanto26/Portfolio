import { profile, skills, projects, experience, achievements, education, objective } from '../../data'
import LetterForm from './LetterForm'

export default function Drawer({ id, project, select, onClose, goTo }) {
  const p = projects[project]
  const body = {
    resume: () => (
      <>
        <img className="me" src={profile.photo} alt={profile.name} />
        <h3>{education.degree}</h3>
        <p className="muted">
          {education.school}
          <br />
          {education.when}
        </p>
        <p>{objective}</p>
        <p className="muted">Focus area: {education.focus}</p>
        <ul className="chips">
          {education.coursework.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <a className="btn" href={profile.resume} download="Prasanto-Mahato-Resume.pdf">
          Download PDF
        </a>
      </>
    ),
    skills: () =>
      skills.map(([group, items]) => (
        <div key={group}>
          <h4>{group}</h4>
          <ul className="chips">
            {items.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      )),
    projects: () => (
      <>
        <div className="tabs" role="tablist">
          {projects.map((x, i) => (
            <button key={x.name} role="tab" aria-selected={i === project} onClick={() => select(i)}>
              0{i + 1}
            </button>
          ))}
        </div>
        <div className="swap" key={p.name} role="tabpanel">
          <p className="eyebrow">{p.tag}</p>
          <h3>{p.name}</h3>
          <p className="muted">{p.role}</p>
          <ul className="points">
            {p.points.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <ul className="chips">
            {p.stack.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      </>
    ),
    experience: () => (
      <>
        <ol className="timeline">
          {experience.map((e) => (
            <li key={e.title}>
              <p className="eyebrow">{e.when}</p>
              <h3>{e.title}</h3>
              <p className="muted">{e.org}</p>
            </li>
          ))}
        </ol>
        <p className="muted">Also certified: Design Fundamentals with AI, Adobe (March 2026, 100%).</p>
        <p className="muted">
          Now learning Full Stack Java. Self-study: MySQL, Data Structures &amp; Algorithms, Prompt Engineering and
          System Design.
        </p>
      </>
    ),
    achievements: () => (
      <ul className="awards">
        {achievements.map((a) => (
          <li key={a.title}>
            <b>{a.big}</b>
            <div>
              <h3>{a.title}</h3>
              <p className="muted">{a.text}</p>
            </div>
          </li>
        ))}
      </ul>
    ),
    write: () => <LetterForm />,
    meet: () => (
      <>
        <p>I’m glad to talk about projects, internships and opportunities.</p>
        <a className="btn" href={`mailto:${profile.email}`}>
          Email me
        </a>{' '}
        {profile.phone && (
          <a className="btn" href={`tel:${profile.phone.replace(/\s/g, '')}`}>
            {profile.phone}
          </a>
        )}
        <p className="muted sel">{profile.email}</p>
      </>
    ),
  }[id]
  if (!body) return null
  return (
    <aside className="panel" role="dialog" aria-label="Details" data-lenis-prevent>
      <button className="x" onClick={onClose} aria-label="Close">
        ×
      </button>
      {body()}
    </aside>
  )
}
