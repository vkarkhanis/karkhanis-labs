import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SITE_ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');

export interface SitePage {
  file: string;
  url: string;
  title: string;
  heading: string;
  /** `shared` is assets/footer, `own` is a footer written in the page, `none` has no footer. */
  footer: 'shared' | 'own' | 'none';
}

/** Every published page. `pages.spec.ts` fails if a page is added to the site but not here. */
export const PAGES: SitePage[] = [
  {
    file: 'index.html',
    url: '/',
    title: 'Karkhanis Labs | Fintech Software Studio',
    heading: 'Building Intelligent Fintech Software',
    footer: 'shared',
  },
  {
    file: '404.html',
    url: '/404',
    title: 'Page Not Found',
    heading: 'Page Not Found',
    footer: 'none',
  },
  {
    file: 'traxettle/index.html',
    url: '/traxettle',
    title: 'Traxettle | Smart Expense Splitting',
    heading: 'Traxettle',
    footer: 'shared',
  },
  {
    file: 'guide/index.html',
    url: '/guide',
    title: 'Guide | Karkhanis Labs',
    heading: 'Product Guides',
    footer: 'shared',
  },
  {
    file: 'guide/faq.html',
    url: '/guide/faq',
    title: 'FAQ | Karkhanis Labs',
    heading: 'Frequently Asked Questions',
    footer: 'shared',
  },
  {
    file: 'guide/privacy.html',
    url: '/guide/privacy',
    title: 'Privacy Policy | Traxettle',
    heading: 'Privacy Policy',
    footer: 'own',
  },
  {
    file: 'guide/terms.html',
    url: '/guide/terms',
    title: 'Terms of Service | Traxettle',
    heading: 'Terms of Service',
    footer: 'own',
  },
  {
    file: 'guide/traxettle/index.html',
    url: '/guide/traxettle',
    title: 'Traxettle by KarkhanisLabs | Features and Guide',
    heading: 'Traxettle: Features and How To Use',
    footer: 'own',
  },
  {
    file: 'guide/interactive/index.html',
    url: '/guide/interactive',
    title: 'Karkhanis Interactive | Knowledgebase',
    heading: 'Karkhanis Interactive: Knowledgebase',
    footer: 'own',
  },
  {
    file: 'guide/interactive/huedown/index.html',
    url: '/guide/interactive/huedown',
    title: 'Huedown by Karkhanis Interactive | Guide',
    heading: 'Huedown: How To Play and How It Works',
    footer: 'own',
  },
  {
    file: 'algorithms/index.html',
    url: '/algorithms',
    title: 'Algorithms, step by step | Karkhanis Labs',
    heading: 'Algorithms',
    footer: 'shared',
  },
  {
    file: 'algorithms/merge-sort.html',
    url: '/algorithms/merge-sort',
    title: 'Merge sort, step by step | Karkhanis Labs',
    heading: 'Merge sort',
    footer: 'shared',
  },
];
