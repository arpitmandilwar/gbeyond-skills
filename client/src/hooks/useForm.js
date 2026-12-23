import { useState } from "react";

// Small form helper. Errors are derived from the current values, so they update live.
// A field's error is shown after it has been blurred or after a submit attempt.
// Field names must match the element ids so the first invalid field can be focused.
export default function useForm(initialValues, validate) {
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState({});
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const allErrors = validate(values);
  const errors = Object.fromEntries(
    Object.entries(allErrors).filter(([name]) => submitAttempted || touched[name])
  );

  const setValue = (name, value) => setValues((current) => ({ ...current, [name]: value }));

  const handleBlur = (name) => () => setTouched((current) => ({ ...current, [name]: true }));

  const handleSubmit = (onValid) => (event) => {
    event.preventDefault();
    setSubmitAttempted(true);

    const firstInvalid = Object.keys(allErrors)[0];
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }
    onValid(values);
  };

  // Clears the given fields (used for passwords) and hides validation messages.
  const clearFields = (names) => {
    setValues((current) => ({
      ...current,
      ...Object.fromEntries(names.map((name) => [name, ""])),
    }));
    setTouched({});
    setSubmitAttempted(false);
  };

  // Puts every field back to its starting value.
  const reset = () => {
    setValues(initialValues);
    setTouched({});
    setSubmitAttempted(false);
  };

  return { values, errors, setValue, handleBlur, handleSubmit, clearFields, reset };
}