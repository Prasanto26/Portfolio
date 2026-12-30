import { useState } from 'react'
import { profile } from '../../data'
import Split from '../ui/Split'

export default function Contact() {
  const [copied, setCopied] = useState('')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied('Copied')
    } catch {
      setCopied('Select and copy the address')
    }
    setTimeout(() => setCopied(''), 2500)
  }
  const cards = [
    { k: 'in', name: 'LinkedIn', href: profile.linkedin, cls: 'li', note: 'Connect' },
    { k: '‹ ›', name: 'GitHub', href: profile.github, cls: 'gh', note: 'See the code' },
    { k: '@', name: 'Email', href: `mailto:${profile.email}`, cls: 'em', note: 'Write to me' },
    {
      k: 'CV',
      name: 'Resume',
      href: profile.resume,
      cls: 'gh',
      note: 'Download',
      download: 'Prasanto-Mahato-Resume.pdf',
    },
    {
      k: '✆',
      name: 'Phone',
      href: profile.phone && `tel:${profile.phone.replace(/\s/g, '')}`,
      cls: 'li',
      note: 'Call me',
    },
  ]
    .filter((c) => c.href)
    .slice(0, 3)
  return (
    <section id="contact" data-section className="contact">
      <div className="talk">
        <Split text="LET’S TALK" className="mega navy" />
        <p className="lead" data-reveal>
          I’m looking for an opportunity to contribute to real projects.
        </p>
        <div className="direct" data-reveal>
          <a className="btn solid" href={`mailto:${profile.email}`}>
            Email me
          </a>
          <button className="btn" onClick={copy}>
            {copied || 'Copy email'}
          </button>
        </div>
      </div>
      <div className="close">
        <Split text="Stay close" className="huge navy" />
        <div className="line">
          {cards.map((c) => (
            <a
              key={c.name}
              className={`hang ${c.cls}`}
              href={c.href}
              target={c.href.startsWith('http') ? '_blank' : undefined}
              rel="noreferrer"
              download={c.download}
              data-reveal
            >
              <i />
              <b>{c.k}</b>
              <span>
                {c.name}
                <small>{c.note} ↗</small>
              </span>
            </a>
          ))}
        </div>
        <p className="addr">{profile.email}</p>
      </div>
    </section>
  )
}
