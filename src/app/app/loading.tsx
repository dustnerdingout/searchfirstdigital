/** Shows instantly while the next app page loads, so clicks feel immediate. */
export default function Loading() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="h-4 w-24 rounded-full bg-mist" />
      <div className="mt-4 h-8 w-64 rounded-full bg-mist" />
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="h-28 rounded-2xl bg-mist" />
        <div className="h-28 rounded-2xl bg-mist" />
        <div className="h-28 rounded-2xl bg-mist" />
      </div>
      <div className="mt-6 h-64 rounded-2xl bg-mist" />
    </div>
  );
}
