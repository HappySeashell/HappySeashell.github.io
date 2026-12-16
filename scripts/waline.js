'use strict';

const fs = require('node:fs');
const path = require('node:path');
const dist = path.join(hexo.base_dir, 'node_modules', '@waline', 'client', 'dist');
const pkg = JSON.parse(fs.readFileSync(path.join(dist, '../package.json'), 'utf8'));
hexo.extend.filter.register('after_render:html', html =>
  html.replaceAll('src="https://fastly.jsdelivr.net/npm/d3@7"', 'src="https://fastly.jsdelivr.net/npm/d3@7.9.0"')
);
hexo.extend.generator.register('waline-assets', () =>
  ['waline.umd.js', 'waline.css', 'LICENSE'].map(file => ({
    path: 'vendor/waline/' + pkg.version + '/' + file,
    data: fs.readFileSync(path.join(dist, file === 'LICENSE' ? '../LICENSE' : file))
  }))
);

// @waline/hexo-next merges site options over theme defaults before injection.
const key = process.env.WALINE_SITE_KEY?.trim();
if (process.env.WALINE_PRODUCTION === 'true') {
  if (!/^0x[\w-]+$/.test(key || '')) {
    throw new Error('Set the public WALINE_SITE_KEY repository variable before publishing.');
  }
  hexo.config.waline = { ...hexo.config.waline, turnstileKey: key };
} else {
  hexo.config.waline = {
    ...hexo.config.waline,
    serverURL: 'http://127.0.0.1:8360/',
    turnstileKey: '1x00000000000000000000AA'
  };
}
