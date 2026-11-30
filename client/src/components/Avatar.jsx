import { initials } from "../utils";

const SIZES = { sm: "h-8 w-8 text-[11px]", md: "h-10 w-10 text-xs", lg: "h-14 w-14 text-base" };
const VARIANTS = {
  dark: "bg-navy-800 text-white",
  light: "bg-blue-50 text-navy-800 ring-1 ring-inset ring-blue-100",
};

export default function Avatar({ contact, size = "md", variant = "dark" }) {
  const base = "inline-grid shrink-0 place-items-center rounded-md font-semibold " + SIZES[size];
  if (contact.photoUrl) return <img src={contact.photoUrl} alt="" className={base + " object-cover"} />;
  return <span className={base + " " + VARIANTS[variant]}>{initials(contact)}</span>;
}
