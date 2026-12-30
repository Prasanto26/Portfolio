import Split from '../ui/Split'

export default function Statement() {
  return (
    <section id="statement" data-section className="tall" style={{ '--h': '200vh' }}>
      <div className="sticky statement">
        <Split text="I BUILD FULL STACK APPS WITH JAVA" className="huge" />
      </div>
    </section>
  )
}
