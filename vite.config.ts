import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({plugins:[react(),VitePWA({registerType:'autoUpdate',includeAssets:['apple-touch-icon.svg'],manifest:{name:'EletroPro',short_name:'EletroPro',description:'Gestão profissional de serviços elétricos',theme_color:'#090b0a',background_color:'#090b0a',display:'standalone',start_url:'/',orientation:'portrait',icons:[{src:'/icon.svg',sizes:'any',type:'image/svg+xml',purpose:'any maskable'}]},workbox:{globPatterns:['**/*.{js,css,html,ico,png,svg,webmanifest,woff2}'],navigateFallback:'index.html'}})]});
