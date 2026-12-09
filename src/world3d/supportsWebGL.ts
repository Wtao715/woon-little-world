// Decide, before downloading any 3D code, whether this browser should get the 3D island.
// Kept free of three.js imports so it stays tiny and in the main bundle.

/** True when the browser offers hardware-accelerated WebGL 2. */
export function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    // Ask for a context that fails if only slow software rendering is available.
    const gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** `?view=2d` in the address forces the illustrated 2D island (handy for comparison and testing). */
export function wants2D(): boolean {
  return new URLSearchParams(window.location.search).get('view') === '2d';
}
