import { useState } from 'react'
import { profile } from '../../data'
import { store } from '../../store/scrollStore'

export default function LetterForm() {
  const [msg, setMsg] = useState({ name: '', text: store.typed })
  const send = (e) => {
    e.preventDefault()
    const q = `subject=${encodeURIComponent(`Portfolio message from ${msg.name}`)}&body=${encodeURIComponent(`${msg.text}\n\n${msg.name}`)}`
    window.location.href = `mailto:${profile.email}?${q}`
  }
  return (
    <form onSubmit={send}>
      <label>
        Your name
        <input
          required
          value={msg.name}
          onChange={(e) => setMsg({ ...msg, name: e.target.value })}
          autoComplete="name"
        />
      </label>
      <label>
        Letter
        <textarea
          required
          rows="4"
          value={msg.text}
          onChange={(e) => {
            store.typed = e.target.value
            setMsg({ ...msg, text: e.target.value })
          }}
        />
      </label>
      <button className="btn">Open in my email app</button>
      <p className="muted">
        Or write to <span className="sel">{profile.email}</span>
      </p>
    </form>
  )
}
