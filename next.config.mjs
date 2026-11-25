/** Standalone static storefront: no server, database, API keys or external services. */
export default { output: 'export', trailingSlash: true, images: { unoptimized: true }, devIndicators: false, allowedDevOrigins: ['127.0.0.1'], turbopack: { root: process.env.PEPTAGEN_WORKSPACE_ROOT || process.cwd() } };
