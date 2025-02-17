module.exports = {
  parser: '@babel/eslint-parser',
  parserOptions: {
    requireConfigFile: false,
  },
  plugins: ['sonarjs'],
  extends: ['airbnb', 'plugin:sonarjs/recommended'],
  rules: {
    'linebreak-style': [
      'error',
      process.platform === 'win32' ? 'windows' : 'unix',
    ],
    'eol-last': 0,
    'no-multiple-empty-lines': ['error', { max: 1, maxEOF: 0 }],
    // semi: [2, 'never'],
    'import/no-extraneous-dependencies': ['error', {
      devDependencies: [
        '**/sonar-project.js',
      ],
    }],
  },
  env: {
    jest: true,
  },
};
