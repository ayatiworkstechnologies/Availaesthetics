
export type MembershipHeroContent = {
  heading: string;
  desktopImageSrc: string | null;
  mobileImageSrc: string | null;
  imageAlt: string;
};

export type MembershipPlanContent = {
  id: string;
  name: string;
  subtitle: string;
  price: string;
  benefits: string[];
  ctaLabel: string;
  ctaHref: string | null;
};

export type MembershipPlansContent = {
  heading: string;
  featuredPlanId: string;
  items: MembershipPlanContent[];
};

export type MembershipStepContent = {
  id: string;
  title: string;
  description: string;
};

export type MembershipHowItWorksContent = {
  heading: string;
  desktopImageSrc: string | null;
  mobileImageSrc: string | null;
  steps: MembershipStepContent[];
};

export type MembershipFaqItem = {
  id: string;
  question: string;
  answer: string;
};

export type MembershipFaqContent = {
  heading: string;
  items: MembershipFaqItem[];
};

export type MembershipSeoContent = {
  title: string;
  description: string;
  socialImageSrc: string | null;
};

export type MembershipPageContent = {
  hero: MembershipHeroContent;
  plans: MembershipPlansContent;
  howItWorks: MembershipHowItWorksContent;
  faq: MembershipFaqContent;
  seo: MembershipSeoContent;
};
