import { fileURLToPath } from "node:url";
import createJiti from "jiti";

const jiti = createJiti(fileURLToPath(import.meta.url));

// Validate env at build time
jiti("./src/env");

/** @type {import('next').NextConfig} */
const config = {};

export default config;
