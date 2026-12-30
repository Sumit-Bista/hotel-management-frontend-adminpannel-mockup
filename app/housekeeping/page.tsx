import { redirect } from "next/navigation";

export default function LegacyHousekeepingRedirect() {
  redirect("/admin/housekeeping");
}
