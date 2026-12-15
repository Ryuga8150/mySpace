import type { WhatsNextPage } from '@/contract/published/index.ts';
import { Collections } from '../../_shared/collections/index.ts';
import { SiteLink } from '../../_shared/site-link/index.ts';
import {
  TICKET_PRIORITY_LABELS,
  TICKET_QUEST_LABELS,
  TICKET_STATUS_LABELS,
  formatDate,
  ticketNumber,
} from '../../_shared/format.ts';

/** What's Next: tickets in order of number, each at its own anchor (FR-WN-01, FR-WN-02). */
export function WhatsNextView({ page }: Readonly<{ page: WhatsNextPage }>) {
  return (
    <>
      <h1>{page.headline}</h1>
      <p>{page.intro}</p>
      {page.tickets.map((ticket) => (
        <article key={ticket.id} id={ticket.anchor}>
          <h2>
            {ticketNumber(ticket.number)} {ticket.title}
          </h2>
          <p>
            {TICKET_QUEST_LABELS[ticket.quest]} · {TICKET_STATUS_LABELS[ticket.status]} ·{' '}
            {TICKET_PRIORITY_LABELS[ticket.priority]}
            {ticket.date !== undefined && ` · opened ${formatDate(ticket.date)}`}
          </p>
          <p>{ticket.summary}</p>
          {ticket.closedBy !== undefined && (
            <p>
              Closed by <SiteLink href={ticket.closedBy.href}>{ticket.closedBy.title}</SiteLink>
              {ticket.closedDate !== undefined && ` on ${formatDate(ticket.closedDate)}`}
            </p>
          )}
          <Collections
            skills={ticket.skills}
            tags={ticket.tags}
            links={ticket.links}
            related={ticket.related}
          />
        </article>
      ))}
    </>
  );
}
