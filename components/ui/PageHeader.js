export function PageHeader({ eyebrow, title, description, action, className = '' }) {
    return (
        <section className={`page-header ${className}`.trim()}>
            <div className="space-y-3">
                {eyebrow ? <p className="page-eyebrow">{eyebrow}</p> : null}
                <h1 className="page-title text-balance">{title}</h1>
                {description ? <p className="page-subtitle">{description}</p> : null}
            </div>
            {action ? <div className="shrink-0">{action}</div> : null}
        </section>
    );
}
