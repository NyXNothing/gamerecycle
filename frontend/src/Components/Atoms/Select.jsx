// `options` berisi [{ value, label }]
const Select = ({ options, className = "", ...props }) => {
  return (
    <select
      className={`w-full cursor-pointer rounded-lg border border-line bg-surface px-3 py-2 text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 ${className}`}
      {...props}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
};

export default Select;
