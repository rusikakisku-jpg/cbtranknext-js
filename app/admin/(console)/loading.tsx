/** Instant placeholder shown inside the console while a page loads (sidebar stays visible). */
export default function ConsoleLoading() {
  const bar = (w: string, h = 14) => (
    <div className="cbt-skel" style={{ width: w, height: h, borderRadius: 6, marginBottom: 12 }} />
  );
  return (
    <div className="admin-card" aria-busy="true" aria-label="Loading">
      <div className="admin-card-header">{bar('40%', 22)}</div>
      {bar('100%', 40)}
      {bar('92%')}{bar('96%')}{bar('88%')}{bar('94%')}{bar('90%')}
    </div>
  );
}
