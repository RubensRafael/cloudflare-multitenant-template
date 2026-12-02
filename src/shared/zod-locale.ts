import { z } from 'zod';
import { en } from 'zod/locales';

/** `z.config` changes zod's global state: import it for the side effect, as early as possible in each entry point (front and back bundle their own copies). */
z.config(en());
