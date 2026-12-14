import media from '../../../../data/solution_media.json' with {type:'json'};

const photos=new Map(Object.values(media).flatMap(group=>group.images.filter(image=>image.key).map(image=>[
  image.key,{src:image.local,alt:image.description,source:image.page,focus:image.focus,
    fit:image.fit,width:image.width,height:image.height},
])));

export function stagedPhoto(set,type='INTRO',context=null) {
  const key=context?.photo || set.photos[type.startsWith('P')?'products':type.toLowerCase()];
  return photos.get(key);
}
