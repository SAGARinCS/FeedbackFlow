import { redirect } from "next/navigation";

export default function Home() {
  // Automatically redirect standard landing routes to the CRM dashboard
  redirect("/dashboard");
}
