require('dotenv').config();

const mongoose = require('mongoose');
const HomePageContent = require('../models/HomePageContent');

const initialHomepage = {
  navigation: {
    items: [
      { title: 'Home', href: '#home' },
      { title: 'How It Works', href: '#how-it-works' },
      { title: 'Manufacturers', href: '/manufacturers' },
      { title: 'Supplier Login', href: '/supplier/login' },
      { title: 'Capabilities', href: '#capabilities' },
      { title: 'FAQ', href: '#faq' },
      { title: 'Sign In', href: '/login' },
      { title: 'Get Started', href: '#account-types' },
    ],
  },

  hero: {
    eyebrow: 'YOUR GLOBAL SOURCING PARTNER',
    titleLine1: 'Connect.',
    titleLine2: 'Source. Grow.',
    description:
      'Move from product design to manufacturing sourcing with one organized workspace. Share CAD files and product requirements, discover potential manufacturing partners, manage RFQs and compare supplier quotations.',
    primaryCtaLabel: 'Choose Your Account →',
    primaryCtaHref: '#account-types',
    secondaryCtaLabel: 'Discover How It Works',
    secondaryCtaHref: '#how-it-works',
    trustIndicators: [
      { title: 'Verified Manufacturers' },
      { title: 'Smart Matching' },
      { title: 'Transparent Process' },
    ],
  },

  accountTypes: {
    heading: 'How would you like to use GMM?',
    subtitle:
      'Choose the account that matches your role. Customers and manufacturers have separate registration and workspaces.',
    items: [
      {
        title: "I'm a Customer",
        description:
          'Find suitable manufacturing partners, create sourcing projects, upload technical documents and manage quotation requests.',
        label: 'Create Customer Account →',
        href: '/register',
        note: 'For businesses looking to manufacture products',
      },
      {
        title: "I'm a Manufacturer",
        description:
          'Submit your company profile, manufacturing processes, materials, production capabilities and supporting documents for verification.',
        label: 'Apply as a Manufacturing Partner →',
        href: '/manufacturers',
        note: 'Applications are reviewed before supplier access is approved',
      },
    ],
  },

  howItWorks: {
    heading: 'How GMM Works',
    subtitle:
      'A straightforward path from product requirements to manufacturing partners.',
    items: [
      {
        number: '01',
        title: 'Submit Your Product',
        description:
          'Upload your product specifications and CAD files. Tell us about your materials, processes and production requirements.',
      },
      {
        number: '02',
        title: 'Find Matching Manufacturers',
        description:
          'GMM evaluates your requirements and connects your project with manufacturers that match your production needs.',
      },
      {
        number: '03',
        title: 'Compare Quotes & Choose',
        description:
          'Request quotations, review supplier responses and compare offers to make informed sourcing decisions.',
      },
    ],
  },

  benefits: {
    heading: 'Manufacturing Sourcing, Simplified',
    subtitle:
      'Tools to help businesses discover and work with manufacturing partners.',
    items: [
      {
        title: 'Verified Manufacturers',
        description:
          'Connect with manufacturers reviewed through our verification process.',
      },
      {
        title: 'Smarter Matching',
        description:
          'Find potential manufacturing partners based on your project requirements.',
      },
      {
        title: 'Centralized RFQs',
        description:
          'Manage quotation requests and supplier responses in one workspace.',
      },
      {
        title: 'Clearer Decisions',
        description:
          'Compare supplier quotations and make more informed sourcing choices.',
      },
    ],
  },

  capabilities: {
    heading: 'From Product Requirements to Supplier Decisions',
    subtitle:
      'Bring the information manufacturers need into one structured sourcing workflow.',
    items: [
      {
        number: '01',
        title: 'CAD Files & Product Specifications',
        description:
          'Attach supported STEP, STP, IGES, IGS or PDF files. Describe your product, category, material, manufacturing process and required production quantity.',
        note: 'Your files and project details stay together.',
      },
      {
        number: '02',
        title: 'Global Manufacturer Sourcing',
        description:
          'Organize manufacturer discovery around production requirements, capabilities and verification status, with a sourcing focus on manufacturers across Asia and Europe.',
        note: 'Actual matches depend on available supplier records.',
      },
      {
        number: '03',
        title: 'RFQs & Quotation Comparison',
        description:
          'Manage requests for quotation, track supplier responses, review submitted offers and compare quotations in one centralized workflow.',
        note: 'Keep supplier decisions connected to each project.',
      },
    ],
  },

  sourcing: {
    eyebrow: 'BUILT AROUND YOUR PRODUCT',
    heading: 'Better product information. More useful manufacturer matches.',
    description:
      'A useful sourcing brief goes beyond a product name. Include production quantity, materials, manufacturing processes and technical requirements so potential suppliers can assess the project more effectively.',
    buttonLabel: 'Create a Sourcing Project →',
    buttonHref: '/register',
    facts: [
      {
        title: 'CAD & Documents',
        description: 'Attach technical files to your project.',
      },
      {
        title: 'Supplier Verification',
        description: 'Review manufacturer approval status.',
      },
      {
        title: 'Quotation Workflow',
        description: 'Track responses and compare submitted offers.',
      },
    ],
  },

  businessModel: {
    label: 'GMM BUSINESS PROPOSITION',
    heading: '$1,200 proposed price per product sourcing project',
    description:
      'GMM is developing a structured sourcing service that helps businesses identify suitable manufacturing partners, coordinate supplier quotations and compare available offers. The proposed $1,200 price is being evaluated through customer discovery and controlled pilot projects. Final pricing will depend on the agreed sourcing scope.',
  },

  faqs: {
    heading: 'Frequently Asked Questions',
    subtitle: 'Everything you need to know about getting started with GMM.',
    items: [
      {
        question: 'What is Global Manufacturer Matchmaker?',
        answer:
          'GMM helps businesses find potential manufacturing partners by matching product requirements with manufacturer capabilities.',
      },
      {
        question: 'How do I find a suitable manufacturer?',
        answer:
          'Create a sourcing project, provide your product specifications, material, manufacturing process and quantity. GMM evaluates manufacturers against your requirements.',
      },
      {
        question: 'Can I upload CAD files?',
        answer:
          'Yes. You can securely attach supported STEP, STP, IGES, IGS and PDF files. You also provide product details such as materials, manufacturing process and order quantity. Uploading a file does not currently mean GMM automatically extracts or analyses its geometry.',
      },
      {
        question: 'Are manufacturers verified?',
        answer:
          'Manufacturers submit a company application with their business and production details. The GMM team reviews each application. Approved manufacturers receive verified status and instructions to activate supplier access.',
      },
      {
        question: 'Can I request and compare quotations?',
        answer:
          'GMM supports RFQ management, supplier quotation submissions, response tracking and quotation comparison. Administrators can review submitted offers and record a supplier award.',
      },
      {
        question: 'How do manufacturers join GMM?',
        answer:
          'Manufacturers can apply from the Manufacturers page by selecting Apply as a Manufacturing Partner and submitting their company profile and supporting information. The GMM team reviews the application before supplier access is approved.',
      },
    ],
  },

  cta: {
    heading: 'Ready to find your manufacturing partner?',
    description:
      'Start organizing your sourcing projects and discover potential manufacturing matches with GMM.',
    buttonLabel: 'Create Customer Account →',
    buttonHref: '/register',
  },

  footer: {
    copyrightText:
      '© 2026 Global Manufacturer Matchmaker. All rights reserved.',
    links: [
      { title: 'Manufacturer Portal', href: '/supplier/login' },
      { title: 'Dashboard', href: '/dashboard' },
    ],
  },
};

async function seedHomepageDraft() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured.');
  }

  await mongoose.connect(process.env.MONGODB_URI);

  const existing = await HomePageContent.findOne({ key: 'homepage' })
    .select('_id status')
    .lean();

  if (existing) {
    console.log('Migration stopped: homepage CMS record already exists.');
    console.log('No existing content was changed.');
    return;
  }

  try {
    await HomePageContent.create({
      key: 'homepage',
      draftContent: initialHomepage,
      publishedContent: null,
      status: 'Draft',
      updatedBy: 'initial-homepage-migration',
      publishedBy: '',
      publishedAt: null,
    });

    console.log('Homepage draft migration completed successfully.');
    console.log('All existing homepage sections were added to the CMS draft.');
    console.log('Status: Draft');
    console.log('Published content: unchanged (not published).');
  } catch (error) {
    if (error.code === 11000) {
      console.log('Migration stopped: a homepage CMS record already exists.');
      console.log('No existing content was overwritten.');
      return;
    }

    throw error;
  }
}

seedHomepageDraft()
  .catch((error) => {
    console.error('Homepage migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
