import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import Icon from "./Icon";

function Field({ label, error, children }) {
  return (
    <label className="grid gap-1 text-sm font-medium text-slate-700">
      {label}
      {children}
      {error && <span className="text-xs font-normal text-red-600">{error.message}</span>}
    </label>
  );
}

export default function ContactForm({ contact, onSave, onCancel }) {
  const isEdit = Boolean(contact?._id);
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      firstName: contact?.firstName || "",
      lastName: contact?.lastName || "",
      email: contact?.email || "",
      phone: contact?.phone || "",
      company: contact?.company || "",
      designation: contact?.designation || "",
      photoUrl: contact?.photoUrl || "",
      tags: (contact?.tags || []).join(", "),
    },
  });

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  // isSubmitting stays true until onSave finishes, so the button cannot be double-clicked
  const submit = handleSubmit(async (values) => {
    setServerError("");
    try {
      const tags = values.tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);
      await onSave({ ...values, tags });
    } catch (err) {
      setServerError(err.message);
    }
  });

  const border = (field) => (errors[field] ? "border-red-400" : "");

  return (
    <div className="fixed inset-0 z-30 grid animate-fade-in place-items-center bg-navy-950/50 p-4 motion-reduce:animate-none" onClick={onCancel}>
      <form
        role="dialog"
        aria-modal="true"
        aria-label={isEdit ? "Edit contact" : "New contact"}
        className="grid max-h-[95vh] w-full max-w-xl gap-4 overflow-y-auto rounded-lg bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        noValidate
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="label">{isEdit ? "Edit record" : "New record"}</div>
            <h2 className="text-xl font-semibold tracking-tight">{isEdit ? "Edit contact" : "Add contact"}</h2>
          </div>
          <button type="button" onClick={onCancel} className="rounded-md p-1 text-slate-500 hover:bg-slate-100" aria-label="Close">
            <Icon name="x" className="h-5 w-5" />
          </button>
        </div>

        {serverError && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</p>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name *" error={errors.firstName}>
            <input autoFocus className={"input " + border("firstName")} {...register("firstName", { validate: (v) => v.trim() !== "" || "First name is required" })} />
          </Field>
          <Field label="Last name">
            <input className="input" {...register("lastName")} />
          </Field>
          <Field label="Email" error={errors.email}>
            <input className={"input " + border("email")} {...register("email", { pattern: { value: /^\S+@\S+\.\S+$/, message: "Enter a valid email address" } })} />
          </Field>
          <Field label="Phone" error={errors.phone}>
            <input className={"input " + border("phone")} {...register("phone", { pattern: { value: /^[0-9+\-()\s]{7,20}$/, message: "Enter a valid phone number (7-20 digits)" } })} />
          </Field>
          <Field label="Company">
            <input className="input" {...register("company")} />
          </Field>
          <Field label="Designation">
            <input className="input" {...register("designation")} />
          </Field>
        </div>

        <Field label="Photo URL (optional)" error={errors.photoUrl}>
          <input placeholder="https://..." className={"input " + border("photoUrl")} {...register("photoUrl", { pattern: { value: /^https?:\/\/\S+$/i, message: "Enter a link starting with http:// or https://" } })} />
        </Field>
        <Field label="Tags (separate with commas)">
          <input placeholder="client, tech" className="input" {...register("tags")} />
        </Field>

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onCancel} className="btn">Cancel</button>
          <button type="submit" disabled={isSubmitting} className="btn btn-primary">{isSubmitting ? "Saving..." : "Save contact"}</button>
        </div>
      </form>
    </div>
  );
}
