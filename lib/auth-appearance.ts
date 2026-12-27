/*
 * Inside the phone app Clerk's own Apple and Google buttons stay in the card,
 * but only once the app's native sign-in is there to run them
 * (components/auth/NativeSignIn.tsx catches the tap): Google refuses sign-in
 * from embedded web views. Until then they and the divider are hidden (see
 * .in-app-social in globals.css); members can always use an email code.
 */
export const inAppAuthAppearance = {
  elements: { socialButtonsRoot: "in-app-social", dividerRow: "in-app-divider" },
};

/*
 * In TikTok's, Instagram's or Facebook's built-in browser (lib/inAppBrowser):
 * the email form comes first and the Google button is left out, since Google
 * refuses sign-in there. AuthPage shows a tip for members who want Google.
 */
export const embeddedAuthAppearance = {
  options: { socialButtonsPlacement: "bottom" as const },
  elements: { socialButtonsBlockButton__google: { display: "none" } },
};
