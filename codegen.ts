import type { CodegenConfig } from '@graphql-codegen/cli';

/**
 * Typed documents for the Nimbus API operations in src/graphql/ (copied from
 * muzz56/nimbus-api packages/client/operations). Run `npm run codegen` after the
 * schema changes; the output in src/gql/ is committed so builds need no network.
 */
const config: CodegenConfig = {
  schema: 'https://raw.githubusercontent.com/muzz56/nimbus-api/main/packages/client/schema.graphql',
  documents: ['src/graphql/**/*.graphql'],
  generates: {
    'src/gql/': {
      preset: 'client',
      presetConfig: { fragmentMasking: false },
      config: {
        enumsAsTypes: true,
        useTypeImports: true,
        scalars: { DateTime: 'string', JSON: 'Record<string, unknown>' },
        nonOptionalTypename: true,
      },
    },
  },
};

export default config;
