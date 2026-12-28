import type { APIRoute } from 'astro';
import { renderCard, pngResponse } from '../../lib/og';

// Share card for the home page (index.astro).
export const GET: APIRoute = async () =>
  pngResponse(await renderCard({
    brand: 'pmzi.dev',
    prompt: '$ whoami',
    title: 'Pouya MozaffarMagham, software engineer',
    meta: 'Started at the pixels, kept going down.',
  }));
