import PageHeader from '../components/PageHeader'

export default function PlaceholderPage({ title, note }: { title: string; note?: string }) {
  return (
    <div>
      <PageHeader title={title} />
      <div className="p-6">
        <div className="rounded border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          {note || 'Coming soon.'}
        </div>
      </div>
    </div>
  )
}
