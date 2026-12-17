import {defineConfig} from 'vite'
export default defineConfig({
  build:{
    // Keep the 3D runtime cacheable when only the island changes.
    rollupOptions:{output:{manualChunks(id){
      if(id.includes('/three/build/three.core'))return 'three-core'
      if(id.includes('/three/build/'))return 'three-webgl'
      if(id.includes('/three/examples/'))return 'three-loaders'
    }}}
  }
})
