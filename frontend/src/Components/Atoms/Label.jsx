const Label = ({ htmlFor, children, className = "" }) => {
  return (
    <label htmlFor={htmlFor} className={`mb-1 block text-sm font-semibold text-ink-soft ${className}`}>
      {children}
    </label>
  );
};

export default Label;
