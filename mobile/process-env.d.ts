declare namespace NodeJS {
  interface ProcessEnv {
    EXPO_PUBLIC_BYPASS_AUTH?: string;
  }
}

declare const process: {
  env: NodeJS.ProcessEnv;
};