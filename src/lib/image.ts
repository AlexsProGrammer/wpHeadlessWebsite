// Attributes for a WordPress image. Images from the WordPress host are downloaded at
// build time, resized and served with the site. The result goes on a plain <img>, so
// that the styles of the surrounding component still apply.
import { getImage, inferRemoteSize } from 'astro:assets';
import type { HTMLAttributes } from 'astro/types';

const MAX_WIDTH = 1920;
const WIDTHS = [400, 800, 1200];

interface Options {
  /** How wide the image is shown, as in the `sizes` attribute. */
  sizes: string;
  /** The one image the visitor sees first. All others load lazily. */
  priority?: boolean;
}

/** The same host that astro.config.mjs allows in `image.remotePatterns`. */
function isWordPressImage(url: string): boolean {
  return new URL(url).host === new URL(import.meta.env.PUBLIC_WP_API_URL).host;
}

export async function imageAttrs(url: string, { sizes, priority = false }: Options): Promise<HTMLAttributes<'img'>> {
  const plain: HTMLAttributes<'img'> = {
    src: url,
    loading: priority ? 'eager' : 'lazy',
    decoding: 'async',
    ...(priority && { fetchpriority: 'high' as const }),
  };
  // An image from elsewhere stays where it is.
  if (!isWordPressImage(url)) return plain;

  try {
    const size = await inferRemoteSize(url);
    // Vector images need no smaller versions.
    if (size.format === 'svg') return { ...plain, width: size.width, height: size.height };

    const width = Math.min(size.width, MAX_WIDTH);
    const image = await getImage({
      src: url,
      width,
      height: Math.round((size.height * width) / size.width),
      widths: [...WIDTHS.filter((w) => w < width), width],
    });
    return {
      ...plain,
      src: image.src,
      srcset: image.srcSet.attribute,
      sizes,
      width: image.attributes.width,
      height: image.attributes.height,
    };
  } catch (error) {
    console.warn(`[wp] could not optimise ${url}: ${error instanceof Error ? error.message : error}`);
    return plain;
  }
}
