import fs from 'fs'
import path from 'path'

// SVGアイコンのテンプレート
const createSVGIcon = (size, color = '#3b82f6') => `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${size}" height="${size}" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
  <!-- Background circle -->
  <circle cx="256" cy="256" r="256" fill="${color}" />
  
  <!-- Book icon -->
  <path 
    d="M128 96C128 78.3 142.3 64 160 64H288C305.7 64 320 78.3 320 96V128H352C369.7 128 384 142.3 384 160V416C384 433.7 369.7 448 352 448H160C142.3 448 128 433.7 128 416V96Z" 
    fill="white" 
  />
  
  <!-- Pages -->
  <path 
    d="M192 160H320V192H192V160Z"
    fill="${color}"
  />
  <path 
    d="M192 224H320V256H192V224Z"
    fill="${color}"
  />
  <path 
    d="M192 288H288V320H192V288Z"
    fill="${color}"
  />
  
  <!-- Bookmark -->
  <path 
    d="M336 128V352L368 320L400 352V128C400 110.3 385.7 96 368 96C350.3 96 336 110.3 336 128Z"
    fill="#fbbf24"
  />
</svg>`

// ファビコンSVG
const faviconSVG = createSVGIcon(32)

// PWA用のSVGアイコン（大きいサイズ用）
const iconSVG192 = createSVGIcon(192)
const iconSVG512 = createSVGIcon(512)

// publicディレクトリに保存
const publicDir = path.join(process.cwd(), 'public')

try {
  // ディレクトリが存在することを確認
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true })
  }

  // SVGファイルを作成
  fs.writeFileSync(path.join(publicDir, 'favicon.svg'), faviconSVG)
  fs.writeFileSync(path.join(publicDir, 'icon-192x192.svg'), iconSVG192)
  fs.writeFileSync(path.join(publicDir, 'icon-512x512.svg'), iconSVG512)

  console.log('✅ SVGアイコンファイルを生成しました:')
  console.log('  - public/favicon.svg')
  console.log('  - public/icon-192x192.svg') 
  console.log('  - public/icon-512x512.svg')

} catch (error) {
  console.error('❌ アイコンファイルの生成に失敗しました:', error)
  process.exit(1)
}