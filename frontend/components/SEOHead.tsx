/**
 * SEOHead — injects <title>, <meta>, and Open Graph tags into <head>.
 * Usage: <SEOHead title="Dashboard" description="..." path="/dashboard" />
 */
import Head from 'next/head';
import { buildSeo, type SeoProps } from '../utils/seo';

export default function SEOHead(props: SeoProps) {
  const seo = buildSeo(props);

  return (
    <Head>
      <title>{seo.title}</title>
      <meta name="description" content={seo.description} />

      {/* Open Graph */}
      <meta property="og:title" content={seo.title} />
      <meta property="og:description" content={seo.description} />
      <meta property="og:url" content={seo.url} />
      <meta property="og:site_name" content={seo.siteName} />
      <meta property="og:type" content="website" />
      <meta property="og:image" content={seo.image} />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={seo.title} />
      <meta name="twitter:description" content={seo.description} />
      <meta name="twitter:image" content={seo.image} />

      {/* Robots */}
      {seo.noIndex && <meta name="robots" content="noindex, nofollow" />}
    </Head>
  );
}
