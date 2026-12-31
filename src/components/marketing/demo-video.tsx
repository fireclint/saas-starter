import { landing } from "@/config/landing";

/** Your product video. Until you add one, a green screen holds its place. */
export function DemoVideo() {
  if (landing.video) {
    return (
      <video
        // The "#t=" part makes iPhones show the first frame instead of a black box.
        src={`${landing.video}#t=0.001`}
        controls
        playsInline
        preload="metadata"
        // Tall videos, like most ads, keep their shape instead of being cut off.
        className="aspect-[auto_16/9] max-h-[max(85svh,42rem)] w-full rounded-2xl bg-black"
      />
    );
  }

  return (
    <div
      data-placeholder
      className="grid aspect-4/3 w-full place-items-center rounded-2xl p-6 text-center text-(--green-screen-ink) sm:aspect-video"
      style={{
        background: `${TRACKING_MARKS} 0 0 / calc(100% / 6) calc(100% / 4) var(--green-screen)`,
      }}
    >
      <div className="bg-(--green-screen) px-6 py-3">
        <p className="font-heading text-2xl font-semibold tracking-tight sm:text-4xl">
          Your product video goes here
        </p>
        <p className="mx-auto mt-2 max-w-[44ch] text-sm sm:text-base">
          Save it as <b className="font-semibold">public/demo.mp4</b>, then set{" "}
          <b className="font-semibold">video</b> in src/config/landing.ts
        </p>
      </div>
    </div>
  );
}

/** The little crosses film crews tape onto a green screen. */
export const TRACKING_MARKS = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M50 43v14M43 50h14" stroke="#008a32" stroke-width="2.5"/></svg>`,
)}")`;
