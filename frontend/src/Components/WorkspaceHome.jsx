export function Metric({icon: Icon, label, value, detail}) {
    return <article className="workspace-metric"><Icon size={22} aria-hidden="true"/><p className="workspace-metric-value">{value ?? '—'}</p><h2 className="workspace-metric-name">{label}</h2><p>{detail}</p></article>;
}

export function NoticeBoard({notices, loading, failed, action}) {
    const sorted = Array.isArray(notices) ? [...notices].sort((a,b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0)) : [];
    return <section className="workspace-card">
        <div className="workspace-card-head"><h2>Notice Board</h2>{action}</div>
        {loading ? <p role="status">Loading notices…</p> : failed ? <p role="alert">Notices are currently unavailable.</p> : !sorted.length ? <p className="workspace-description">No notices have been posted.</p> : <>
            {sorted.slice(0,5).map(notice => <article className="workspace-notice" key={notice._id}>
                <h3>{notice.title || 'Untitled notice'}</h3>
                {notice.date && !isNaN(Date.parse(notice.date)) && <time dateTime={new Date(notice.date).toISOString()}>{new Date(notice.date).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})}</time>}
                <p>{notice.details || 'No additional details.'}</p>
            </article>)}
            {sorted.length > 5 && <p className="workspace-description">{sorted.length} notices available · Showing the latest 5</p>}
        </>}
    </section>;
}
