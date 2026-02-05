 /** @type {import('tsup').Options} */
 export default {
   entry: {
     index: 'index.ts',
     'adapters/index': 'adapters/index.ts',
     'components/index': 'components/index.ts',
     'hooks/index': 'hooks/index.ts',
     'lib/index': 'lib/index.ts',
     'types/index': 'types/index.ts',
   },
   format: ['esm', 'cjs'],
   dts: true,
   splitting: true,
   sourcemap: true,
   clean: true,
   treeshake: true,
   external: [
     'react',
     'react-dom',
     'lucide-react',
     '@radix-ui/*',
   ],
   esbuildOptions(options) {
     options.jsx = 'automatic';
   },
 };