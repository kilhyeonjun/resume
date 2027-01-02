export default {
  forbidden: [
    {
      name: 'site-to-build-scripts',
      severity: 'warn',
      from: { path: '^src/' },
      to: { path: '^scripts/' },
    },
    {
      name: 'content-to-view',
      severity: 'warn',
      from: { path: '^src/content\\.ts$' },
      to: { path: '^src/(pages|layouts|components)/' },
    },
    {
      name: 'pdf-validation-to-build',
      severity: 'warn',
      from: { path: '^scripts/pdf-contract\\.ts$' },
      to: { path: '^scripts/build-documents\\.ts$' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
  },
};
