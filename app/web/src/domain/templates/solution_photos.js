import media from '../../../../data/solution_media.json' with {type:'json'};

const photos=new Map(Object.values(media).flatMap(group=>group.images.filter(image=>image.key).map(image=>[
  image.key,{src:image.local,alt:image.description,source:image.page,focus:image.focus,
    fit:image.fit,width:image.width,height:image.height},
])));

export function stagedPhoto(set, type = "INTRO", context = null, continuation = 0) {
    const key = set.continuationPhotos?.[continuation - 1] || context?.photo || set.photos[type.startsWith("P") ? "products" : type.toLowerCase()];
  return photos.get(key);
}
export function solutionPhotoBackup(src) {
  const file = /^\/assets\/solution-sets\/(official|staged|library)\/([\w.-]+\.(?:jpe?g|png|webp))$/i.exec(src || "");
  return file ? `/assets/solution-photo-${file[1]}-${file[2]}` : "";
}
