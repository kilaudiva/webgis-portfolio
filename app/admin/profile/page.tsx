import { redirect } from "next/navigation";

// Phase 21: the profile editor now lives in the Admin Workbench (first tab: "Profile (.exe)").
export default function AdminProfilePage() {
  redirect("/admin");
}
