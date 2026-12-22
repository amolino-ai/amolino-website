// Frontmatter data from gray-matter parsing
export interface FrontmatterData {
  title: string;
  excerpt?: string;
  publishedAt?: string;
  author?: string;
  section?: string;
  subsection?: string;
  tags?: string[];
  isFeatured?: boolean;
  order?: number;
  lastUpdated?: string;
  seoTitle?: string;
  seoDescription?: string;
  [key: string]: unknown; // Allow additional fields
}

// Base content interface
export interface BaseContent {
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: string;
  /** Search-result title when `title` is too long for one (about 60 characters). */
  seoTitle?: string;
  /** Meta description (120-160 characters) when `excerpt` is too short or long for one. */
  seoDescription?: string;
}

// Blog-specific interfaces
export interface BlogPost extends BaseContent {
  isFeatured?: boolean;
  mainImage?: {
    src: string;
    alt: string;
    width: number;
    height: number;
  };
  author?: {
    name: string;
    image?: string;
  };
  categories?: Array<{
    title: string;
    slug: string;
  }>;
}

export interface BlogCategory {
  title: string;
  slug: string;
}

// Help article interfaces
/** An article's related links, as written in its frontmatter: paths after /help/ (see help-relations.ts). */
export interface HelpArticleLinks {
  /** On a page: the concepts it uses. */
  concepts: string[];
  /** On a concept: the workflows that use it. */
  workflows: string[];
  /** Articles of the same kind (page to page, concept to concept, ...). */
  related: string[];
}

/** Who reviewed an article and when, from its reviewedOn and reviewedBy frontmatter. */
export interface HelpArticleReview {
  /** YYYY-MM-DD. */
  reviewedOn: string;
  reviewedBy: string;
}

export interface HelpArticle extends BaseContent {
  section: string; // e.g., "integrations", "product"
  subsection?: string; // e.g., "microsoft", "features"
  order?: number; // for ordering within sections
  tags?: string[];
  lastUpdated?: string;
  links: HelpArticleLinks;
  /** Why the frontmatter's related links couldn't be read; reported when the site builds. */
  linkError?: string;
  /** Set once the article has been reviewed. */
  review?: HelpArticleReview;
  /** Why the frontmatter's review fields couldn't be read; reported when the site builds. */
  reviewError?: string;
}

/** One box of related links on an article: the related articles from one section. */
export interface RelatedHelpArticles {
  section: string;
  title: string;
  articles: HelpArticle[];
}

/**
 * A help article and the articles nested under it. An article's children are the articles whose
 * URLs sit beneath its URL (pages/dashboard/forecast is the parent of pages/dashboard/forecast/forecast-targets).
 */
export interface HelpArticleNode {
  article: HelpArticle;
  children: HelpArticleNode[];
}

/** Icons a help section's tab can show, named after their Heroicons; chosen in content/help/sections.yaml. */
export const HELP_SECTION_ICONS = [
  'light-bulb',
  'window',
  'question-mark-circle',
  'puzzle-piece',
  'document-text',
] as const;
export type HelpSectionIcon = (typeof HELP_SECTION_ICONS)[number];
/** The icon for a section that content/help/sections.yaml doesn't list. */
export const DEFAULT_HELP_SECTION_ICON: HelpSectionIcon = 'document-text';

export interface HelpSection {
  title: string;
  slug: string;
  icon: HelpSectionIcon;
  articles: HelpArticle[];
  /** The section's articles as a tree: top-level articles, each with its children. */
  tree: HelpArticleNode[];
}

// Hero content interfaces
export interface HeroStat {
  value: string;
  description: string;
  url: string;
}

export interface HeroCTAs {
  primaryUrl: string;
  secondaryUrl: string;
  tertiaryUrl: string;
}

export interface HeroImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface HeroImages {
  desktop: {
    light: HeroImage;
    dark: HeroImage;
  };
  mobile: {
    light: HeroImage;
    dark: HeroImage;
  };
}

export interface HeroOptions {
  eyebrow: string;
  headline: {
    line1: string;
    line2: string;
  };
  subheadline: string;
}

export interface HeroContent {
  options: HeroOptions;
  stats: HeroStat[];
  ctas: HeroCTAs;
  images: HeroImages;
}

// Problem section interfaces
export interface ProblemStat {
  percentage: string;
  statDescription: string;
  problemDescription: string;
}


// Generic image interface. We should start replacing existing ad-hoc image definitions with this.
export interface Image {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface TestimonialAuthor {
  name: string;
  title: string;
  initials: string;
  image: Image;
}

export interface Testimonial {
  quote: string;
  author: TestimonialAuthor;
}

export interface ProblemContent {
  sectionLabel: string;
  headline: string;
  description: string;
  ctaText: string;
  ctaUrl: string;
  problems: ProblemStat[];
  testimonial: Testimonial;
}

// Outcome section interfaces
export interface OutcomeScreenshot {
  src: string;
  alt?: string;
  width: number;
  height: number;
}

export interface OutcomeCardFeatures {
  title: string;
  cta: string;
}

export interface OutcomeCard {
  id: number;
  label: string;
  title: string;
  description: string;
  statBadge: string;
  benefits: OutcomeCardFeatures[];
  ctaText: string;
  ctaLink: string;
  bgColor: string;
  textColor: string;
  screenshot: OutcomeScreenshot;
}

export interface OutcomeCTA {
  text: string;
  url: string;
}

export interface OutcomeContent {
  eyebrow: string;
  headline: string;
  description: string;
  cta: OutcomeCTA;
  products: OutcomeCard[];
}

// Numbers section interfaces
export interface NumberStat {
  label: string;
  value: number;
  suffix?: string;
  decimals?: number;
}

export interface NumbersContent {
  title: string;
  stats: NumberStat[];
}

// Bento section interfaces
export interface BentoCard {
  eyebrow: string;
  title: string;
  description: string;
  graphic: {
    type: 'image' | 'background';
    src: string;
    size?: string;
    position?: string;
  };
  fade?: Array<'top' | 'bottom' | 'left' | 'right'>;
  className?: string;
}

export interface BentoSectionContent {
  subheading: string;
  heading: string;
  description: string;
  cards: BentoCard[];
}

// Dark Bento section interfaces (same structure as Bento but with dark prop)
export interface DarkBentoSectionContent {
  subheading: string;
  heading: string;
  description: string;
  cards: BentoCard[];
}

// Blind sales section interfaces
export interface BlindSalesProblem {
  title: string;
  description: string;
  iconPath: string;
}

export interface BlindSalesSectionContent {
  mainHeading: string;
  subheading: string;
  problems: BlindSalesProblem[];
  solutionHeading: string;
  solutionDescription: string;
}

// Security section interfaces
export interface SecurityFeature {
  title: string;
  description: string;
}

export interface SecuritySectionContent {
  heading: string;
  description: string;
  features: SecurityFeature[];
}

// Feature section interfaces
export interface FeatureTab {
  id: string;
  title: string;
  description: string;
  src: string;
  width: number;
  height: number;
  learnMoreLink?: string; // Optional link to benefit group page for "Learn more" CTA
}

export interface FeatureSectionContent {
  tabs: FeatureTab[];
}

// Integrations section interfaces
export interface Integration {
  name: string;
  src: string;
  alt?: string;
}

export interface IntegrationCategory {
  title: 'MEETINGS' | 'EMAIL' | 'MESSAGING' | 'CRM';
  integrations: Integration[];
}

export interface IntegrationsSectionContent {
  subheading: string;
  heading: string;
  description: string;
  tagline: string;
  categories: IntegrationCategory[];
  cta: {
    primaryText: string;
    primaryUrl: string;
  };
}

// Pricing page interfaces
export interface PricingHighlight {
  description: string;
  disabled?: boolean;
}

export interface PricingFeature {
  section: string;
  name: string;
  value: boolean | string;
}

export interface PricingTier {
  name: string;
  slug: string;
  description: string;
  priceMonthly: number;
  href: string;
  highlights: PricingHighlight[];
  features: PricingFeature[];
}

export interface PricingHeader {
  heading: string;
  lead: string;
}

export interface PricingTestimonial {
  quote: string;
  image: string;
  authorRole: string;
}

export interface PricingFAQ {
  question: string;
  answer: string;
}

export interface PricingPageContent {
  header: PricingHeader;
  tiers: PricingTier[];
  testimonial?: PricingTestimonial;
  faqs: PricingFAQ[];
}

// Features Overview Page
export interface FeaturesOverviewHero {
  title: string;
  description: string;
  ctaText: string;
  ctaUrl: string;
}

export interface FeaturesOverviewContent {
  hero: FeaturesOverviewHero;
}

// Navbar interfaces
export interface NavbarProduct {
  name: string;
  href: string;
  description: string;
  icon: string;
}

export interface NavbarFeature {
  name: string;
  description: string;
  href?: string;
}

export interface NavbarBenefit {
  name: string;
  href: string;
  features: NavbarFeature[];
  totalFeatureCount: number;
}

export interface NavbarLink {
  href: string;
  label: string;
}

export interface NavbarProductsContent {
  allProducts: NavbarProduct;
  products?: NavbarProduct[]; // Keep for backward compatibility
  benefits?: NavbarBenefit[];
}

export interface NavbarLinksContent {
  links: NavbarLink[];
}

// Footer interfaces
export interface FooterLink {
  label: string;
  href: string;
}

export interface FooterSection {
  heading: string;
  links: FooterLink[];
}

export interface FooterCTA {
  subheading: string;
  heading: string;
  description: string;
  buttonText: string;
  buttonHref: string;
}

export interface FooterSocial {
  platform: 'linkedin' | 'facebook' | 'twitter';
  href: string;
  ariaLabel: string;
}

export interface FooterContent {
  cta: FooterCTA;
  sections: FooterSection[];
  socials: FooterSocial[];
  copyright: string;
}

// Use Case Page content interfaces
export interface UseCaseHero {
  badgeText: string;
  badgeBgColor: string;
  badgeTextColor: string;
  title: string;
  description: string;
  primaryButtonText: string;
  primaryButtonLink: string;
  secondaryButtonText: string;
  secondaryButtonLink: string;
}

export interface UseCaseStat {
  label: string;
  value: number;
  suffix: string;
  description: string;
}

export interface UseCaseFeature {
  title: string;
  children: string;
}

export interface UseCaseChallenge {
  subheading: string;
  heading: string;
  description: string;
  stats: UseCaseStat[];
  features: UseCaseFeature[];
}

export interface UseCaseSolutionFeature {
  title: string;
  items: string[];
}

export interface UseCaseSolution {
  subheading: string;
  heading: string;
  features: UseCaseSolutionFeature[];
}

export interface UseCaseImpact {
  subheading: string;
  heading: string;
  description: string;
  stats: UseCaseStat[];
}

export interface UseCaseBottomCTA {
  heading: string;
  description: string;
  primaryButtonText: string;
  primaryButtonLink: string;
  secondaryButtonText: string;
  secondaryButtonLink: string;
}

export interface RelatedContentSettings {
  eyebrow?: string;
  title: string;
  description?: string;
  ctaLabel?: string;
}

export interface RelatedContentItem {
  href: string;
  title: string;
  description: string;
  ctaLabel?: string;
  eyebrow?: string;
}

export interface RelatedContentBlock extends RelatedContentSettings {
  items: RelatedContentItem[];
}

export interface UseCasePageContent {
  metadata: ProductPageMetadata;
  hero: UseCaseHero;
  challenge: UseCaseChallenge;
  solution: UseCaseSolution;
  impact: UseCaseImpact;
  bottomCta: UseCaseBottomCTA;
  relatedContent?: RelatedContentBlock;
}

// Use Cases Overview Page content interfaces
export interface UseCasesOverviewCard {
  title: string;
  description: string;
  imagePath: string;
  href: string;
}

export interface UseCasesOverviewFeatured {
  eyebrow: string;
  title: string;
  description: string;
  secondaryDescription: string;
  ctaText: string;
  ctaHref: string;
  imagePath: string;
  imageAlt: string;
}

export interface UseCasesOverviewBottomCta {
  heading: string;
  description: string;
  primaryButtonText: string;
  primaryButtonHref: string;
  secondaryButtonText: string;
  secondaryButtonHref: string;
}

export interface UseCasesOverviewPageContent {
  metadata: {
    title: string;
    description: string;
  };
  hero: {
    heading: string;
    description: string;
  };
  useCases: UseCasesOverviewCard[];
  featuredUseCase: UseCasesOverviewFeatured;
  bottomCta: UseCasesOverviewBottomCta;
  cardCtaLabel: string;
}

// Product Page content interfaces
export interface ProductScreenshot {
  src: string;
  alt?: string;
  width: number;
  height: number;
  fillContainer?: boolean;
}

export interface ProductHero {
  badgeText: string;
  title: string;
  description: string;
  ctaText: string;
  ctaHref: string;
  screenshot: ProductScreenshot;
}

export interface ProductFeature {
  iconPath: string;
  title: string;
  description: string;
}

export interface ProductShowcase {
  title: string;
  features: ProductFeature[];
  screenshot: ProductScreenshot;
  comparisonTitle: string;
  comparisonSubtitle: string;
  traditionalPoints: string[];
  aiPoweredPoints: string[];
}

export interface ProductBottomFeaturePoint {
  title: string;
  description: string;
}

export interface ProductBottomFeature {
  title: string;
  subtitle: string;
  points: ProductBottomFeaturePoint[];
  screenshot: ProductScreenshot;
}

export interface ProductPageOptions {
  featureName: string;
  showInNavbar: boolean;
  navbarDescription: string;
}

export interface ProductPageMetadata {
  title: string;
  description: string;
  image?: string;
}

export interface ProductPageContent {
  metadata?: ProductPageMetadata;
  options: ProductPageOptions;
  hero: ProductHero;
  showcase: ProductShowcase;
  bottomFeature: ProductBottomFeature;
  relatedContent?: RelatedContentBlock;
}

export interface BlogPageContent {
  metadata?: ProductPageMetadata;
  listing: {
    subheading: string;
    heading: string;
    description: string;
  };
  relatedPosts: RelatedContentSettings;
}

// QBR Guide content interfaces
export interface QBRIntroduction {
  introParagraph: string;
  benefits: string[];
  closingParagraph: string;
}

export interface QBRBestPracticeRow {
  pillar: string;
  whatGreatLooksLike: string;
  quickTactics: string;
}

export interface QBRCROImperative {
  imperative: string;
  howToNail: string;
}

export interface QBRBestPractices {
  introText: string;
  bestPractices: QBRBestPracticeRow[];
  croSection: {
    heading: string;
    imperatives: QBRCROImperative[];
  };
  closingText: string;
}

export interface QBRSummaryPrinciple {
  title: string;
  description: string;
  bulletPoints?: string[];
}

export interface QBRComparisonRow {
  aspect: string;
  good: string;
  great: string;
}

export interface QBRGuideSection {
  title: string;
  id: string;
}

export interface QBRGuidePageContent {
  metadata: {
    title: string;
    description: string;
  };
  hero: {
    subheading: string;
    heading: string;
    description: string;
  };
  sections: QBRGuideSection[];
}

export interface QBRSummary {
  introText: string;
  principlesHeading: string;
  principles: QBRSummaryPrinciple[];
  comparisonHeading: string;
  comparison: QBRComparisonRow[];
  relatedContent?: RelatedContentBlock;
}

// Benefit Group content interfaces
export interface BenefitGroupHero {
  badgeText?: string;
  title: string;
  subtitle: string;
  description: string;
  ctaText: string;
  ctaLink: string;
  backgroundGradient: string;
}

export interface BenefitGroupProblemCard {
  icon: string;
  title: string;
  description: string;
}

export interface BenefitGroupProblems {
  title: string;
  subtitle: string;
  cards: BenefitGroupProblemCard[];
}

export interface BenefitGroupStat {
  value: string;
  label: string;
}

export interface BenefitGroupStats {
  title: string;
  subtitle: string;
  metrics: BenefitGroupStat[];
}

export interface BenefitGroupFeature {
  name: string;
  category: string;
  benefit: string;
  description: string;
  details: string;
  icon: string;
  screenshot: BentoScreenshot;
  link?: string; // Optional link to product feature page
  ctaText?: string; // Optional CTA text for the card
}

export interface BenefitGroupFeatures {
  title: string;
  subtitle: string;
  layout: 'three-column' | 'two-row' | 'two-row-three-column';
  items: BenefitGroupFeature[];
}

export interface BenefitGroupWorkflowStep {
  title: string;
  description: string;
  icon: string;
}

export interface BenefitGroupTestimonial {
  quote: string;
  author: string;
  role: string;
  avatar: string;
}

export interface BenefitGroupHowItWorks {
  title: string;
  subtitle: string;
  steps: BenefitGroupWorkflowStep[];
  testimonial?: BenefitGroupTestimonial;
}

export interface BenefitGroupComparisonColumn {
  label: string;
}

export interface BenefitGroupComparisonRow {
  capability: string;
  traditional: string;
  solution: string;
}

export interface BenefitGroupComparison {
  title: string;
  columns: BenefitGroupComparisonColumn[];
  rows: BenefitGroupComparisonRow[];
}

export interface BenefitGroupWhoItsForCard {
  title: string;
  description: string;
}

export interface BenefitGroupWhoItsFor {
  title: string;
  subtitle: string;
  cards: BenefitGroupWhoItsForCard[];
}

export interface BenefitGroupMetadata {
  title: string;
  description: string;
  image?: string;
}

export interface BenefitGroupFeatureHero {
  badgeText?: string;
  heading: string;
  description: string;
  image: {
    src: string;
    alt: string;
    width: number;
    height: number;
  };
  features: Array<{
    name: string;
    description: string;
  }>;
}

export interface BenefitGroupContent {
  metadata?: BenefitGroupMetadata;
  hero: BenefitGroupHero;
  featureHero?: BenefitGroupFeatureHero;
  problems: BenefitGroupProblems;
  stats: BenefitGroupStats;
  features: BenefitGroupFeatures;
  howItWorks: BenefitGroupHowItWorks;
  comparison: BenefitGroupComparison;
  whoItsFor: BenefitGroupWhoItsFor;
  relatedContent?: RelatedContentBlock;
}

export interface ResourceHubCard {
  href: string;
  eyebrow?: string;
  title: string;
  description: string;
  ctaLabel: string;
}

// CRM Pipeline Design Resource types
export interface CRMPipelineArticle {
  id: string;
  number: number;
  title: string;
  description: string;
  status: 'published' | 'coming-soon';
}

export interface CRMPipelineLayer {
  id: string;
  name: string;
  description: string;
  color: 'blue' | 'purple' | 'emerald' | 'amber';
  articles: CRMPipelineArticle[];
}

export interface CRMPipelineDesignContent {
  metadata: {
    title: string;
    description: string;
  };
  hero: {
    badge: string;
    heading: string;
  };
  layers: CRMPipelineLayer[];
  introContent: {
    paragraphs: string[];
  };
  whatThisCovers: {
    heading: string;
    paragraphs: string[];
  };
  platformNote: {
    heading: string;
    content: string;
  };
  whoBuiltThis: {
    heading: string;
    paragraphs: string[];
    ctaText: string;
    ctaHref: string;
  };
}

export interface ResourceHubPageContent {
  metadata: {
    title: string;
    description: string;
  };
  hero: {
    subheading: string;
    heading: string;
    description: string;
  };
  cards: ResourceHubCard[];
}

// ============================================================================
// Bento Grid Types
// ============================================================================

/**
 * Screenshot configuration for Bento grid items.
 */
export interface BentoScreenshot {
  src: string;
  alt?: string;
  width: number;
  height: number;
  fillContainer?: boolean;
}

/**
 * Individual item for Bento grid layouts.
 * Used across all three bento layout variants.
 */
export interface BentoItem {
  title: string;
  description: string;
  category?: string; // Optional, used in some layouts for top label
  screenshot: BentoScreenshot;
  href?: string; // Optional link to navigate when clicking the card
  ctaText?: string; // Optional CTA text for buttons or links
}

/**
 * Props for the Bento wrapper component.
 * The wrapper selects which layout to render based on the layout prop.
 */
export interface BentoProps {
  layout: 'three-column' | 'two-row' | 'two-row-three-column';
  title: string;
  subtitle: string;
  tagline: string;
  items: BentoItem[];
}

// ============================================================================
// Comparison Page Types (e.g., Amolino vs HubSpot)
// ============================================================================

export interface ComparisonHero {
  badge: string;
  title: string;
  subtitle: string;
  description: string;
}

export interface ComparisonItem {
  title: string;
  amolino: string;
  hubspot: string;
}

export interface ComparisonSection {
  title: string;
  heading: string;
  items: ComparisonItem[];
}

export interface ComparisonScenario {
  title: string;
  description: string;
}

export interface ComparisonAnalysis {
  title: string;
  heading: string;
  description: string;
  scenarios: ComparisonScenario[];
  screenshot: ProductScreenshot;
}

export interface ComparisonBenefits {
  title: string;
  heading: string;
  items: string[];
}

export interface ComparisonPageContent {
  hero: ComparisonHero;
  comparisons: ComparisonSection;
  analysis: ComparisonAnalysis;
  benefits: ComparisonBenefits;
}

// Security page types
export interface SecurityHero {
  badge: string;
  heading: string;
  description: string;
}

export interface SecurityCertification {
  title: string;
  description: string;
}

export interface SecurityCertifications {
  heading: string;
  subheading: string;
  certifications: SecurityCertification[];
}

export interface SecurityItem {
  title: string;
  description: string;
}

export interface SecurityDataProtection {
  heading: string;
  subheading: string;
  encryption: {
    title: string;
    items: SecurityItem[];
  };
  dataResidency: {
    title: string;
    items: SecurityItem[];
  };
}

export interface SecurityAccessControls {
  heading: string;
  subheading: string;
  controls: SecurityItem[];
}

export interface SecurityInfrastructure {
  heading: string;
  subheading: string;
  azure: {
    title: string;
    description: string;
    features: string[];
  };
  networkSecurity: {
    title: string;
    items: SecurityItem[];
  };
}

export interface SecurityPractices {
  heading: string;
  subheading: string;
  practices: SecurityItem[];
}

export interface SecurityCTA {
  text: string;
  url: string;
  variant: 'primary' | 'outline';
}

export interface SecurityContact {
  heading: string;
  description: string;
  disclaimer: string;
  ctas: SecurityCTA[];
}
