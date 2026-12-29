import { TrackForm } from "@/components/track-form";

export default function TrackPage() {
  return (
    <>
      <header className="top-bar">
        <strong className="brand">PaperTrail</strong>
      </header>
      <main className="narrow">
        <h1>Where is my order?</h1>
        <p className="muted">Enter the order number and email you used when you ordered.</p>
        <TrackForm />
      </main>
    </>
  );
}
