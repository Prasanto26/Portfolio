import Split from '../ui/Split'

// A clean close-up of one object: big title, one line, and a way in.
function Shot({ id, title, line, action, onOpen, h = '190vh' }) {
  return (
    <section id={id} data-section className="tall" style={{ '--h': h }}>
      <div className="sticky">
        <Split text={title} className="huge title" />
        <div className="caption shot">
          <p>{line}</p>
          <button className="btn" onClick={() => onOpen(id)}>
            {action}
          </button>
        </div>
      </div>
    </section>
  )
}

const Shots = ({ onOpen }) => (
  <>
    <Shot
      id="resume"
      title="RESUME"
      line="Step through the portrait to see where I’m studying."
      action="Open resume"
      onOpen={onOpen}
    />
    <Shot
      id="skills"
      title="SKILLS"
      line="Every book on this shelf is something I work with."
      action="List all skills"
      onOpen={onOpen}
    />
    <Shot
      id="projects"
      title="PROJECTS"
      line="Healthcare AI Assistant, FileShareX and AISO. They live around the little Earth."
      action="Explore projects"
      onOpen={onOpen}
    />
    <Shot
      id="experience"
      title="EXPERIENCE"
      line="Two internships, printed as a book. Turn the pages."
      action="Open the book"
      onOpen={onOpen}
    />
    <Shot
      id="achievements"
      title="AWARDS"
      line="Small ones, but each has a story. Pick one up."
      action="See awards"
      onOpen={onOpen}
    />
    <Shot
      id="write"
      title="CONTACT"
      line="Write me a letter. The typewriter types what you type."
      action="Write a letter"
      onOpen={onOpen}
    />
    <Shot
      id="meet"
      title="MEET"
      line="Sit down. Ask me anything, or talk over a cup of tea."
      action="Get in touch"
      onOpen={onOpen}
    />
  </>
)

export default Shots
