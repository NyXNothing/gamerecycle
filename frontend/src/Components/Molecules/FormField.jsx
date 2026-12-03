import Label from "@/Components/Atoms/Label";

// Label + input + pesan error. Contoh:
//   <FormField label="Email" name="email" error={errors.email}><Input name="email" /></FormField>
const FormField = ({ label, name, error, hint, children, className = "" }) => {
  return (
    <div className={className}>
      <Label htmlFor={name}>{label}</Label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-coral">{error}</p>}
    </div>
  );
};

export default FormField;
