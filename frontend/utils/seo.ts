/**
 * SEO metadata utility.
 * Provides default values and helpers for page-level meta tags.
 */

const SITE_NAME = 'Arisan Digital';
const DEFAULT_DESCRIPTION = 'Platform arisan online modern, aman, dan transparan. Kelola arisan uang dan barang secara digital dengan fitur KYC, pembayaran otomatis, undian provably fair, dan pencairan dana.';
const SITE_URL = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:3000';

export interface SeoProps {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
  noIndex?: boolean;
}

export function buildSeo(props: SeoProps) {
  const title = props.title ? `${props.title} | ${SITE_NAME}` : SITE_NAME;
  const description = props.description || DEFAULT_DESCRIPTION;
  const url = props.path ? `${SITE_URL}${props.path}` : SITE_URL;
  const image = props.image || `${SITE_URL}/og-image.png`;

  return {
    title,
    description,
    url,
    image,
    siteName: SITE_NAME,
    noIndex: props.noIndex || false,
  };
}
