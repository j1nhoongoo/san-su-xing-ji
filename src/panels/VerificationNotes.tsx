import { getAuditFindings, type AuditFinding } from '../data/audits';

const STATUS_LABELS: Record<AuditFinding['status'], string> = {
  supported: '文献支持',
  disputed: '存在异说',
  pending: '仍待核对',
};

function httpsCitationUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export default function VerificationNotes({ entityIds }: { entityIds: string[] }) {
  const findings = getAuditFindings(entityIds);
  if (findings.length === 0) return null;

  return (
    <section className="panel__section audit-notes">
      <h3 className="panel__section-title">逐项核对</h3>
      <p className="panel__empty">以下核对只针对所列论断，不代表整个条目已完成核验。数字转录便于查阅，不等同于原书影印页。</p>
      {findings.map(item => (
        <article key={item.id} className={`audit-finding audit-finding--${item.status}`}>
          <p className="audit-finding__status">{STATUS_LABELS[item.status]}</p>
          <h4 className="audit-finding__claim">{item.claim}</h4>
          <p className="panel__text audit-finding__finding">{item.finding}</p>
          {item.limit && <p className="panel__empty audit-finding__limit">核对边界：{item.limit}</p>}
          {item.citations.length > 0 && (
            <ul className="list-plain audit-finding__citations">
              {item.citations.map((citation, index) => {
                const href = httpsCitationUrl(citation.url);
                const label = `${citation.title}${citation.locator ? ` · ${citation.locator}` : ''}`;
                return (
                  <li key={`${citation.url}-${index}`}>
                    {href ? <a href={href} target="_blank" rel="noopener noreferrer">{label}</a> : <span>{label}</span>}
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      ))}
    </section>
  );
}
