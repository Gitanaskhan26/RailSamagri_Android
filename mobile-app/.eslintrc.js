module.exports = {
  root: true,
  extends: ['@react-native'],
  env: {
    'react-native/react-native': true,
  },
  rules: {
    // Disable style-related rules that are causing too many issues
    'prettier/prettier': 'off',
    'quotes': 'off',
    'semi': 'off',
    'comma-dangle': 'off',
    'object-curly-spacing': 'off',
    'no-trailing-spaces': 'off',
    'eol-last': 'off',
    'indent': 'off',
    'no-unused-vars': 'warn',
    'no-undef': 'error',
    // Keep only functional rules
    'react/react-in-jsx-scope': 'off',
    'react-native/no-unused-styles': 'off',
    'react-native/split-platform-components': 'off',
    'react-native/no-inline-styles': 'off',
    'react-native/no-color-literals': 'off',
  },
};