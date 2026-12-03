export type FormState = {
  status: "idle" | "error" | "saved" | "demo";
  errors?: Record<string, string>;
  message?: string;
  /** Submitted values, to refill the form after a validation error. */
  values?: Record<string, string>;
};

export const INITIAL_FORM_STATE: FormState = { status: "idle" };
