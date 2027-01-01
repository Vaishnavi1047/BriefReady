import { MAX_TEXT } from "@/lib/types";

const EXAMPLES = [
  {
    name: "Bakery website",
    text: "Hi! Need a modern website for my bakery. 4 pages, online cake orders and a photo gallery. My cousin will send photos. Must be live before Diwali. Keep it simple please.",
  },
  {
    name: "Dental clinic",
    text: "Hello, we need a website for our dental clinic. Five pages: Home, About, Services, Doctors and Contact. Patients should be able to book appointments online. We will provide all text and photos. Launch by 15 March 2027. Budget is around Rs 40,000. No blog needed.",
  },
  { name: "One vague line", text: "Build a modern website quickly" },
];

type Props = {
  text: string;
  setText: (t: string) => void;
  aiHost: string | null;
  useAi: boolean;
  setUseAi: (v: boolean) => void;
  busy: boolean;
  error: string;
  onSubmit: (text: string) => void;
  onRestore?: () => void;
  onError: (message: string) => void;
};

export function RequestForm(props: Props) {
  const { text, setText, aiHost, useAi, setUseAi, busy, error, onSubmit, onRestore, onError } = props;
  const over = text.length > MAX_TEXT;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return onError("Paste the client's message first.");
    if (over) return onError(`Please keep the message under ${MAX_TEXT} characters.`);
    onSubmit(text);
  }

  return (
    <div className="mx-auto max-w-3xl pt-12 sm:pt-16">
      <h1 className="text-3xl font-extrabold tracking-tight text-deep sm:text-4xl">
        Paste what your client sent you
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-soft">
        You get a brief that separates what they said from what is vague or missing, and the questions to send
        back.
      </p>

      <form onSubmit={submit} noValidate className="mt-8">
        <label htmlFor="request" className="font-semibold">
          Client&apos;s message
        </label>
        <textarea
          id="request"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={9}
          aria-invalid={Boolean(error)}
          aria-describedby="request-error request-count"
          placeholder="Paste a WhatsApp message or an email here"
          className="mt-2 block w-full resize-y rounded-xl border-2 border-line p-4 text-base leading-relaxed placeholder:text-soft/80 focus:border-teal focus:outline-none"
        />
        <div className="mt-2 flex items-start justify-between gap-4 text-sm">
          <p id="request-error" role="alert" className="font-medium text-rust">
            {error}
          </p>
          <p id="request-count" className={over ? "shrink-0 font-semibold text-rust" : "shrink-0 text-soft"}>
            {text.length} / {MAX_TEXT}
          </p>
        </div>

        <div className="mt-3 rounded-xl bg-mint p-4 text-sm leading-relaxed">
          {aiHost ? (
            <label className="flex gap-3">
              <input
                type="checkbox"
                checked={useAi}
                onChange={(e) => setUseAi(e.target.checked)}
                className="mt-1 size-4 accent-teal"
              />
              <span>
                <b>Use AI to find more details.</b> This sends the message to {aiHost}. Remove phone numbers
                and private details first, or untick this to keep the check on our own rules.
              </span>
            </label>
          ) : (
            <p>
              <b>Checked with built-in rules, no AI service.</b> Your message is not stored on our server. The
              brief is saved only in this browser.
            </p>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-teal px-6 py-3 font-bold text-white hover:bg-deep disabled:opacity-60"
          >
            {busy ? "Checking the message" : "Check this message"}
          </button>
          {onRestore && (
            <button type="button" onClick={onRestore} className="font-semibold text-teal underline">
              Go back to the last brief
            </button>
          )}
        </div>
      </form>

      <div className="mt-10 border-t border-line pt-5">
        <p className="text-sm text-soft">No message at hand? Try an example:</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {EXAMPLES.map((e) => (
            <button
              key={e.name}
              type="button"
              onClick={() => setText(e.text)}
              className="rounded-lg border border-line px-3 py-2 text-sm font-semibold text-teal hover:bg-mint"
            >
              {e.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
