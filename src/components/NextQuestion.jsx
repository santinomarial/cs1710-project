import "./NextQuestion.css";

// A chapter's last line: the question the next chapter answers, as a link into it.
export default function NextQuestion({ href, lead, children }) {
  return <a className="next-question" href={href}>
    {lead && <span className="next-lead">{lead}</span>}
    <span className="next-ask">{children}<i aria-hidden="true">↓</i></span>
  </a>;
}
