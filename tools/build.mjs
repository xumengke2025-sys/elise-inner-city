// Stable launcher for both the working tree and the extracted project.
if (!process.argv.includes('--release')) process.argv.push('--release')
await import('./fold-build.mjs')
