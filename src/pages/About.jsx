import { Link } from 'react-router-dom';
import {
  Droplets,
  Recycle,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Wheat,
  Zap,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function About() {
  const { brandProfile } = useStore();
  return (
    <div>
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-page-margin py-section-sm lg:py-section-lg">
        <div className="flex flex-col items-center text-center gap-gutter-md mb-gutter-xl">
          <span
            role="status"
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-container text-on-primary-container"
          >
            <span
              className="inline-block w-2.5 h-2.5 rounded-full bg-success"
              aria-hidden="true"
            />
            <span className="text-label-md">STACK YOUR ENERGY · OUR STORY</span>
          </span>

          <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-primary text-balance max-w-3xl">
            Good Food. Better Habits.
          </h1>

          <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
            We started OAT STACK with a simple morning belief: eating well should feel joyful, effortless, and genuinely energizing—never like a compromise.
          </p>
        </div>

        {/* Lifestyle & Food Hero Photograph */}
        <div className="rounded-xl overflow-hidden bg-surface-container border border-outline-variant shadow-sm aspect-[16/9]">
          <img
            src={brandProfile.aboutHeroImage}
            alt={`Friends enjoying fresh ${brandProfile.brandName} protein oat bowls`}
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Our Story Section */}
      <section className="max-w-7xl mx-auto px-page-margin py-section-sm lg:py-section-lg">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
          <div className="lg:col-span-6 rounded-xl overflow-hidden bg-surface-container border border-outline-variant shadow-sm aspect-[4/3]">
            <img
              src={brandProfile.stallImage}
              alt={`${brandProfile.brandName} outdoor food stall`}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="lg:col-span-6 flex flex-col gap-gutter-md">
            <span className="font-label text-label-md text-on-accent-container bg-accent-container px-3 py-1 rounded-full self-start uppercase tracking-wider">
              Our Story
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary text-balance">
              Born From Busy Mornings
            </h2>
            <p className="font-body text-body-md text-on-surface-variant text-pretty">
              Most grab-and-go breakfasts force a trade-off between speed and real nutrition. You either settle for sugary pastries that crash your focus by 10 AM, or spend half an hour prepping bowls at home.
            </p>
            <p className="font-body text-body-md text-on-surface-variant text-pretty">
              OAT STACK began as a neighborhood morning stall built to fix that ritual. Every dawn, we soak organic rolled oats, blend clean whey and plant proteins, and chop market-fresh fruit so you can stack your energy in under three minutes.
            </p>
          </div>
        </div>
      </section>

      {/* Our Mission Section */}
      <section className="bg-primary text-on-primary py-section-sm lg:py-section-lg">
        <div className="max-w-7xl mx-auto px-page-margin flex flex-col items-center text-center gap-gutter-lg">
          <span className="font-label text-label-md text-primary-container uppercase tracking-wider">
            Our Mission
          </span>
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-primary text-balance max-w-3xl">
            Making Whole-Food Nutrition Your Easiest Daily Habit
          </h2>
          <p className="font-body text-body-lg text-primary-container max-w-prose text-pretty">
            We craft every bowl with transparent, recognizable ingredients—no artificial syrups, no hidden fillers—so good habits stick naturally day after day.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-lg w-full pt-gutter-md">
            <div className="bg-on-primary/10 rounded-lg p-6 flex flex-col items-center gap-2">
              <Wheat className="w-8 h-8 text-accent" aria-hidden="true" />
              <h3 className="font-title text-title-lg text-on-primary">100% Organic Oats</h3>
              <p className="font-body text-body-sm text-primary-container">
                Slow-soaked whole rolled oats for steady energy release.
              </p>
            </div>
            <div className="bg-on-primary/10 rounded-lg p-6 flex flex-col items-center gap-2">
              <Droplets className="w-8 h-8 text-accent" aria-hidden="true" />
              <h3 className="font-title text-title-lg text-on-primary">Zero Refined Sugar</h3>
              <p className="font-body text-body-sm text-primary-container">
                Naturally sweetened with ripe fruit and raw wildflower honey.
              </p>
            </div>
            <div className="bg-on-primary/10 rounded-lg p-6 flex flex-col items-center gap-2">
              <Sun className="w-8 h-8 text-accent" aria-hidden="true" />
              <h3 className="font-title text-title-lg text-on-primary">Prepared Every Dawn</h3>
              <p className="font-body text-body-sm text-primary-container">
                Fresh berries, roasted seeds, and nut butters prepped daily.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Fresh Ingredients Section */}
      <section className="max-w-7xl mx-auto px-page-margin py-section-sm lg:py-section-lg">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
          <div className="lg:col-span-6 flex flex-col gap-gutter-md order-2 lg:order-1">
            <span className="font-label text-label-md text-on-accent-container bg-accent-container px-3 py-1 rounded-full self-start uppercase tracking-wider">
              Real Pantry
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary text-balance">
              Fresh Ingredients You Can See
            </h2>
            <p className="font-body text-body-md text-on-surface-variant text-pretty">
              Every layer in your bowl comes straight from whole-food staples—never pre-packaged mixes.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pt-gutter-xs">
              <div className="bg-surface-container rounded-lg p-4 border border-outline-variant flex flex-col gap-1">
                <h3 className="font-title text-title-md text-primary">Rolled Oats &amp; Chia</h3>
                <p className="font-body text-body-sm text-on-surface-variant">
                  High-fiber base soaked overnight for creamy texture.
                </p>
              </div>
              <div className="bg-surface-container rounded-lg p-4 border border-outline-variant flex flex-col gap-1">
                <h3 className="font-title text-title-md text-primary">
                  Stone-Ground Nut Butters
                </h3>
                <p className="font-body text-body-sm text-on-surface-variant">
                  100% roasted almonds and peanuts with zero palm oil.
                </p>
              </div>
              <div className="bg-surface-container rounded-lg p-4 border border-outline-variant flex flex-col gap-1">
                <h3 className="font-title text-title-md text-primary">
                  Orchard Fruit &amp; Berries
                </h3>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Blueberries, mangoes, apples, and bananas cut fresh.
                </p>
              </div>
              <div className="bg-surface-container rounded-lg p-4 border border-outline-variant flex flex-col gap-1">
                <h3 className="font-title text-title-md text-primary">
                  Roasted Seeds &amp; Cacao
                </h3>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Pumpkin seeds, hemp hearts, and raw cacao nibs.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl overflow-hidden bg-surface-container border border-outline-variant shadow-sm aspect-[4/3] order-1 lg:order-2">
            <img
              src={brandProfile.buildBowlImage}
              alt={`Fresh ingredients for ${brandProfile.brandName}`}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Why Choose OAT STACK */}
      <section className="bg-surface-container-low border-y border-outline-variant py-section-sm lg:py-section-lg">
        <div className="max-w-7xl mx-auto px-page-margin">
          <div className="flex flex-col gap-gutter-xs mb-gutter-xl">
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary text-balance">
              Why Choose OAT STACK
            </h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-prose">
              Designed around real mornings, real appetites, and real neighborhood hospitality.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            <article className="bg-surface-container rounded-lg p-6 border border-outline-variant flex flex-col gap-gutter-sm h-full">
              <span
                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-primary-container text-on-primary-container"
                aria-hidden="true"
              >
                <Zap className="w-5 h-5" />
              </span>
              <h3 className="font-title text-title-lg text-primary">Fast Delivery</h3>
              <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                Order online and get your freshly prepared bowl delivered locally within 2 km of our stall.
              </p>
            </article>

            <article className="bg-surface-container rounded-lg p-6 border border-outline-variant flex flex-col gap-gutter-sm h-full">
              <span
                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-accent-container text-on-accent-container"
                aria-hidden="true"
              >
                <SlidersHorizontal className="w-5 h-5" />
              </span>
              <h3 className="font-title text-title-lg text-primary">Built Your Way</h3>
              <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                Switch between warm oats, chilled overnight jars, whey or plant protein, and custom toppings.
              </p>
            </article>

            <article className="bg-surface-container rounded-lg p-6 border border-outline-variant flex flex-col gap-gutter-sm h-full">
              <span
                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-primary-container text-on-primary-container"
                aria-hidden="true"
              >
                <ShieldCheck className="w-5 h-5" />
              </span>
              <h3 className="font-title text-title-lg text-primary">100% Vegetarian</h3>
              <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                Thoughtfully crafted vegetarian bowls with vegan plant-protein options available daily.
              </p>
            </article>

            <article className="bg-surface-container rounded-lg p-6 border border-outline-variant flex flex-col gap-gutter-sm h-full">
              <span
                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-accent-container text-on-accent-container"
                aria-hidden="true"
              >
                <Recycle className="w-5 h-5" />
              </span>
              <h3 className="font-title text-title-lg text-primary">Eco Packaging</h3>
              <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                Served in sturdy, compostable takeaway bowls that keep your oats fresh on the move.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Food Photography Gallery */}
      <section className="max-w-7xl mx-auto px-page-margin py-section-sm lg:py-section-lg">
        <div className="flex flex-col gap-gutter-xs mb-gutter-xl">
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary text-balance">
            Fresh From Our Counter
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            A closer look at the bowls we stack every morning.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
          <div className="col-span-2 row-span-2 rounded-xl overflow-hidden bg-surface-container border border-outline-variant aspect-square">
            <img
              src={brandProfile.heroImage}
              alt={`Signature ${brandProfile.brandName} protein oats bowl`}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="rounded-lg overflow-hidden bg-surface-container border border-outline-variant aspect-square">
            <img
              src="/images/crunchy_rice_cakes.jpg"
              alt="Crunchy Nut Butter Rice Cakes"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="rounded-lg overflow-hidden bg-surface-container border border-outline-variant aspect-square">
            <img
              src="/images/power_protein_oats.jpg"
              alt="Power Protein Oats Bowl"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="rounded-lg overflow-hidden bg-surface-container border border-outline-variant aspect-square">
            <img
              src="/images/tropical_chia_bowl.jpg"
              alt="Tropical Delight Chia Bowl"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="rounded-lg overflow-hidden bg-surface-container border border-outline-variant aspect-square">
            <img
              src="/images/nutty_power_sandwich.jpg"
              alt="Nutty Power Sandwich"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Order Now CTA Banner */}
      <section className="max-w-7xl mx-auto px-page-margin pb-section-lg">
        <div className="bg-surface-container rounded-xl border border-outline-variant p-8 lg:p-12 shadow-sm flex flex-col lg:flex-row items-center justify-between gap-gutter-xl">
          <div className="flex flex-col gap-gutter-sm text-center lg:text-left">
            <span className="font-label text-label-md text-on-accent-container bg-accent-container px-3 py-1 rounded-full self-center lg:self-start uppercase tracking-wider">
              STACK YOUR ENERGY
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary text-balance">
              Ready for Your Daily Bowl?
            </h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-prose text-pretty">
              Explore our freshly prepared menu or customize your own protein stack for fresh local delivery within 2 km.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-gutter-md shrink-0">
            <Link
              to="/menu"
              className="inline-flex items-center justify-center gap-2 bg-accent text-on-accent px-7 py-3.5 rounded-full font-body transition-transform duration-state-change ease-state-change hover:opacity-95 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span className="text-label-lg">Order Now</span>
            </Link>

            <Link
              to="/#build"
              className="inline-flex items-center justify-center gap-2 bg-surface-container text-primary border border-primary px-7 py-3.5 rounded-full font-body transition-colors duration-state-change ease-state-change hover:bg-primary-container active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="text-label-lg">Build Your Bowl</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
