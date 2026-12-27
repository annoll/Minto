/**
 * The icons a goal can have, each with its own color. `icon` is a filled
 * Ionicons name.
 */
export const GOAL_ICONS = [
  { icon: "airplane", label: "Travel", color: "#2F86D6" },
  { icon: "earth", label: "Abroad", color: "#1B9AA8" },
  { icon: "bed", label: "Furniture", color: "#7C6FD6" },
  { icon: "phone-portrait", label: "Phone", color: "#5B6ED8" },
  { icon: "laptop", label: "Laptop", color: "#8A63C9" },
  { icon: "game-controller", label: "Gaming", color: "#C9559B" },
  { icon: "camera", label: "Camera", color: "#D9822B" },
  { icon: "headset", label: "Headset", color: "#9A55C4" },
  { icon: "watch", label: "Watch", color: "#647F8E" },
  { icon: "paw", label: "Pet", color: "#B07A2A" },
  { icon: "home", label: "Home", color: "#2E9C6A" },
  { icon: "construct", label: "Repairs", color: "#C26A35" },
  { icon: "bicycle", label: "Bike", color: "#1496B8" },
  { icon: "shield-checkmark", label: "Emergency fund", color: "#16A36A" },
  { icon: "trending-up", label: "Investment", color: "#3D9B50" },
  { icon: "briefcase", label: "Business", color: "#9A735C" },
  { icon: "school", label: "Education", color: "#4673D1" },
  { icon: "heart", label: "Loved ones", color: "#DC5555" },
  { icon: "fitness", label: "Health", color: "#DD6340" },
  { icon: "gift", label: "Gift", color: "#CC4F80" },
] as const;

export type GoalIcon = (typeof GOAL_ICONS)[number]["icon"];

export function getGoalIcon(icon: string) {
  return GOAL_ICONS.find((option) => option.icon === icon) ?? GOAL_ICONS[0];
}
