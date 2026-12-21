import { Link } from 'react-router-dom';
import { Camera, Mail, MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function Footer() {
  const { isOrderingActive, brandProfile } = useStore();
  const waHref = `https://wa.me/${String(brandProfile.whatsappNumber || '').replace(/[^\d]/g, '')}`;

  return (
    <footer className="bg-primary text-on-primary mt-auto">
      <div className="max-w-7xl mx-auto px-page-margin py-section-sm lg:py-gutter-xl">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-xl pb-gutter-xl border-b border-on-primary/20">
          {/* Brand Column */}
          <div className="md:col-span-5 flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-accent text-on-accent overflow-hidden shrink-0"
                aria-hidden="true"
              >
                {brandProfile.logoUrl ? (
                  <img
                    src={brandProfile.logoUrl}
                    alt={brandProfile.brandName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <svg
                    className="w-6 h-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M4 12h16a8 8 0 0 1-16 0Z" />
                    <path d="M7 9c0-2 2-3 5-3s5 1 5 3" />
                    <path d="M12 3v3" />
                  </svg>
                )}
              </span>
              <div className="flex flex-col">
                <span className="font-headline text-title-lg text-on-primary">
                  {brandProfile.brandName}
                </span>
                <span className="font-label text-label-sm text-primary-container uppercase tracking-wider">
                  {brandProfile.tagline}
                </span>
              </div>
            </div>
            <p className="font-body text-body-sm text-primary-container max-w-prose text-pretty">
              Freshly prepared protein oats, overnight oats, and whole-fruit bowls crafted daily for feel-good nutrition.
            </p>
          </div>

          {/* Navigation Column */}
          <div className="md:col-span-3 flex flex-col gap-gutter-sm">
            <h3 className="font-title text-title-md text-on-primary mb-1">Explore</h3>
            <Link
              to="/"
              className="font-body text-body-sm text-primary-container hover:text-on-primary transition-colors"
            >
              Home
            </Link>
            <Link
              to="/menu"
              className="font-body text-body-sm text-primary-container hover:text-on-primary transition-colors"
            >
              Full Menu
            </Link>
            <Link
              to="/about"
              className="font-body text-body-sm text-primary-container hover:text-on-primary transition-colors"
            >
              About Us
            </Link>
            {isOrderingActive && (
              <Link
                to="/cart"
                className="font-body text-body-sm text-primary-container hover:text-on-primary transition-colors"
              >
                Your Cart
              </Link>
            )}
            <Link
              to="/orders"
              className="font-body text-body-sm text-primary-container hover:text-on-primary transition-colors"
            >
              Your Orders
            </Link>
            <Link
              to="/contact"
              className="font-body text-body-sm text-primary-container hover:text-on-primary transition-colors"
            >
              Stall Location &amp; Contact
            </Link>
            <Link
              to="/admin"
              className="font-body text-body-sm text-primary-container/80 hover:text-on-primary transition-colors"
            >
              Stall Owner Admin
            </Link>
          </div>

          {/* Contact & Social Column */}
          <div className="md:col-span-4 flex flex-col gap-gutter-sm">
            <h3 className="font-title text-title-md text-on-primary mb-1">Connect &amp; Order</h3>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 font-body text-body-sm text-primary-container hover:text-on-primary transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>WhatsApp: {brandProfile.phoneDisplay}</span>
            </a>
            <a
              href={brandProfile.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 font-body text-body-sm text-primary-container hover:text-on-primary transition-colors"
            >
              <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Instagram: {brandProfile.instagramHandle}</span>
            </a>
            <a
              href={`mailto:${brandProfile.email}`}
              className="inline-flex items-center gap-2 font-body text-body-sm text-primary-container hover:text-on-primary transition-colors"
            >
              <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{brandProfile.email}</span>
            </a>
          </div>
        </div>

        <div className="pt-gutter-lg pb-4 flex flex-col sm:flex-row items-center justify-between gap-gutter-sm">
          <p className="font-body text-body-sm text-primary-container">
            © 2026 {brandProfile.brandName}. Freshly prepared every morning.
          </p>
          <p className="font-label text-label-md text-primary-container">
            {brandProfile.tagline}
          </p>
        </div>
      </div>
    </footer>
  );
}
