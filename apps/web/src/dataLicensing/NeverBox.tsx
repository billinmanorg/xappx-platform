import { NEVER } from "./data";
import { Icon } from "./icons";

/** Item 7: what the inquiry never asks for. Shown before the intake and at the top of it. */
export function NeverBox() {
  return (
    <div className="dl-never" role="note">
      <h3 className="dl-h4"><Icon name="ban" size={16} /> {NEVER.title}</h3>
      <ul>{NEVER.items.map((n) => <li key={n.text}><Icon name={n.icon} size={16} />{n.text}</li>)}</ul>
    </div>
  );
}

