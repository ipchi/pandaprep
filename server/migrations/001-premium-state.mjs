// Additive, idempotent migration using the existing datastore transaction boundary.
// D1 retains app_state(key PRIMARY KEY, value, revision); no duplicate financial tables.
import {PREMIUM_KEY,migratePremiumState} from '../premium-schema.mjs';
export async function migratePremium(db,{now=Date.now}={}){return db.change(PREMIUM_KEY,value=>migratePremiumState(value,now()),null);}
