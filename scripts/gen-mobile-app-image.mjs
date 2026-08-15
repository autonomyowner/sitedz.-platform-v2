// One-off: regenerate the chosen candidate (seed 1000) as WEBP for production
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'

const devVars = readFileSync(new URL('../.dev.vars', import.meta.url), 'utf8')
const apiKey = devVars.match(/^RUNWARE_API_KEY=(.+)$/m)?.[1]?.trim()
if (!apiKey) { console.error('No RUNWARE_API_KEY'); process.exit(1) }

const PROMPT = `Premium cinematic 3D render, advertising key visual: a sleek modern smartphone floating upright at a dynamic slight angle in the center, its screen glowing with a clean minimalist e-commerce seller dashboard in deep blue and white, surrounded by small floating cardboard delivery parcels, a glowing vivid orange notification bell and rounded chat bubbles orbiting the phone, translucent glass UI cards with bar charts and shopping bag icons drifting in the air, soft volumetric god rays, deep royal blue background with bright cyan ambient glow and warm orange rim lighting accents, subtle bokeh light particles, shallow depth of field, octane render, ultra detailed, glossy reflections, futuristic e-commerce energy, professional product advertisement`

const NEGATIVE = 'text, words, letters, arabic, typography, numbers, watermark, brand logo, hands, fingers, person, human, face, blurry, low quality, distorted, cartoon, anime, illustration, sketch, frame, border'

const taskUUID = crypto.randomUUID()
const res = await fetch('https://api.runware.ai/v1', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify([
    { taskType: 'authentication', apiKey },
    {
      taskType: 'imageInference',
      taskUUID,
      positivePrompt: PROMPT,
      negativePrompt: NEGATIVE,
      model: 'runware:101@1',
      width: 896,
      height: 1152,
      numberResults: 1,
      outputType: 'URL',
      outputFormat: 'WEBP',
      outputQuality: 85,
      steps: 35,
      CFGScale: 7.5,
      seed: 1000,
    },
  ]),
})
if (!res.ok) { console.error('Runware error', res.status, await res.text()); process.exit(1) }
const data = await res.json()
if (data.errors?.length) console.error('Errors:', JSON.stringify(data.errors))

const item = (data.data ?? []).find((i) => i.taskType === 'imageInference' && i.imageURL)
if (!item) { console.error('No image returned:', JSON.stringify(data)); process.exit(1) }

const img = await fetch(item.imageURL)
const buf = Buffer.from(await img.arrayBuffer())
const outDir = path.resolve('public/images')
mkdirSync(outDir, { recursive: true })
const file = path.join(outDir, 'mobile-app-ai.webp')
writeFileSync(file, buf)
console.log('saved', file, `(${Math.round(buf.length / 1024)} KB)`)
