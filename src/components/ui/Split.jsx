// Splits a headline into characters for staggered reveals; screen readers get the plain string.
export default function Split({ text, as: Tag = 'h2', className = '' }) {
  return (
    <Tag className={`split ${className}`} aria-label={text}>
      {text.split(' ').map((word, w) => (
        <span key={w} aria-hidden="true">
          {w > 0 && ' '}
          <span className="word">
            {[...word].map((c, i) => (
              <span className="char" key={i}>
                {c}
              </span>
            ))}
          </span>
        </span>
      ))}
    </Tag>
  )
}
