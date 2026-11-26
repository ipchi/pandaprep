import animalAssets from './animal-assets.json' with { type: 'json' };

const validAnimal=animal=>typeof animal==='string'&&Object.hasOwn(animalAssets.skins,animal);
const rememberedAnimal=animal=>validAnimal(animal)&&animal!=='hippo'?animal:'panda';

export const isHippoName=name=>typeof name==='string'&&name.toLowerCase().includes('madi');

export const profileAnimal=(name,animal)=>isHippoName(name)?'hippo':validAnimal(animal)?animal:'panda';

// Keep the learner's previous choice while the name supplies their avatar.
// Normalizing again does not replace it with the automatically assigned hippo.
export function applyNameAnimal(profile){
  if(isHippoName(profile.name)){
    profile.preferredAnimal=rememberedAnimal(profile.preferredAnimal??profile.animal);
    profile.animal='hippo';
  }else if(Object.hasOwn(profile,'preferredAnimal')){
    profile.animal=rememberedAnimal(profile.preferredAnimal);
    delete profile.preferredAnimal;
  }else{
    profile.animal=profileAnimal(profile.name,profile.animal);
  }
  return profile;
}
