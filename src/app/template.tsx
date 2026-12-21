/** Re-mounts on every navigation, so each page fades in instead of snapping. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="fd-route flex min-w-0 flex-1 flex-col">{children}</div>;
}
