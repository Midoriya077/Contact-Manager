import { useState } from "react";
import { useForm } from "react-hook-form";
import Icon from "./Icon";
import { SENTIMENTS, TYPE_META, toLocalInput } from "../utils";

// Used in the contact drawer and in the "Log interaction" popup on the timeline page
export default function InteractionForm({ onSubmit, submitLabel = "Save Note", disabled = false }) {
  const [serverError, setServerError] = useState("");
  const defaults = () => ({ type: "meeting", sentiment: "", subject: "", note: "", date: toLocalInput(), followUpDate: "" });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: defaults() });

  const type = watch("type");
  const sentiment = watch("sentiment");

  const submit = handleSubmit(async (v) => {
    setServerError("");
    try {
      await onSubmit({
        type: v.type,
        sentiment: v.sentiment,
        subject: v.subject,
        note: v.note,
        date: v.date ? new Date(v.date).toISOString() : "",
        // noon local time keeps the day correct in every timezone
        followUpDate: v.followUpDate ? new Date(v.followUpDate + "T12:00:00").toISOString() : "",
      });
      reset({ ...defaults(), type: v.type });
    } catch (err) {
      setServerError(err.message);
    }
  });

  return (
    <form onSubmit={submit} className="grid gap-3" noValidate>
      {serverError && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</p>}

      <input type="hidden" {...register("type")} />
      <input type="hidden" {...register("sentiment")} />

      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Interaction type">
        {Object.entries(TYPE_META).map(([key, meta]) => (
          <button
            key={key}
            type="button"
            aria-pressed={type === key}
            onClick={() => setValue("type", key)}
            className={"chip justify-center font-mono text-xs " + (type === key ? "chip-on" : "")}
          >
            <Icon name={meta.icon} className="h-3.5 w-3.5" /> {meta.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-500">Sentiment</span>
        {SENTIMENTS.map((s) => (
          <button
            key={s.value}
            type="button"
            aria-pressed={sentiment === s.value}
            onClick={() => setValue("sentiment", sentiment === s.value ? "" : s.value)}
            className={"rounded border px-2 py-1 font-mono text-[11px] " + (sentiment === s.value ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-500 hover:bg-slate-50")}
          >
            {s.label}
          </button>
        ))}
      </div>

      <input className="input" placeholder="Subject (optional), e.g. Architecture review" maxLength={120} {...register("subject")} />

      <div>
        <textarea
          rows="3"
          placeholder="What did you discuss? Key decisions, next steps..."
          className={"input " + (errors.note ? "border-red-400" : "")}
          {...register("note", { validate: (v) => v.trim() !== "" || "Write a note first" })}
        />
        {errors.note && <span className="text-xs text-red-600">{errors.note.message}</span>}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-xs text-slate-500">
          When
          <input type="datetime-local" className="input font-mono text-xs" {...register("date")} />
        </label>
        <label className="grid gap-1 text-xs text-slate-500">
          Follow-up date (optional)
          <input type="date" className="input font-mono text-xs" {...register("followUpDate")} />
        </label>
      </div>

      <button type="submit" disabled={isSubmitting || disabled} className="btn btn-primary justify-self-end">
        <Icon name="save" /> {isSubmitting ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}
