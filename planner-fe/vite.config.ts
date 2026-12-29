import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // The code reads REACT_APP_* variables (Create React App style).
  // Put them in planner-fe/.env; Vite exposes them through process.env here.
  const env = loadEnv(mode, process.cwd(), 'REACT_APP_');
  const define: Record<string, string> = { 'process.env': '{}' };
  for (const [key, value] of Object.entries(env)) {
    define[`process.env.${key}`] = JSON.stringify(value);
  }

  return {
    plugins: [react()],
    define,
    server: {
      port: 5173,
    },
  };
});
