// This nomination is explicitly requested by the owner. It is resolved once on
// the original site's existing leaderboard, then persisted as a stable ID.
export function premiumDeploymentOptions(environment={}){
 const ids=String(environment.PANDAPREP_PREMIUM_ADMIN_IDS||'').split(',').map(value=>value.trim()).filter(value=>/^[a-f0-9]{64}$/.test(value));
 const starsCreditIds=String(environment.PANDAPREP_SELF_STARS_IDS||'').split(',').map(value=>value.trim()).filter(value=>/^[a-f0-9]{64}$/.test(value));
 const usernames=String(environment.PANDAPREP_PREMIUM_ADMIN_USERNAMES||'muhammadali').split(',').map(value=>value.trim().toLowerCase()).filter(value=>/^[a-z][a-z0-9_]{3,23}$/.test(value));
 return {adminPublicIds:ids,adminUsernames:usernames,starsCreditPublicIds:starsCreditIds,telegramUsername:'muhammmadali_001',adminNomination:environment.PANDAPREP_INITIAL_ADMIN_NOMINATION==='off'?null:{rank:34,animal:'wolf',origin:'https://aliuzb.netlify.app',requestedAt:'2026-10-12T10:42:00.000Z'},starsCreditNomination:environment.PANDAPREP_INITIAL_STARS_NOMINATION==='off'?null:{key:'rank-44-self-stars-2026-10-12',rank:44,origin:'https://aliuzb.netlify.app',requestedAt:'2026-10-12'}};
}
