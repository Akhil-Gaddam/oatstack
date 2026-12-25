import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Phone, ShieldCheck, User, X } from 'lucide-react';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { isValidPersonName, isValidTenDigitNumber } from '../utils/validation';

export default function CustomerLoginModal() {
  const {
    isLoginModalOpen,
    closeLoginModal,
    requestOtpForPhone,
    completeLogin,
  } = useCustomerAuth();

  const [step, setStep] = useState('phone'); // 'phone' | 'otp' | 'name'
  const [phone, setPhone] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [expectedOtp, setExpectedOtp] = useState('');
  const [isReturningUser, setIsReturningUser] = useState(false);
  const [existingName, setExistingName] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isLoginModalOpen) {
      setStep('phone');
      setPhone('');
      setOtpInput('');
      setExpectedOtp('');
      setIsReturningUser(false);
      setExistingName('');
      setNameInput('');
      setLoading(false);
      setError('');
    }
  }, [isLoginModalOpen]);

  useEffect(() => {
    if (!isLoginModalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeLoginModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLoginModalOpen, closeLoginModal]);

  if (!isLoginModalOpen) return null;

  const handleSendOtp = async (event) => {
    event.preventDefault();
    if (!isValidTenDigitNumber(phone)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setLoading(true);
    setError('');
    const result = await requestOtpForPhone(phone);
    setLoading(false);

    if (!result.ok) {
      setError(result.error || 'Could not send OTP. Try again.');
      return;
    }

    setPhone(result.phone);
    setExpectedOtp(result.otp);
    setIsReturningUser(result.isReturningUser);
    setExistingName(result.existingName || '');
    setOtpInput('');
    setStep('otp');
  };

  const handleVerifyOtp = async (event) => {
    event.preventDefault();
    const cleaned = otpInput.replace(/\D/g, '');
    if (cleaned !== expectedOtp) {
      setError('Incorrect OTP. Please enter the 4-digit code shown above.');
      return;
    }
    setError('');

    if (isReturningUser && existingName) {
      setLoading(true);
      await completeLogin({ phone, name: existingName });
      setLoading(false);
      return;
    }

    setStep('name');
  };

  const handleSaveName = async (event) => {
    event.preventDefault();
    if (!isValidPersonName(nameInput)) {
      setError('Please enter a valid name using letters only.');
      return;
    }
    setError('');
    setLoading(true);
    await completeLogin({ phone, name: nameInput });
    setLoading(false);
  };

  const handleResendOtp = async () => {
    setError('');
    setLoading(true);
    const result = await requestOtpForPhone(phone);
    setLoading(false);
    if (result.ok) {
      setExpectedOtp(result.otp);
      setOtpInput('');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-login-title"
      className="fixed inset-0 z-50 bg-on-surface/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={closeLoginModal}
    >
      <div
        className="bg-surface-container rounded-2xl border border-outline-variant shadow-xl max-w-md w-full p-6 flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary-container text-primary shrink-0">
              {step === 'phone' ? (
                <Phone className="w-5 h-5" aria-hidden="true" />
              ) : step === 'otp' ? (
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              ) : (
                <User className="w-5 h-5" aria-hidden="true" />
              )}
            </span>
            <div className="flex flex-col">
              <h2
                id="customer-login-title"
                className="font-headline text-headline-sm text-primary"
              >
                {step === 'phone'
                  ? 'Login with Mobile'
                  : step === 'otp'
                    ? 'Verify OTP'
                    : 'Welcome! What’s Your Name?'}
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                {step === 'phone'
                  ? 'No password needed · Fast OTP login to order'
                  : step === 'otp'
                    ? `Sent to +91 ${phone}`
                    : 'New user? Enter your name once for future orders.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeLoginModal}
            aria-label="Close login modal"
            className="w-9 h-9 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Step 1: Mobile Number */}
        {step === 'phone' && (
          <form onSubmit={handleSendOtp} className="flex flex-col gap-4" noValidate>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="login-phone-input"
                className="font-label text-label-md text-on-surface"
              >
                10-Digit Mobile Number *
              </label>
              <div className="flex items-center rounded-lg border border-outline-variant bg-surface-container-low focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 overflow-hidden">
                <span className="px-3.5 py-3 font-mono text-body-md text-on-surface-variant border-r border-outline-variant bg-surface">
                  +91
                </span>
                <input
                  id="login-phone-input"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  autoFocus
                  value={phone}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setPhone(digits);
                    if (error) setError('');
                  }}
                  placeholder="9876543210"
                  className="flex-1 px-4 py-3 font-mono text-body-md text-on-surface bg-transparent focus:outline-none"
                />
              </div>
              {error && (
                <p role="alert" className="text-body-sm text-error">
                  {error}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-full bg-accent text-on-accent font-label text-label-lg font-bold hover:opacity-95 disabled:opacity-60"
            >
              {loading ? 'Sending OTP...' : 'Get OTP'}
            </button>

            <p className="text-[11px] font-body text-on-surface-variant text-center">
              Returning customers log in straight away · New users only add their name once.
            </p>
          </form>
        )}

        {/* Step 2: OTP Verification */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="flex flex-col gap-4" noValidate>
            <div className="bg-primary-container/50 border border-primary/25 rounded-xl px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex flex-col">
                <span className="font-label text-[11px] uppercase tracking-wider text-primary font-bold">
                  Demo In-App OTP
                </span>
                <span className="font-body text-[11px] text-on-surface-variant">
                  Free verification mode (SMS OTP can be enabled later)
                </span>
              </div>
              <span className="font-mono text-headline-sm font-bold text-primary tracking-widest tabular-nums bg-surface px-3 py-1 rounded-lg border border-primary/30">
                {expectedOtp}
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="login-otp-input"
                className="font-label text-label-md text-on-surface"
              >
                Enter 4-Digit OTP *
              </label>
              <input
                id="login-otp-input"
                type="text"
                inputMode="numeric"
                maxLength={4}
                autoFocus
                value={otpInput}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                  setOtpInput(digits);
                  if (error) setError('');
                }}
                placeholder="• • • •"
                className="w-full text-center tracking-[0.6em] rounded-lg border border-outline-variant bg-surface-container-low px-4 py-3 font-mono text-headline-sm text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              {error && (
                <p role="alert" className="text-body-sm text-error">
                  {error}
                </p>
              )}
            </div>

            {isReturningUser && existingName && (
              <p className="inline-flex items-center justify-center gap-1.5 text-body-sm text-primary font-semibold">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Welcome back, {existingName}!</span>
              </p>
            )}

            <button
              type="submit"
              disabled={loading || otpInput.length !== 4}
              className="w-full py-3 rounded-full bg-primary text-on-primary font-label text-label-lg font-bold hover:opacity-95 disabled:opacity-50"
            >
              {loading ? 'Verifying...' : 'Verify & Continue'}
            </button>

            <div className="flex items-center justify-between text-label-sm">
              <button
                type="button"
                onClick={() => {
                  setStep('phone');
                  setError('');
                }}
                className="inline-flex items-center gap-1 text-on-surface-variant hover:text-primary"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Change Number</span>
              </button>
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={loading}
                className="text-primary font-semibold hover:underline"
              >
                Resend OTP
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Name (New Users Only) */}
        {step === 'name' && (
          <form onSubmit={handleSaveName} className="flex flex-col gap-4" noValidate>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="login-name-input"
                className="font-label text-label-md text-on-surface"
              >
                Your Name *
              </label>
              <input
                id="login-name-input"
                type="text"
                autoFocus
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. Aarav Sharma"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-4 py-3 font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              {error && (
                <p role="alert" className="text-body-sm text-error">
                  {error}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-full bg-accent text-on-accent font-label text-label-lg font-bold hover:opacity-95 disabled:opacity-60"
            >
              {loading ? 'Saving...' : 'Save & Continue'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
