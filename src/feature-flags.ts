// Temporarily hidden at the site owner's request. Re-enable independently here.
export const premiumFeatureFlags={starsShop:false,pandaPremium:false};

export function isPremiumRouteEnabled(route:string){
 const page=route.split('/')[0];
 return (page!=='shop'||premiumFeatureFlags.starsShop)&&(page!=='premium'||premiumFeatureFlags.pandaPremium);
}
