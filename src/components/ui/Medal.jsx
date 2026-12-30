import { profile } from '../../data'

const Medal = () => (
  <span className="medal">{profile.face ? <img src={profile.face} alt={profile.name} /> : profile.initials}</span>
)

export default Medal
