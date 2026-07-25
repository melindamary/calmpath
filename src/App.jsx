import { useMemo, useState } from 'react';
import { submitAssistantRequest } from './lib/assistantApi';
import { parseResponseSections } from './lib/responseParser';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const QUICK_ACTIONS = [
  {
    id: 'support',
    title: 'Support me now',
    description: 'Get a calm response for a stressful moment.',
  },
  {
    id: 'script',
    title: 'Create a script',
    description: 'Generate a brief message to say out loud.',
  },
  {
    id: 'resource',
    title: 'Need guidance',
    description: 'Get a short, practical step to take next.',
  },
];

const SCENARIO_CHIPS = {
  support: [
    { label: '⚡ Strong Craving Spike', text: 'I am experiencing an intense craving right now and need immediate grounding.' },
    { label: '🫀 Panic & Anxiety', text: 'I am feeling overwhelmed with anxiety and need a calm focus exercise.' },
    { label: '🌊 Emotional Overload', text: 'I feel emotionally flooded and need gentle reassurance right now.' },
  ],
  script: [
    { label: '🗣️ Ask Caregiver for Space', text: 'Need a script to ask my family member for 10 minutes of quiet space.' },
    { label: '🛡️ Set Healthy Boundary', text: 'Need a script to set a firm, calm boundary without escalating tension.' },
    { label: '🤝 Ask Friend for Support', text: 'Need a script to tell a trusted friend I am struggling right now.' },
  ],
  resource: [
    { label: '🎯 Relapse Prevention Focus', text: 'What are 3 practical steps to prevent a trigger from escalating?' },
    { label: '🌿 Daily Calm Routine', text: 'Provide a simple recovery routine to manage stress today.' },
    { label: '🆘 Caregiver Support Steps', text: 'What should a caregiver do right now when a loved one is in distress?' },
  ],
};

/**
 * Displays the Kerala / India crisis helpline numbers at the top of the page.
 */
function SafetyBanner() {
  return (
    <aside className="safety-banner" aria-label="Crisis Safety Resources">
      <div className="safety-badge">🚨 Immediate Support (Kerala &amp; India)</div>
      <div className="safety-links">
        <a href="tel:1056" className="safety-pill crisis" title="Kerala DISHA Health Helpline">
          <strong>DISHA Kerala</strong> 1056 (24/7)
        </a>
        <a href="tel:14416" className="safety-pill crisis" title="Tele-MANAS Mental Health Helpline">
          <strong>Tele-MANAS</strong> 14416 (24/7)
        </a>
        <a href="tel:18005990019" className="safety-pill helpline" title="KIRAN De-Addiction Helpline">
          <strong>KIRAN Helpline</strong> 1800-599-0019
        </a>
      </div>
    </aside>
  );
}

/**
 * Animated 3-line skeleton placeholder rendered while the AI response is
 * loading. Provides a visual progress cue instead of a blank content area.
 */
function LoadingSkeleton() {
  return (
    <div className="skeleton-wrapper" aria-label="Loading response…">
      <div className="skeleton-line wide" />
      <div className="skeleton-line medium" />
      <div className="skeleton-line narrow" />
    </div>
  );
}

/**
 * Renders an error message with a distinct red alert container so that API
 * failures are clearly differentiated from successful AI responses.
 *
 * @param {{ message: string }} props
 */
function ErrorCard({ message }) {
  return (
    <div className="error-card" role="alert">
      <span className="error-icon">⚠️</span>
      <p>{message}</p>
    </div>
  );
}

/**
 * Renders the AI response parsed into distinct visual section cards. Each
 * detected heading gets its own bordered card; unstructured text falls back
 * to a single paragraph block.
 *
 * @param {{ text: string }} props
 */
function StructuredResponse({ text }) {
  const sections = parseResponseSections(text);

  return (
    <div className="structured-response">
      {sections.map((section, index) =>
        section.heading ? (
          <div key={index} className="response-section">
            <h3 className="response-section-heading">{section.heading}</h3>
            <p className="response-section-body">{section.body}</p>
          </div>
        ) : (
          <p key={index} className="response-preamble">
            {section.body}
          </p>
        ),
      )}
    </div>
  );
}

/**
 * Copy-to-clipboard button. Shows a brief "Copied!" confirmation then resets.
 *
 * @param {{ text: string }} props
 */
function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable — fail silently.
    }
  };

  return (
    <button type="button" className="audio-button copy" onClick={handleCopy} title="Copy response to clipboard">
      {copied ? '✅ Copied!' : '📋 Copy'}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Module-level constants (evaluated once, never change at runtime)
// ---------------------------------------------------------------------------

/** True when the browser supports the Web Speech Synthesis API. */
const isSpeechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

/**
 * Root application component for CalmPath AI.
 * Orchestrates action selection, scenario chips, AI request submission,
 * browser text-to-speech playback, and structured response rendering.
 */
function App() {
  const [selectedAction, setSelectedAction] = useState(QUICK_ACTIONS[0].id);
  const [note, setNote] = useState('');
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeChip, setActiveChip] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const selectedLabel = useMemo(
    () => QUICK_ACTIONS.find((item) => item.id === selectedAction)?.title ?? QUICK_ACTIONS[0].title,
    [selectedAction],
  );

  const currentChips = SCENARIO_CHIPS[selectedAction] || SCENARIO_CHIPS.support;

  /** Stops any active speech synthesis playback. */
  const stopSpeech = () => {
    if (isSpeechSupported) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  /** Switches the active quick-action tab and resets dependent state. */
  const handleActionChange = (actionId) => {
    stopSpeech();
    setSelectedAction(actionId);
    setActiveChip(null);
  };

  /** Populates the note textarea when a scenario chip is tapped. */
  const handleChipSelect = (chip) => {
    setActiveChip(chip.label);
    setNote(chip.text);
  };

  /**
   * Reads the current result aloud using the Web Speech API.
   * Prefers an Indian English (`en-IN`) or Malayalam (`ml-IN`) voice when
   * available so users in Kerala hear a familiar, regionally appropriate voice.
   */
  const handleSpeak = () => {
    if (!isSpeechSupported || !result) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(result);
    utterance.lang = 'en-IN';
    utterance.rate = 0.92;
    utterance.pitch = 1.0;

    // Prefer a regional voice when the browser provides one.
    const voices = window.speechSynthesis.getVoices();
    const regionalVoice =
      voices.find((v) => v.lang === 'ml-IN') ||
      voices.find((v) => v.lang === 'en-IN') ||
      voices.find((v) => v.lang.startsWith('en-IN'));
    if (regionalVoice) utterance.voice = regionalVoice;

    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  /** Submits the selected action and optional note to the AI assistant. */
  const handleSubmit = async (event) => {
    event.preventDefault();
    stopSpeech();

    setIsLoading(true);
    setResult('');
    setError('');

    try {
      const message = await submitAssistantRequest({
        action: selectedAction,
        note: note.trim(),
      });

      setResult(message);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const hasResult = Boolean(result);
  const hasError = Boolean(error);

  return (
    <div className="app-shell">
      <SafetyBanner />

      <section className="hero-card">
        <p className="eyebrow">CalmPath AI</p>
        <h1>Support in a stressful moment</h1>
        <p className="hero-copy">
          Tap a 1-click scenario chip or choose a need for instant, zero-typing recovery and caregiver guidance.
        </p>

        <form onSubmit={handleSubmit} className="form-card">
          <div className="action-grid" role="group" aria-label="Support action types">
            {QUICK_ACTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`action-card ${selectedAction === item.id ? 'selected' : ''}`}
                onClick={() => handleActionChange(item.id)}
              >
                <strong>{item.title}</strong>
                <span>{item.description}</span>
              </button>
            ))}
          </div>

          <div className="scenario-section">
            <label className="input-label">1-Tap Scenario Chips (Zero-Typing)</label>
            <div className="chips-grid">
              {currentChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  className={`chip-button ${activeChip === chip.label ? 'active' : ''}`}
                  onClick={() => handleChipSelect(chip)}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          <label className="input-label" htmlFor="note">
            Custom Details <span className="optional-badge">(Optional)</span>
          </label>
          <textarea
            id="note"
            rows="3"
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setActiveChip(null);
            }}
            placeholder="Tap a chip above for instant help, or type custom context here if desired..."
          />

          <div className="form-footer">
            <p className="selected-action">Selected: {selectedLabel}</p>
            <button type="submit" className="primary-button" disabled={isLoading}>
              {isLoading ? 'Preparing help…' : 'Get support'}
            </button>
          </div>
        </form>
      </section>

      <section className="result-card" aria-live="polite">
        <div className="result-header">
          <h2>Response</h2>
          {hasResult && (
            <div className="audio-controls">
              <CopyButton text={result} />
              {!isSpeechSupported ? (
                <span className="unsupported-speech">Audio read-aloud unavailable on this browser</span>
              ) : isSpeaking ? (
                <button type="button" className="audio-button stop" onClick={stopSpeech}>
                  ⏹ Stop Reading
                </button>
              ) : (
                <button type="button" className="audio-button listen" onClick={handleSpeak}>
                  🔊 Read Aloud
                </button>
              )}
            </div>
          )}
        </div>

        {isLoading && <LoadingSkeleton />}
        {hasError && !isLoading && <ErrorCard message={error} />}
        {hasResult && !isLoading && <StructuredResponse text={result} />}
        {!hasResult && !hasError && !isLoading && (
          <p className="placeholder-text">Your support response will appear here.</p>
        )}
      </section>
    </div>
  );
}

export default App;
