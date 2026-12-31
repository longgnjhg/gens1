import { build } from 'esbuild'
import fs from 'node:fs'
const src = fs.readFileSync('index.html', 'utf8')
const bundle = await build({
  entryPoints: ['game.js'],
  bundle: true,
  write: false,
  minify: true,
  loader: { '.webp': 'dataurl', '.mp3': 'dataurl' },
  legalComments: 'inline',
})
const page = src
  .replace('/*STYLE*/', () =>
    fs
      .readFileSync('style.css', 'utf8')
      .replace(
        /url\(([^)]+)\)/g,
        (_, path) =>
          'url(data:' +
          (path.endsWith('webp') ? 'image/webp' : 'font/woff2') +
          ';base64,' +
          fs.readFileSync(path).toString('base64') +
          ')',
      ),
  )
  .replace('/*GAME*/', () => bundle.outputFiles[0].text)
fs.mkdirSync('dist', { recursive: true })
const notices = ['three', '@fontsource/alegreya', '@fontsource/nunito-sans']
  .map((name) => name + '\n' + fs.readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
  .join('\n')
fs.writeFileSync(
  'dist/index.html',
  page.replace(
    '</body>',
    () =>
      '<template id="licenses">' +
      notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</template></body>',
  ),
)
