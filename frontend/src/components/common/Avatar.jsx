import { getAvatarHue, getInitials } from '../../utils/formatters.js';

/** Round badge with the person's initials on a colour that is stable for that name. */
export default function Avatar({ firstName, lastName, size = 38 }) {
  const hue = getAvatarHue(`${firstName} ${lastName}`);
  return (
    <span
      className="avatar"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: `linear-gradient(135deg, hsl(${hue} 70% 58%), hsl(${(hue + 40) % 360} 70% 45%))`,
      }}
    >
      {getInitials(firstName, lastName)}
    </span>
  );
}
