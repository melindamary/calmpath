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

function App() {
  const [selectedAction, setSelectedAction] = useState(QUICK_ACTIONS[0].id);
  const [note, setNote] = useState('');
  const [result, setResult] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const selectedLabel = useMemo(
    () => QUICK_ACTIONS.find((item) => item.id === selectedAction)?.title ?? QUICK_ACTIONS[0].title,
    [selectedAction],
  );

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!note.trim()) {
      setResult('Please share a few words about what you need so the assistant can help.');
      return;
    }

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
      <section className="hero-card">
        <p className="eyebrow">CalmPath AI</p>
        <h1>Support in a stressful moment</h1>
        <p className="hero-copy">
          Choose a need, share a few words, and get a calm, practical response built for recovery and caregiving support.
        </p>

        <form onSubmit={handleSubmit} className="form-card">
          <div className="action-grid" role="list">
            {QUICK_ACTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`action-card ${selectedAction === item.id ? 'selected' : ''}`}
                onClick={() => setSelectedAction(item.id)}
              >
                <strong>{item.title}</strong>
                <span>{item.description}</span>
              </button>
            ))}
          </div>

          <label className="input-label" htmlFor="note">
            What do you need right now?
          </label>
          <textarea
            id="note"
            rows="4"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Example: I feel overwhelmed and need a calm next step."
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
        <h2>Response</h2>
        <p>{result || 'Your support response will appear here.'}</p>
      </section>
    </div>
  );
}

export default App;
