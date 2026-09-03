import { drizzle } from 'drizzle-orm/netlify-db'
import * as schema from './schema'

/** Connection details come from the platform — nothing to configure. */
export const db = drizzle({ schema })
