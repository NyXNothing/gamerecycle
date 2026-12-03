import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import Input from "@/Components/Atoms/Input";
import { useLanguage } from "@/Contexts/LanguageContext";

// Kolom kata sandi dengan tombol "lihat / sembunyikan", supaya pengguna bisa memeriksa ketikannya.
const PasswordInput = ({ className = "", ...props }) => {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input type={visible ? "text" : "password"} className={`pr-11 ${className}`} {...props} />
      <button
        type="button"
        onClick={() => setVisible(!visible)}
        aria-pressed={visible}
        aria-label={t(visible ? "auth.hidePassword" : "auth.showPassword")}
        className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded p-1.5 text-muted hover:text-ink"
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
};

export default PasswordInput;
