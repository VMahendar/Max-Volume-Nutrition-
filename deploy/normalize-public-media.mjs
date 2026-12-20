// Run the full static image audit during the build, not during HTTP server startup.
import {normalizePublicMedia} from './image-density.mjs';
normalizePublicMedia();
