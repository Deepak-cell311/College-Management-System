import globals from "globals";
import react from "eslint-plugin-react";
import hooks from "eslint-plugin-react-hooks";
export default [
  {ignores:["build/**","node_modules/**","coverage/**"]},
  {
    files:["src/**/*.{js,jsx}"],
    languageOptions:{ecmaVersion:"latest",sourceType:"module",parserOptions:{ecmaFeatures:{jsx:true}},globals:{...globals.browser,__COLLEGE_API_ORIGIN__:"readonly"}},
    plugins:{react,"react-hooks":hooks},
    rules:{
      "no-undef":"error",
      "no-unused-vars":["error",{args:"after-used",argsIgnorePattern:"^_",varsIgnorePattern:"^_",caughtErrors:"none"}],
      "react/jsx-uses-react":"error",
      "react/jsx-uses-vars":"error",
      "react-hooks/rules-of-hooks":"error",
      "react-hooks/exhaustive-deps":"error"
    }
  },
  {files:["src/**/*.test.{js,jsx}"],languageOptions:{globals:{test:"readonly",expect:"readonly",afterEach:"readonly",beforeEach:"readonly",vi:"readonly"}}}
];
