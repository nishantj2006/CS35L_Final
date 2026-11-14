function TextInput({ label, type, value, onChange, placeholder }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} required />
    </label>
  );
}

export default TextInput;
