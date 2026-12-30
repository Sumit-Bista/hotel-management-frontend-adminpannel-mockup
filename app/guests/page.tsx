import { redirect } from "next/navigation";

export default function LegacyGuestsRedirect() {
  redirect("/admin/guests");
}
