const modes = [
  { value: "auto", label: "Auto", icon: "M12 7.5a4.5 4.5 0 0 0 0 9ZM12 7.5a4.5 4.5 0 0 1 0 9M12 2.5v2M12 19.5v2M2.5 12h2M5.3 5.3l1.4 1.4M5.3 18.7l1.4-1.4" },
  { value: "light", label: "Light", icon: "M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" },
  { value: "dark", label: "Dark", icon: "M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10Z" },
  { value: "high-contrast", label: "High contrast", icon: "M3.5 12a8.5 8.5 0 1 0 17 0 8.5 8.5 0 1 0-17 0M12 3.5v17" },
];

export function ThemeMode() {
  return (
    <luz-theme-mode>
      <fieldset className="luz-theme-mode__group">
        <legend className="luz-theme-mode__legend">Color mode</legend>
        {modes.map((mode) => (
          <label key={mode.value} className="luz-theme-mode__option">
            <input className="luz-theme-mode__input" type="radio" name="luz-theme-mode" value={mode.value} defaultChecked={mode.value === "auto"} />
            <svg className="luz-theme-mode__icon" viewBox="0 0 24 24" aria-hidden="true"><path d={mode.icon} /></svg>
            {mode.label}
          </label>
        ))}
      </fieldset>
    </luz-theme-mode>
  );
}
