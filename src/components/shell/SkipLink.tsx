/**
 * Keyboard skip link targeting the page's primary <h1> (#main-heading).
 */
export function SkipLink() {
  return (
    <a href="#main-heading" className="skip-link visually-hidden">
      Skip to main content
    </a>
  );
}
