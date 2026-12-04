import Icon from './Icon'

export default function MiniList({ title, tone, summary, onOpen, children, addLabel, onAdd, addDisabled = false }: { title: string; tone?: 'transactions' | 'memos'; summary?: React.ReactNode; onOpen: () => void; children: React.ReactNode; addLabel: string; onAdd: () => void; addDisabled?: boolean }) {
  return (
    <section className="mini-panel" data-tone={tone}>
      <button className="panel-heading" onClick={onOpen}><strong>{title}</strong><Icon name="chevron" size={17} /></button>
      {summary}
      <div className="panel-scroll">{children}</div>
      <button type="button" className="panel-add secondary-button" disabled={addDisabled} onClick={onAdd}><Icon name="plus" size={16} />{addLabel}</button>
    </section>
  )
}
