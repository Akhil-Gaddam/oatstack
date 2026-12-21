import { useState } from 'react';
import { CheckCircle2, Lock, Send } from 'lucide-react';
import { useReviews } from '../context/ReviewContext';
import { useStore } from '../context/StoreContext';
import { isValidPersonName, isValidTenDigitNumber } from '../utils/validation';

const FEEDBACK_TOPICS = [
  'Taste / Portion Suggestion',
  'Service & Wait Time',
  'New Menu Request',
  'Quality Concern',
  'Bulk / Support Query',
  'Others',
];

export default function FeedbackForm() {
  const { addFeedback } = useReviews();
  const { identifyVisitor } = useStore();

  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [topic, setTopic] = useState(FEEDBACK_TOPICS[0]);
  const [otherTopic, setOtherTopic] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!name.trim()) {
      nextErrors.name = 'Please enter your name.';
    } else if (!isValidPersonName(name)) {
      nextErrors.name =
        'Invalid name. Please enter a valid name using letters only.';
    }
    if (contact.trim() && !isValidTenDigitNumber(contact)) {
      nextErrors.contact =
        'Invalid number. Please enter a valid 10-digit numeric phone number.';
    }
    if (message.trim().length < 10) {
      nextErrors.message = 'Please share at least 10 characters of feedback.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const finalTopic =
      topic === 'Others' && otherTopic.trim()
        ? `Others: ${otherTopic.trim()}`
        : topic;

    addFeedback({ name, contact, topic: finalTopic, message });
    identifyVisitor?.({ name, phone: contact });
    setName('');
    setContact('');
    setMessage('');
    setOtherTopic('');
    setTopic(FEEDBACK_TOPICS[0]);
    setSent(true);
    setTimeout(() => setSent(false), 5000);
  };

  return (
    <div className="bg-surface-container rounded-xl border border-outline-variant p-6 sm:p-7 shadow-sm flex flex-col gap-4">
      <div className="flex flex-col items-center text-center gap-2.5 pb-2 border-b border-outline-variant">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Owner-Only · Not Public</span>
        </span>

        <h2 className="flex flex-col items-center gap-0.5 leading-tight">
          <span className="font-headline font-bold uppercase text-title-md sm:text-title-lg text-accent tracking-widest">
            WE VALUE YOUR OPINION
          </span>
          <span className="font-headline font-bold uppercase text-headline-sm sm:text-headline-md text-primary tracking-wide">
            WE VALUE YOUR FEEDBACK!
          </span>
        </h2>

        <p className="font-body text-on-surface-variant w-full">
          <span className="block whitespace-nowrap text-[clamp(10px,2.5vw,15px)] sm:text-[15px] leading-snug">
            Have suggestions, complaints, or requests? Share your thoughts with OAT STACK
          </span>
          <span className="block text-body-sm sm:text-[15px] leading-snug mt-0.5">
            Only the OAT STACK stall owner can read these messages.
          </span>
        </p>
      </div>

      {sent && (
        <div
          role="status"
          className="bg-primary-container text-on-primary-container rounded-lg p-3.5 flex items-center gap-2.5 font-body text-body-sm"
        >
          <CheckCircle2 className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
          <span>
            Thank you! Your private feedback has been delivered directly to the OAT STACK stall owner.
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">
            Feedback Topic
          </span>
          <div className="flex flex-wrap gap-1.5">
            {FEEDBACK_TOPICS.map((item) => {
              const active = topic === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTopic(item)}
                  aria-pressed={active}
                  className={`px-3 py-1.5 rounded-full font-label text-label-sm transition-colors ${active
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface border border-outline-variant hover:border-primary'
                    }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
          {topic === 'Others' && (
            <input
              type="text"
              value={otherTopic}
              onChange={(e) => setOtherTopic(e.target.value)}
              placeholder="Specify topic (optional, e.g. Packaging, Timings, Pricing)"
              aria-label="Specify other feedback topic"
              className="mt-1 rounded-md border border-outline-variant bg-surface-container-low px-3.5 py-2 font-body text-body-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="private-feedback-name"
              className="font-label text-label-md text-on-surface"
            >
              Your Name *
            </label>
            <input
              id="private-feedback-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              aria-invalid={Boolean(errors.name)}
              placeholder="e.g. Priya Nair"
              className={`rounded-md border bg-surface-container-low px-3.5 py-2.5 font-body text-body-sm text-on-surface focus:outline-none focus:ring-2 ${errors.name
                ? 'border-error focus:border-error focus:ring-error/20'
                : 'border-outline-variant focus:border-primary focus:ring-primary/20'
                }`}
            />
            {errors.name && (
              <p role="alert" className="text-label-sm text-error">
                {errors.name}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="private-feedback-contact"
              className="font-label text-label-md text-on-surface"
            >
              Phone / WhatsApp (Optional)
            </label>
            <input
              id="private-feedback-contact"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={contact}
              onChange={(e) => {
                setContact(e.target.value);
                if (errors.contact) setErrors((prev) => ({ ...prev, contact: undefined }));
              }}
              aria-invalid={Boolean(errors.contact)}
              placeholder="10-digit number (optional)"
              className={`rounded-md border bg-surface-container-low px-3.5 py-2.5 font-body text-body-sm text-on-surface focus:outline-none focus:ring-2 ${errors.contact
                ? 'border-error focus:border-error focus:ring-error/20'
                : 'border-outline-variant focus:border-primary focus:ring-primary/20'
                }`}
            />
            {errors.contact && (
              <p role="alert" className="text-label-sm text-error">
                {errors.contact}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="private-feedback-message"
            className="font-label text-label-md text-on-surface"
          >
            Private Feedback Message *
          </label>
          <textarea
            id="private-feedback-message"
            rows={3}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
            }}
            aria-invalid={Boolean(errors.message)}
            placeholder="Tell the owner directly how we can improve..."
            className={`rounded-md border bg-surface-container-low px-3.5 py-2.5 font-body text-body-sm text-on-surface focus:outline-none focus:ring-2 ${errors.message
              ? 'border-error focus:border-error focus:ring-error/20'
              : 'border-outline-variant focus:border-primary focus:ring-primary/20'
              }`}
          />
          {errors.message && (
            <p role="alert" className="text-label-sm text-error">
              {errors.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-6 py-2.5 rounded-full font-body text-label-lg hover:opacity-95 active:scale-95 transition-transform self-start"
        >
          <Send className="w-4 h-4 text-accent" aria-hidden="true" />
          <span>Send Privately to Owner</span>
        </button>
      </form>
    </div>
  );
}
