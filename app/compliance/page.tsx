import { redirect } from "next/navigation";

export default function LegacyComplianceRedirect() {
  redirect("/admin/compliance");
}
