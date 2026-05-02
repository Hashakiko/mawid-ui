import { Suspense, lazy } from "react";
import { Element } from "react-scroll";
import { Header } from "@/pages/landing/Header";
import { Hero } from "@/pages/landing/Hero";

const SocialProof = lazy(() => import("@/pages/landing/SocialProof").then((module) => ({ default: module.SocialProof })));
const HowItWorks = lazy(() => import("@/pages/landing/HowItWorks").then((module) => ({ default: module.HowItWorks })));
const WhySwitch = lazy(() => import("@/pages/landing/WhySwitch").then((module) => ({ default: module.WhySwitch })));
const Features = lazy(() => import("@/pages/landing/Features").then((module) => ({ default: module.Features })));
const Trust = lazy(() => import("@/pages/landing/Trust").then((module) => ({ default: module.Trust })));
const Screenshots = lazy(() => import("@/pages/landing/Screenshots").then((module) => ({ default: module.Screenshots })));
const Testimonials = lazy(() => import("@/pages/landing/Testimonials").then((module) => ({ default: module.Testimonials })));
const Pricing = lazy(() => import("@/pages/landing/Pricing").then((module) => ({ default: module.Pricing })));
const FAQ = lazy(() => import("@/pages/landing/FAQ").then((module) => ({ default: module.FAQ })));
const FinalCTA = lazy(() => import("@/pages/landing/FinalCTA").then((module) => ({ default: module.FinalCTA })));
const Footer = lazy(() => import("@/pages/landing/Footer").then((module) => ({ default: module.Footer })));

const SectionFallback = (): JSX.Element => <div className="h-24 w-full" aria-hidden="true" />;

export const LandingPage = (): JSX.Element => (
  <div className="min-h-screen bg-white text-[#1A1A2E]">
    <Header />
    <main>
      <Hero />
      <Element name="social-proof">
        <Suspense fallback={<SectionFallback />}>
          <SocialProof />
        </Suspense>
      </Element>
      <Element name="how-it-works">
        <Suspense fallback={<SectionFallback />}>
          <HowItWorks />
        </Suspense>
      </Element>
      <Element name="why-switch">
        <Suspense fallback={<SectionFallback />}>
          <WhySwitch />
        </Suspense>
      </Element>
      <Element name="features">
        <Suspense fallback={<SectionFallback />}>
          <Features />
        </Suspense>
      </Element>
      <Element name="trust">
        <Suspense fallback={<SectionFallback />}>
          <Trust />
        </Suspense>
      </Element>
      <Element name="screenshots">
        <Suspense fallback={<SectionFallback />}>
          <Screenshots />
        </Suspense>
      </Element>
      <Element name="testimonials">
        <Suspense fallback={<SectionFallback />}>
          <Testimonials />
        </Suspense>
      </Element>
      <Element name="pricing">
        <Suspense fallback={<SectionFallback />}>
          <Pricing />
        </Suspense>
      </Element>
      <Element name="faq">
        <Suspense fallback={<SectionFallback />}>
          <FAQ />
        </Suspense>
      </Element>
      <Suspense fallback={<SectionFallback />}>
        <FinalCTA />
      </Suspense>
    </main>
    <Suspense fallback={<SectionFallback />}>
      <Footer />
    </Suspense>
  </div>
);

export default LandingPage;
