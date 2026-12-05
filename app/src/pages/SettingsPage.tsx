import { TagPicker } from "../components/TagPicker";
import { useApp } from "../context/AppContext";

export function SettingsPage() {
  const {
    settings,
    languageOptions,
    topicOptions,
    toggleLanguage,
    toggleTopic,
    addLanguage,
    addTopic,
  } = useApp();

  return (
    <div className="page page--settings">
      <header className="page-header page-header--center">
        <p className="brand">Currents</p>
        <h1>Setting</h1>
        <p className="lede">Choose languages and topics that shape your feed.</p>
      </header>

      <TagPicker
        label="Language"
        hint="Multi-select tags — tap to toggle, or add your own."
        options={languageOptions}
        selected={settings.languages}
        onToggle={toggleLanguage}
        onAdd={addLanguage}
        placeholder="Custom language"
      />

      <TagPicker
        label="Topics"
        hint="Multi-optional tags and custom-made tags shape what appears."
        options={topicOptions}
        selected={settings.topics}
        onToggle={toggleTopic}
        onAdd={addTopic}
        placeholder="Custom topic"
      />
    </div>
  );
}
