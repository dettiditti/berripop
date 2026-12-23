/** The app icons a member can pick in the iPhone app (1.2+): always the same purple Berri, only the mood and the outfit change. The ids are the names the app knows. */
export const APP_ICONS = ["default", "Diary", "Zen", "Love", "Music", "Curious", "Sleepy", "Strong", "Planner"] as const;
export type AppIconId = (typeof APP_ICONS)[number];

const FREE: readonly AppIconId[] = ["default", "Diary"];

export const isAppIcon = (v: unknown): v is AppIconId => APP_ICONS.includes(v as AppIconId);
/** Two icons are free; the rest come with Premium. */
export const iconAllowed = (id: AppIconId, premium: boolean) => premium || FREE.includes(id);
export const iconPicture = (id: AppIconId) => `/app-icons/${id.toLowerCase()}.webp`;
