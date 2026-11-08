export type BodyPart = {
  id: (typeof bodyParts)[number]['id'];
  title: string;
  description: string;
  icon: string;
};

export const bodyParts = [
  { id: 'nervousSystem', title: 'nervousSystem.title', description: 'nervousSystem.description', icon: 'emoticon-neutral' },
  { id: 'eye', title: 'eye.title', description: 'eye.description', icon: 'eye' },
  { id: 'muscles', title: 'muscles.title', description: 'muscles.description', icon: 'arm-flex' },
  { id: 'digestiveSystem', title: 'digestiveSystem.title', description: 'digestiveSystem.description', icon: 'food-apple' },
  { id: 'heart', title: 'heart.title', description: 'heart.description', icon: 'heart-pulse' },
  { id: 'brain', title: 'brain.title', description: 'brain.description', icon: 'brain' },
    { id: 'lungs', title: 'lungs.title', description: 'lungs.description', icon: 'lungs' },
    { id: 'skin', title: 'skin.title', description: 'skin.description', icon: 'skin' },
    { id: 'bones', title: 'bones.title', description: 'bones.description', icon: 'bone' },
    { id: 'joints', title: 'joints.title', description: 'joints.description', icon: 'joint' },
    { id: 'immuneSystem', title: 'immuneSystem.title', description: 'immuneSystem.description', icon: 'shield-check' },
    { id: 'liver', title: 'liver.title', description: 'liver.description', icon: 'liver' },
    { id: 'kidneys', title: 'kidneys.title', description: 'kidneys.description', icon: 'kidneys' },
    { id: 'reproductiveSystem', title: 'reproductiveSystem.title', description: 'reproductiveSystem.description', icon: 'reproductive' },
    { id: 'circulatorySystem', title: 'circulatorySystem.title', description: 'circulatorySystem.description', icon: 'circulatory' },
    { id: 'endocrineSystem', title: 'endocrineSystem.title', description: 'endocrineSystem.description', icon: 'endocrine' },
    { id: 'lymphaticSystem', title: 'lymphaticSystem.title', description: 'lymphaticSystem.description', icon: 'lymphatic' },
    { id: 'nails', title: 'nails.title', description: 'nails.description', icon: 'nails' },
    { id: 'hair', title: 'hair.title', description: 'hair.description', icon: 'hair' },
    { id: 'teeth', title: 'teeth.title', description: 'teeth.description', icon: 'teeth' },
    { id: 'feet', title: 'feet.title', description: 'feet.description', icon: 'feet' },
    { id: 'fattyTissue', title: 'fattyTissue.title', description: 'fattyTissue.description', icon: 'fat' },
    { id: 'bloodVessels', title: 'bloodVessels.title', description: 'bloodVessels.description', icon: 'blood' },
    //{ id: 'hands', title: 'hands.title', description: 'hands.description', icon: 'hands' },
    //{ id: 'mouth', title: 'mouth.title', description: 'mouth.description', icon: 'mouth' },
    //{ id: 'throat', title: 'throat.title', description: 'throat.description', icon: 'throat' },
    //{ id: 'stomach', title: 'stomach.title', description: 'stomach.description', icon: 'stomach' },
    //{ id: 'intestines', title: 'intestines.title', description: 'intestines.description', icon: 'intestines' },
    //{ id: 'back', title: 'back.title', description: 'back.description', icon: 'back' },
    //{ id: 'neck', title: 'neck.title', description: 'neck.description', icon: 'neck' },
    //{ id: 'shoulders', title: 'shoulders.title', description: 'shoulders.description', icon: 'shoulders' },
    //{ id: 'chest', title: 'chest.title', description: 'chest.description', icon: 'chest' },
    //{ id: 'abdomen', title: 'abdomen.title', description: 'abdomen.description', icon: 'abdomen' }
    
  // Lägg till fler efter behov
] as const;
