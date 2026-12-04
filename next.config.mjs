/** Standard Next.js server build (not static export): API routes and middleware need a Node runtime. See docs/BACKEND_SETUP.md. */
export default { trailingSlash: true, images: { unoptimized: true }, devIndicators: false, allowedDevOrigins: ['127.0.0.1'], turbopack: { root: process.env.PEPTAGEN_WORKSPACE_ROOT || process.cwd() } };
