export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-10 w-56" />
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0,1,2,3,4,5].map((i) => <div key={i} className="skeleton h-72" />)}</div>
    </div>
  );
}
