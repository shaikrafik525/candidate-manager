import Icon from '../common/Icon.jsx';

export default function SearchBar({ value, onChange }) {
  return (
    <div className="card searchbar">
      <Icon name="search" size={20} />
      <input
        type="search"
        aria-label="Search candidates"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search by name, email, title, company, location or skill…"
      />
    </div>
  );
}
