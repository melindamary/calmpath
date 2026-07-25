import { useMemo, useState } from 'react';
import { submitAssistantRequest } from './lib/assistantApi';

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

function App() {
  const [selectedAction, setSelectedAction] = useState(QUICK_ACTIONS[0].id);
  const [note, setNote] = useState('');
  const [result, setResult] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeChip, setActiveChip] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const isSpeechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const selectedLabel = useMemo(
    () => QUICK_ACTIONS.find((item) => item.id === selectedAction)?.title ?? QUICK_ACTIONS[0].title,
    [selectedAction],
  );

  const currentChips = SCENARIO_CHIPS[selectedAction] || SCENARIO_CHIPS.support;

  const stopSpeech = () => {
    if (isSpeechSupported) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const handleActionChange = (actionId) => {
    stopSpeech();
    setSelectedAction(actionId);
    setActiveChip(null);
  };

  const handleChipSelect = (chip) => {
    setActiveChip(chip.label);
    setNote(chip.text);
  };

  const handleSpeak = () => {
    if (!isSpeechSupported || !result) return;

    window.speechSynthesis.cancel(); // Reset any active audio

    const utterance = new SpeechSynthesisUtterance(result);
    utterance.rate = 0.95; // Soothing, calm pace
    utterance.pitch = 1.0;

    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    stopSpeech();

    setIsLoading(true);
    setResult('');

    try {
      const message = await submitAssistantRequest({
        action: selectedAction,
        note: note.trim(),
      });

      setResult(message);
    } catch (error) {
      setResult(error.message || 'Something went wrong.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-shell">
      {/* Contextual Safety Banner - India & Kerala Helplines */}
      <aside className="safety-banner" aria-label="Crisis Safety Resources">
        <div className="safety-badge">🚨 Immediate Support (Kerala & India)</div>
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

      <section className="hero-card">
        <p className="eyebrow">CalmPath AI</p>
        <h1>Support in a stressful moment</h1>
        <p className="hero-copy">
          Tap a 1-click scenario chip or choose a need for instant, zero-typing recovery and caregiver guidance.
        </p>

        <form onSubmit={handleSubmit} className="form-card">
          <div className="action-grid" role="list">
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
          {result && (
            <div className="audio-controls">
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
        <p>{result || 'Your support response will appear here.'}</p>
      </section>
    </div>
  );
}

export default App;

