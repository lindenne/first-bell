import type { AdminUserRow } from "@/features/admin/types";
import type { Dictionary } from "@/lib/i18n/types";
import { fillCopy } from "@/lib/i18n/fill-copy";

/** Sums up where someone belongs, such as "Homeroom 7A, 3 lessons". */
export function describeUser(
  user: AdminUserRow,
  dictionary: Dictionary,
): string {
  const copy = dictionary.admin.people;

  if (!user.isActive) {
    return dictionary.common.inactive;
  }

  if (user.role === "student") {
    return user.className
      ? fillCopy(copy.inClass, { class: user.className })
      : copy.withoutClass;
  }

  if (user.role === "admin") {
    return "";
  }

  return [
    user.isCounselor ? copy.counselor : "",
    user.homeroomClassNames.length > 0
      ? fillCopy(copy.homeroomOf, {
          classes: user.homeroomClassNames.join(", "),
        })
      : "",
    user.lessonCount > 0
      ? fillCopy(copy.lessonCount, { count: user.lessonCount })
      : copy.noLessons,
  ]
    .filter(Boolean)
    .join(", ");
}
