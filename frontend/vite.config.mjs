import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

import { publicApiOrigin } from "./config/public-api-origin.mjs";

export default defineConfig(({mode})=>{
  // Only explicit public API origin. Never export the full environment or legacy payment keys.
  const env=loadEnv(mode,process.cwd(),["VITE_API_URL","REACT_APP_API_URL"]);
  return {
    plugins:[react()],
    envPrefix:[],
    define:{__COLLEGE_API_ORIGIN__:JSON.stringify(publicApiOrigin(env))},
    build:{outDir:"build",sourcemap:false},
    test:{environment:"jsdom",globals:true,setupFiles:["./src/setupTests.js"]}
  };
});
