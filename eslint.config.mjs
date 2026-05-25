import neostandard from 'neostandard'

export default [
  ...neostandard({ ts: true }),
  {
    rules: {
      '@stylistic/space-before-function-paren': ['error', 'never'],
    },
  },
]
