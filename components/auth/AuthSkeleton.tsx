/**
 * The outline of Clerk's card, shown until its script has loaded, so a slow
 * connection sees a form on its way instead of an empty page.
 */
export default function AuthSkeleton({ title, subtitle, loading, social }: { title: string; subtitle: string; loading: string; social: boolean }) {
  return (
    <div className="auth-skeleton" role="status">
      <p className="auth-skeleton-title">{title}</p>
      <p className="auth-skeleton-sub">{subtitle}</p>
      {social && <span className="auth-skeleton-bar is-button" aria-hidden />}
      <span className="auth-skeleton-bar is-label" aria-hidden />
      <span className="auth-skeleton-bar" aria-hidden />
      <span className="auth-skeleton-bar is-label" aria-hidden />
      <span className="auth-skeleton-bar" aria-hidden />
      <span className="auth-skeleton-bar is-primary" aria-hidden />
      <span className="sr-only">{loading}</span>
    </div>
  );
}
