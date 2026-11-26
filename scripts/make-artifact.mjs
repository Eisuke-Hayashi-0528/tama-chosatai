// dist-artifact/index.html → artifact/tama-demo.html（Artifactの骨組みに合わせて head/body を外す）
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const html = readFileSync('dist-artifact/index.html', 'utf8');
const styles = [...html.matchAll(/<style[^>]*>[\s\S]*?<\/style>/g)].map((m) => m[0]).join('\n');
const scripts = [...html.matchAll(/<script type="module"[^>]*>[\s\S]*?<\/script>/g)].map((m) => m[0]).join('\n');
const out = `<title>TAMA調査隊 デモ版</title>
<meta name="theme-color" content="#1E3F46">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700;900&display=swap">
${styles}
<div id="root"></div>
${scripts}
`;
mkdirSync('artifact', { recursive: true });
writeFileSync('artifact/tama-demo.html', out);
console.log('artifact/tama-demo.html', (out.length / 1024).toFixed(0) + 'KB');
