import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { __setServerTranscriptionForTests, startResilientVoiceInput } from '../speech';

type Step = { afterMs: number; run: (r: FakeRec) => void };

class FakeRec {
  static instances: FakeRec[] = [];
  static script: Step[] = [];
  lang = '';
  interimResults = false;
  maxAlternatives = 1;
  onresult: ((e: unknown) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  constructor() {
    FakeRec.instances.push(this);
  }
  start() {
    const step = FakeRec.script.shift();
    if (step) setTimeout(() => step.run(this), step.afterMs);
  }
  stop() {}
  abort() {}
  say(text: string, confidence: number) {
    this.onresult?.({
      resultIndex: 0,
      results: [Object.assign([{ transcript: text, confidence }], { isFinal: true })],
    });
    this.onend?.();
  }
  fail(code: string) {
    this.onerror?.({ error: code });
    this.onend?.();
  }
}

function installPhone(opts: { speech?: boolean; inFrame?: boolean; recorder?: boolean } = {}) {
  const track = { stop: vi.fn() };
  const getUserMedia = vi.fn(async () => ({ getTracks: () => [track] }));
  const win: Record<string, unknown> = {};
  if (opts.speech !== false) win.webkitSpeechRecognition = FakeRec;
  if (opts.recorder) win.MediaRecorder = class { static isTypeSupported() { return true; } };
  win.self = win;
  win.top = opts.inFrame ? {} : win;
  vi.stubGlobal('window', win);
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
  return { getUserMedia, track };
}

function run() {
  const events = { transcripts: [] as string[], errors: [] as string[], ends: 0 };
  const handle = startResilientVoiceInput({
    speechLang: 'hi-IN',
    onTranscript: (t) => events.transcripts.push(t),
    onError: (e) => events.errors.push(e),
    onEnd: () => {
      events.ends += 1;
    },
  });
  return { events, handle };
}

describe('Phone voice session (fake recogniser)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    FakeRec.instances = [];
    FakeRec.script = [];
    __setServerTranscriptionForTests(false); // the live site has no AI key
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('keeps a low-confidence transcript instead of throwing it away', async () => {
    installPhone();
    FakeRec.script = [{ afterMs: 1500, run: (r) => r.say('सिलाई का काम शुरू करना है', 0.31) }];
    const { events } = run();
    await vi.advanceTimersByTimeAsync(3000);
    expect(events.transcripts).toEqual(['सिलाई का काम शुरू करना है']);
    expect(events.errors).toEqual([]);
    expect(events.ends).toBe(1);
  });

  it('retries quietly when the first round ends at once, then delivers the words', async () => {
    installPhone();
    FakeRec.script = [
      { afterMs: 200, run: (r) => r.fail('no-speech') },
      { afterMs: 1500, run: (r) => r.say('dus lakh', 0.8) },
    ];
    const { events } = run();
    await vi.advanceTimersByTimeAsync(4000);
    expect(FakeRec.instances.length).toBe(2);
    expect(events.transcripts).toEqual(['dus lakh']);
    expect(events.errors).toEqual([]);
  });

  it('does not retry a person who stayed silent, and shows the "could not hear" result', async () => {
    installPhone();
    FakeRec.script = [{ afterMs: 6500, run: (r) => r.fail('no-speech') }];
    const { events } = run();
    await vi.advanceTimersByTimeAsync(8000);
    expect(FakeRec.instances.length).toBe(1);
    expect(events.transcripts).toEqual([]);
    expect(events.errors).toEqual(['no-speech']);
  });

  it('retries only once, then stops with the normal message', async () => {
    installPhone();
    FakeRec.script = [
      { afterMs: 200, run: (r) => r.fail('aborted') },
      { afterMs: 200, run: (r) => r.fail('aborted') },
    ];
    const { events } = run();
    await vi.advanceTimersByTimeAsync(4000);
    expect(FakeRec.instances.length).toBe(2);
    expect(events.errors).toEqual(['no-speech']);
  });

  it('starts listening straight from the tap on a normal page (no mic check first)', async () => {
    const { getUserMedia } = installPhone();
    FakeRec.script = [{ afterMs: 500, run: (r) => r.say('lucknow', 0.9) }];
    run();
    expect(FakeRec.instances.length).toBe(1);
    expect(getUserMedia).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1000);
  });

  it('inside a frame, checks the mic first, releases it, waits, then listens', async () => {
    const { getUserMedia, track } = installPhone({ inFrame: true });
    FakeRec.script = [{ afterMs: 500, run: (r) => r.say('lucknow', 0.9) }];
    const { events } = run();
    await vi.advanceTimersByTimeAsync(100);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(track.stop).toHaveBeenCalled();
    expect(FakeRec.instances.length).toBe(0); // still waiting for the phone to let go of the mic
    await vi.advanceTimersByTimeAsync(2000);
    expect(FakeRec.instances.length).toBe(1);
    expect(events.transcripts).toEqual(['lucknow']);
  });

  it('a browser with no recogniser and no server AI key says so at once, without recording', async () => {
    const { track } = installPhone({ speech: false, recorder: true });
    const { events } = run();
    await vi.advanceTimersByTimeAsync(1000);
    expect(track.stop).toHaveBeenCalled();
    expect(events.errors).toEqual(['Voice input unavailable in this browser. Please type below.']);
    expect(events.transcripts).toEqual([]);
  });
});
