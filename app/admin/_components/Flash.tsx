/** Success / error banners — same colours as odishaaspirants posts-list.ejs. */
const OK: Record<string, string> = {
  created: '🚀 Saved & published live successfully!',
  updated: '✅ Successfully updated!',
  deleted: '🗑️ Deleted successfully!',
  toggled: '✅ Status updated!',
};
export default function Flash({ msg, error }: { msg?: string; error?: string }) {
  if (error) {
    return (
      <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', color: '#991b1b', padding: '12px 16px', borderRadius: 6, marginBottom: 20, fontWeight: 600 }}>
        ⚠️ {error}
      </div>
    );
  }
  if (msg && OK[msg]) {
    const del = msg === 'deleted';
    return (
      <div style={{ background: del ? '#fee2e2' : '#dcfce7', border: `1px solid ${del ? '#fca5a5' : '#86efac'}`, color: del ? '#991b1b' : '#166534', padding: '12px 16px', borderRadius: 6, marginBottom: 20, fontWeight: 600 }}>
        {OK[msg]}
      </div>
    );
  }
  return null;
}
