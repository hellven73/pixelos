import { useEffect, useState } from "react";
import { useExperience } from "../core/experience";
export function usePhoneLayout() {
  const mode = useExperience((s) => s.interface);
  const [phone, setPhone] = useState(
    () =>
      matchMedia("(max-width:700px)").matches ||
      new URLSearchParams(location.search).get("view") === "phone",
  );
  useEffect(() => {
    const query = matchMedia("(max-width:700px)");
    const update = () =>
      setPhone(
        query.matches ||
          new URLSearchParams(location.search).get("view") === "phone",
      );
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return mode === "phone" || (mode === "auto" && phone);
}
export function pageOf<T>(items: T[], page: number, size = 12) {
  const count = Math.max(1, Math.ceil(items.length / size));
  return {
    count,
    page: Math.max(0, Math.min(count - 1, page)),
    items: items.slice(
      Math.max(0, Math.min(count - 1, page)) * size,
      (Math.max(0, Math.min(count - 1, page)) + 1) * size,
    ),
  };
}
