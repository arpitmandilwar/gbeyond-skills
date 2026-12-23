import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import FormField from "./FormField.jsx";

export default function PasswordField({ label = "Password", ...props }) {
  const [visible, setVisible] = useState(false);
  const lowerLabel = label.toLowerCase();

  return (
    <FormField
      {...props}
      label={label}
      type={visible ? "text" : "password"}
      endAdornment={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? `Hide ${lowerLabel}` : `Show ${lowerLabel}`}
          aria-pressed={visible}
          className="absolute right-1 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-navy"
        >
          {visible ? (
            <EyeOff className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Eye className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      }
    />
  );
}