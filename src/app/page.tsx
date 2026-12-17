import { redirect } from "next/navigation";

/** The library opens on the Previews page. */
export default function Home() {
  redirect("/previews");
}
